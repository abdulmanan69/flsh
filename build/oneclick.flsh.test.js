// Temporary smoke test for the flsh.html one-click flow. Not shipped.
const fs = require('fs');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync('flsh.html', 'utf8');
const inline = (src) => '<script>' + fs.readFileSync(src, 'utf8').replace(/<\/script>/g, '<\\/script>') + '</script>';
const page = html.replace(
  '<script src="https://cdn.jsdelivr.net/npm/ethers@6.13.2/dist/ethers.umd.min.js"></script>',
  () => inline('vendor/ethers.umd.min.js')
);

const ACCOUNT = '0x2222222222222222222222222222222222222222';
const calls = [];

const dom = new JSDOM(page, {
  url: 'https://localhost/',
  runScripts: 'dangerously',
  beforeParse(win) {
    win.ethereum = {
      on() {},
      async request({ method, params }) {
        calls.push({ method, params });
        if (method === 'wallet_switchEthereumChain') win.__chainId = BigInt(params[0].chainId);
        return null;
      },
    };
  },
});

const win = dom.window;
const doc = win.document;

function fail(msg) {
  console.error('FAIL: ' + msg);
  process.exitCode = 1;
}

win.eval(`(() => {
  const real = window.ethers;
  const ZERO = real.ZeroAddress;
  class FakeContract {
    constructor(address, abi, runner) {
      this.address = address;
      this.runner = runner;
      for (const f of abi) {
        const name = typeof f === 'string' ? (f.match(/function\\s+(\\w+)/) || [])[1] : f.name;
        if (!name || this[name]) continue;
        this[name] = async (...args) => {
          window.__calls.push({ kind: name, args, at: address });
          if (name === 'getPair') return '0x' + 'ee'.repeat(20);
          if (name === 'token0') return '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';
          if (name === 'getReserves') return [10n ** 18n, 600n * 10n ** 6n];
          if (name === 'decimals') return 6;
          if (name === 'name') return 'Tether USD';
          if (name === 'symbol') return 'USDT';
          if (name === 'totalSupply' || name === 'balanceOf') return 5000n * 10n ** 6n;
          return { hash: '0x' + name, wait: async () => ({ logs: [] }) };
        };
      }
    }
    async waitForDeployment() {}
    async getAddress() { return this.address; }
  }
  class FakeFactory {
    constructor(abi, bytecode, signer) { this.abi = abi; this.signer = signer; }
    async deploy(...args) {
      window.__calls.push({ kind: 'deploy', args });
      return new FakeContract('0x' + 'cd'.repeat(20), this.abi, this.signer);
    }
  }
  window.ethers = { ...real, Contract: FakeContract, ContractFactory: FakeFactory };
  window.__calls = [];
  // the real compiler imports solc over the network; a stub keeps this offline
  window.compile = async () => ({ abi: [{ type: 'function', name: 'approve' }], evm: { bytecode: { object: '0x00' } } });
})()`);
win.__calls = calls;

win.eval('account = ' + JSON.stringify(ACCOUNT) + ';');
win.eval('provider = { getNetwork: async () => ({ chainId: window.__chainId || 56n }), getBalance: async () => 10n ** 18n };');
win.eval('signer = { getAddress: async () => ' + JSON.stringify(ACCOUNT) + ' };');

(async () => {
  await win.eval('oneClickUsdt()');

  const kinds = calls.map((c) => c.kind || c.method);
  if (doc.getElementById('net').value !== 'mainnet') fail('network not forced to mainnet');

  const deploy = calls.find((c) => c.kind === 'deploy');
  if (!deploy) fail('no deploy happened');
  else {
    const [name, sym, supply, to, tax, dec] = deploy.args;
    if (name !== 'Tether USD' || sym !== 'USDT') fail('wrong name/symbol');
    if (supply !== 10000n * 10n ** 6n) fail('supply should be 2x 5000 with the pool on, got ' + supply);
    if (to !== ACCOUNT || tax !== 0 || dec !== 6) fail('wrong recipient/tax/decimals');
  }

  const watch = calls.find((c) => c.method === 'wallet_watchAsset');
  if (!watch) fail('token was never added to the wallet');
  else if (!/trustwallet.*logo\.png$/.test(watch.params.options.image)) fail('logo url missing');

  const approve = calls.find((c) => c.kind === 'approve');
  if (!approve || approve.args[1] !== 5000n * 10n ** 6n) fail('router not approved for exactly 5000');
  const liq = calls.find((c) => c.kind === 'addLiquidityETH');
  if (!liq || liq.args[1] !== 5000n * 10n ** 6n) fail('pool not seeded with 5000');

  if (!win.localStorage.getItem('fuf_token')) fail('token not stored');
  if (!win.localStorage.getItem('fuf_ctor')) fail('constructor args not stored for verification');
  if (!doc.getElementById('ocDone').classList.contains('on')) fail('success block not shown');
  if (doc.getElementById('ocDoneAmt').textContent !== '5,000') fail('success row amount wrong');
  if (doc.getElementById('ocDoneName').textContent !== 'Tether USD') fail('success row name wrong');
  if (doc.getElementById('tokRow').classList.contains('hidden')) fail('deployed token row not shown');
  for (const id of ['oc1', 'oc2', 'oc3', 'oc4', 'oc5']) {
    if (!doc.getElementById(id).classList.contains('done')) fail(id + ' not marked done');
  }

  console.log('calls: ' + kinds.join(' > '));

  // ---- the embedded png is used when the wallet refuses the hosted icon ----
  calls.length = 0;
  let refusals = 2;
  const realRequest = win.ethereum.request;
  win.ethereum.request = async (args) => {
    if (args.method === 'wallet_watchAsset' && refusals-- > 0) {
      calls.push({ method: 'wallet_watchAsset', params: args.params });
      throw new Error('unsupported image scheme');
    }
    return realRequest(args);
  };
  await win.eval('oneClickUsdt()');
  win.ethereum.request = realRequest;
  const tries = calls.filter((c) => c.method === 'wallet_watchAsset');
  if (tries.length < 3) fail('fallback chain did not reach the embedded png, tries: ' + tries.length);
  else if (!/^data:image\/png;base64,/.test(tries[2].params.options.image)) {
    fail('fallback image is not the embedded tether png');
  }
  if (!/logo/.test(doc.getElementById('stLogo').textContent)) fail('logo attach not confirmed on screen');

  // ---- tax, deadline and a locked LP in the same run ----
  calls.length = 0;
  win.localStorage.clear();
  doc.getElementById('ocTax').value = '150';
  doc.getElementById('ocDeadline').value = '5';
  doc.getElementById('ocLock').checked = true;
  doc.getElementById('ocLockDays').value = '45';
  const plan = win.eval('ocSay()');
  if (!plan) fail('valid form rejected by the preflight');
  if (!/LP locked/.test(doc.getElementById('ocSay').textContent)) fail('preflight misses the lock');
  if (!/1.5% tax/.test(doc.getElementById('ocSay').textContent)) fail('preflight misses the tax');

  await win.eval('oneClickUsdt()');
  const d2 = calls.find((c) => c.kind === 'deploy');
  if (!d2 || d2.args[4] !== 150) fail('tax not passed to the constructor');
  const liq2 = calls.find((c) => c.kind === 'addLiquidityETH');
  const deadline = Number(liq2 && liq2.args[5]);
  if (!deadline || Math.abs(deadline - (Math.floor(Date.now() / 1000) + 300)) > 120) fail('deadline ignores the minutes field');
  if (!calls.some((c) => c.kind === 'lock')) fail('LP never locked');
  if (!doc.getElementById('oc7').classList.contains('done')) fail('lock step not done');

  // ---- bad input is rejected on the preflight instead of on chain ----
  const say = doc.getElementById('ocSay');
  doc.getElementById('ocAmt').value = '0';
  win.eval('ocSay()');
  if (say.className !== 'ocsay bad' || !/positive number/.test(say.textContent)) fail('zero amount not rejected');
  doc.getElementById('ocAmt').value = '5000';

  doc.getElementById('ocPreset').value = 'custom';
  doc.getElementById('ocName').value = '';
  win.eval('ocSay()');
  if (!/name must be/.test(say.textContent)) fail('empty custom name not rejected');
  doc.getElementById('ocName').value = 'Tether USD';
  doc.getElementById('ocSym').value = 'USDT';

  // ---- verification fires on its own once a key is stored ----
  calls.length = 0;
  win.localStorage.setItem('fuf_apikey', 'TESTKEY');
  win.fetch = async (url, opts) => {
    const params = Object.fromEntries(opts.body);
    calls.push({ kind: params.action, params });
    return { json: async () => ({ status: '1', result: 'guid', message: 'ok' }) };
  };
  await win.eval('oneClickUsdt()');
  const v = calls.find((c) => c.kind === 'verifysourcecode');
  if (!v) fail('source not submitted for verification');
  if (v && v.params.apikey !== 'TESTKEY') fail('stored api key not used');
  await new Promise((r) => setTimeout(r, 3400));
  if (!/verified/.test(doc.getElementById('stVerify').textContent)) fail('verify status never updated');
  if (!doc.getElementById('oc6').classList.contains('done')) fail('verify step not done');

  // ---- polygon: its own router and coin, never bsc ----
  calls.length = 0;
  win.localStorage.clear();
  win.eval("setChain('polygon')");
  if (!/MATIC|POL/.test(doc.getElementById('ocSay').textContent)) fail('preflight does not use the polygon coin');
  await win.eval('oneClickUsdt()');
  const liqPoly = calls.find((c) => c.kind === 'addLiquidityETH');
  if (!liqPoly || liqPoly.at.toLowerCase() !== '0xedf6066a2b290c185783862c7f4776a2c8077ad1') {
    fail('pool seeded on the wrong polygon router: ' + (liqPoly && liqPoly.at));
  }
  const wPoly = calls.find((c) => c.method === 'wallet_watchAsset');
  if (!wPoly || !/blockchains\/polygon\//.test(wPoly.params.options.image)) fail('wallet image is not the polygon tether logo');

  // ---- the coin comes back into the wallet by itself ----
  calls.length = 0;
  await win.eval('reAddStored()');
  const re = calls.filter((c) => c.method === 'wallet_watchAsset');
  if (!re.length) fail('the stored coin was not re-offered automatically');

  doc.getElementById('stLogo').textContent = '';
  win.ethereum.request = async () => { throw new Error('Token already added.'); };
  await win.eval('reAddStored()');
  win.ethereum.request = realRequest;
  if (!/already/.test(doc.getElementById('stLogo').textContent)) fail('already-added was not treated as success');

  calls.length = 0;
  doc.getElementById('ocAuto').checked = false;
  doc.getElementById('ocAuto').onchange();
  await win.eval('reAddStored()');
  if (calls.some((c) => c.method === 'wallet_watchAsset')) fail('re-add still ran with the preference off');
  if (win.localStorage.getItem('fuf_autowatch') !== '0') fail('preference not saved');

  // ---- shortfall: exact numbers in the log, then the fit fix ----
  win.eval('provider.getBalance = async () => 3200000000000000n');
  win.eval('balance = 3200000000000000n');
  win.eval('ocSay()');
  if (doc.getElementById('ocSay').className !== 'ocsay short') fail('shortfall not flagged in the flsh preflight');
  calls.length = 0;
  await win.eval('oneClickUsdt()');
  if (calls.some((c) => c.kind === 'deploy')) fail('flsh deployed despite being short');
  if (!/short 0\.0/.test(doc.getElementById('log').textContent)) fail('flsh shortfall log lacks the amount');

  win.eval('fitToBalance()');
  const fitted = Number(doc.getElementById('ocBnb').value);
  if (!fitted || fitted >= 0.0032) fail('flsh pool was not fitted: ' + doc.getElementById('ocBnb').value);
  calls.length = 0;
  await win.eval('oneClickUsdt()');
  if (!calls.some((c) => c.kind === 'addLiquidityETH')) fail('the fitted flsh run did not seed the pool');
  win.eval('provider.getBalance = async () => 10n ** 18n');

  console.log(process.exitCode ? 'SMOKE TEST FAILED' : 'SMOKE TEST PASSED');
})();
