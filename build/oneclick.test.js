// Temporary smoke test for the one-click USDT flow. Not shipped.
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync('index.html', 'utf8');
const inline = (src) => '<script>' + fs.readFileSync(src, 'utf8').replace(/<\/script>/g, '<\\/script>') + '</script>';
const page = html
  .replace('<script src="vendor/ethers.umd.min.js"></script>', () => inline('vendor/ethers.umd.min.js'))
  .replace('<script src="build/logo-data.js"></script>', () => inline('build/logo-data.js'))
  .replace('<script src="build/artifacts.js"></script>', () => inline('build/artifacts.js'))
  .replace('<script src="build/sources.js"></script>', () => inline('build/sources.js'))
  .replace('<script src="build/verify.js"></script>', () => inline('build/verify.js'))
  .replace('<script src="app.js"></script>', () => inline('app.js'));

const ACCOUNT = '0x1111111111111111111111111111111111111111';
const calls = [];

const dom = new JSDOM(page, {
  url: 'https://localhost/',
  runScripts: 'dangerously',
  virtualConsole: (() => {
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => console.log('PAGE ERROR: ' + (e.stack || e.message)));
    return vc;
  })(),
  beforeParse(win) {
    win.ethereum = {
      on() {},
      async request({ method, params }) {
        calls.push({ method, params });
        if (method === 'eth_requestAccounts') return [ACCOUNT];
        if (method === 'eth_accounts') return [ACCOUNT];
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
      this.abi = abi;
      this.runner = runner;
      for (const f of abi) {
        const sig = typeof f === 'string' ? f : f.name || '';
        const name = (sig.match(/function\\s+(\\w+)/) || [])[1] || sig;
        if (!name || this[name]) continue;
        this[name] = async (...args) => {
          window.__calls.push({ kind: name, args, at: address });
          if (name === 'getPair') return '0x' + 'ee'.repeat(20);
          if (name === 'token0') return '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';
          if (name === 'getReserves') return [10n ** 18n, 600n * 10n ** 6n];
          if (name === 'decimals') return 6;
          if (name === 'name') return window.__ocName;
          if (name === 'symbol') return window.__ocSym;
          if (name === 'totalSupply' || name === 'balanceOf') return 5000n * 10n ** 6n;
          return { hash: '0x' + name, wait: async () => ({ logs: [] }) };
        };
      }
    }
    async waitForDeployment() {}
    async getAddress() { return this.address; }
  }
  class FakeFactory {
    constructor(abi, bytecode, signer) { this.abi = abi; this.bytecode = bytecode; this.signer = signer; }
    async deploy(...args) {
      window.__calls.push({ kind: 'deploy', args });
      return new FakeContract('0x' + 'ab'.repeat(20), this.abi, this.signer);
    }
  }
  window.ethers = { ...real, Contract: FakeContract, ContractFactory: FakeFactory };
  window.__calls = [];
})()`);
win.__calls = calls;

const ethers = win.ethers;
win.eval('S.account = ' + JSON.stringify(ACCOUNT) + ';');
win.eval('S.provider = { getNetwork: async () => ({ chainId: window.__chainId || 56n }), getBalance: async () => 10n ** 18n };');
win.eval('S.signer = { getAddress: async () => ' + JSON.stringify(ACCOUNT) + ' };');
win.__ocName = 'Tether USD';
win.__ocSym = 'USDT';

(async () => {
  await win.eval('oneClickUsdt()');

  const store = (k) => win.localStorage.getItem(k);
  const kinds = calls.map((c) => c.kind || c.method);

  if (win.document.getElementById('net').value !== 'mainnet') fail('network not forced to mainnet');
  const deploy = calls.find((c) => c.kind === 'deploy');
  if (!deploy) fail('no deploy happened');
  else {
    const [name, sym, supply, to, tax, dec] = deploy.args;
    if (name !== 'Tether USD' || sym !== 'USDT') fail('wrong name/symbol: ' + name + '/' + sym);
    if (supply !== 10000n * 10n ** 6n) fail('supply should be 2x 5000 with pool on, got ' + supply);
    if (to !== ACCOUNT) fail('minted to the wrong address');
    if (tax !== 0 || dec !== 6) fail('wrong tax/decimals');
  }

  const watch = calls.find((c) => c.method === 'wallet_watchAsset');
  if (!watch) fail('token was never added to the wallet');
  else {
    if (!/trustwallet.*logo\.png$/.test(watch.params.options.image)) fail('logo url missing from watchAsset');
    if (watch.params.options.symbol !== 'USDT' || watch.params.options.decimals !== 6) fail('bad watchAsset options');
  }
  if (!/logo/.test(doc.getElementById('stLogo').textContent)) fail('logo attach not confirmed on screen');

  const approve = calls.find((c) => c.kind === 'approve');
  if (!approve || approve.args[1] !== 5000n * 10n ** 6n) fail('router not approved for exactly 5000');

  const liq = calls.find((c) => c.kind === 'addLiquidityETH');
  if (!liq) fail('pool was never seeded');
  else if (liq.args[1] !== 5000n * 10n ** 6n) fail('pool seeded with the wrong amount');

  const token = store('fuf_mainnet:token');
  if (!token) fail('token address not stored under the mainnet key');
  if (!store('fuf_mainnet:ctor')) fail('constructor args not stored for verification');
  if (!doc.getElementById('ocDone').classList.contains('on')) fail('success block not shown');
  if (doc.getElementById('ocDoneAddr').textContent !== token) fail('success block shows the wrong address');
  if (doc.getElementById('ocDoneAmt').textContent !== '5,000') fail('success row amount wrong: ' + doc.getElementById('ocDoneAmt').textContent);
  if (doc.getElementById('ocDoneName').textContent !== 'Tether USD') fail('success row name wrong');
  if (doc.getElementById('ocDoneSym').textContent !== 'USDT \u00b7 6 decimals') fail('success row symbol wrong');
  for (const id of ['oc1', 'oc2', 'oc3', 'oc4', 'oc5']) {
    if (!doc.getElementById(id).classList.contains('done')) fail(id + ' not marked done');
  }
  if (doc.getElementById('btnOneClick').disabled) fail('button left disabled');

  // wallet keeps the full amount: 2x minted, 5000 out to the pool
  console.log('calls: ' + kinds.join(' > '));
  console.log('token: ' + token);

  // ---- the icon survives a wallet that refuses the hosted url ----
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
    fail('fallback image is not the embedded tether png: ' + tries[2].params.options.image.slice(0, 40));
  }
  if (!/logo/.test(doc.getElementById('stLogo').textContent)) fail('logo attach not confirmed after the fallback');

  // pool off => single supply, no approve/liquidity
  calls.length = 0;
  win.localStorage.clear();
  doc.getElementById('ocPool').checked = false;
  doc.getElementById('ocAmt').value = '5000';
  await win.eval('oneClickUsdt()');
  const d2 = calls.find((c) => c.kind === 'deploy');
  if (!d2 || d2.args[2] !== 5000n * 10n ** 6n) fail('pool-off run should mint exactly 5000, got ' + (d2 && d2.args[2]));
  if (calls.some((c) => c.kind === 'addLiquidityETH')) fail('pool-off run still seeded a pool');

  // bsc-usd preset must change the on-chain identity
  calls.length = 0;
  doc.getElementById('ocPreset').value = 'bscusd';
  await win.eval('oneClickUsdt()');
  const d3 = calls.find((c) => c.kind === 'deploy');
  if (!d3 || d3.args[0] !== 'BSC-USD' || d3.args[1] !== 'BSC-USD') fail('bsc-usd preset not applied');
  if (doc.getElementById('ocDoneName').textContent !== 'BSC-USD') fail('success row did not follow the preset');
  if (!/BSC-USD/.test(doc.getElementById('btnOneClick').textContent)) fail('button label did not follow the preset');

  // the flash preset uses a symbol that cannot collide with real tether
  calls.length = 0;
  doc.getElementById('ocPreset').value = 'flash';
  await win.eval('oneClickUsdt()');
  const dFlash = calls.find((c) => c.kind === 'deploy');
  if (!dFlash || dFlash.args[1] !== 'USDT.f') fail('flash preset symbol not applied');
  if (!/impersonat/i.test(doc.body.textContent)) fail('the impersonation note is missing from the page');

  // ---- parameter validation, straight off the preflight line ----
  const say = doc.getElementById('ocSay');
  const says = (fn) => {
    fn();
    return say.className === 'ocsay bad' ? say.textContent : 'ok';
  };
  const amt = doc.getElementById('ocAmt');
  const keep = amt.value;
  amt.value = '0';
  if (says(() => win.eval('ocSay()')) !== 'amount must be a positive number') fail('zero amount not rejected');
  amt.value = 'abc';
  if (!/positive number/.test(says(() => win.eval('ocSay()')))) fail('non-numeric amount not rejected');
  amt.value = '5,000';
  if (!win.eval('ocSay()')) fail('comma grouped amount rejected');
  amt.value = keep;

  doc.getElementById('ocTax').value = '2000';
  if (!/1000 bps/.test(says(() => win.eval('ocSay()')))) fail('over-tax not rejected');
  doc.getElementById('ocTax').value = '0';

  doc.getElementById('ocDeadline').value = '0';
  if (!/1\u2013120 minutes/.test(says(() => win.eval('ocSay()')))) fail('zero deadline not rejected');
  doc.getElementById('ocDeadline').value = '20';

  doc.getElementById('ocLock').checked = true;
  doc.getElementById('ocPool').checked = false;
  if (!/needs the pool on/.test(says(() => win.eval('ocSay()')))) fail('lock without pool not rejected');

  doc.getElementById('ocPreset').value = 'custom';
  doc.getElementById('ocName').value = '';
  if (!/name must be/.test(says(() => win.eval('ocSay()')))) fail('empty custom name not rejected');

  // ---- full custom run: tax, deadline and a locked LP ----
  calls.length = 0;
  doc.getElementById('ocName').value = 'Tether USD';
  doc.getElementById('ocSym').value = 'USDT';
  doc.getElementById('ocPool').checked = true;
  doc.getElementById('ocTax').value = '200';
  doc.getElementById('ocDeadline').value = '7';
  doc.getElementById('ocLockDays').value = '30';
  const plan = win.eval('ocSay()');
  if (!plan) fail('valid custom form still rejected by the preflight');
  if (!/LP locked/.test(say.textContent) || !/30 days/.test(say.textContent)) fail('preflight does not mention the lock');
  if (!/2% tax/.test(say.textContent)) fail('preflight does not mention the tax');
  if (!/\(\~\$/.test(say.textContent)) fail('preflight is missing the usd estimate');

  await win.eval('oneClickUsdt()');
  const d4 = calls.find((c) => c.kind === 'deploy');
  if (!d4) fail('custom run did not deploy');
  else {
    if (d4.args[4] !== 200) fail('tax not passed to the constructor: ' + d4.args[4]);
    const liqArgs = (calls.find((c) => c.kind === 'addLiquidityETH') || {}).args;
    const deadline = Number(liqArgs && liqArgs[5]);
    const want = Math.floor(Date.now() / 1000) + 7 * 60;
    if (!deadline || Math.abs(deadline - want) > 120) fail('deadline does not follow the minutes field: ' + deadline);
  }
  if (!calls.some((c) => c.kind === 'lock')) fail('LP was never locked');
  if (!doc.getElementById('oc7').classList.contains('done')) fail('lock step not marked done');

  // ---- verification fires by itself when a key is stored ----
  calls.length = 0;
  win.localStorage.setItem('fuf_apikey', 'TESTKEY');
  win.fetch = async (url, opts) => {
    const params = Object.fromEntries(opts.body);
    calls.push({ kind: params.action, params });
    return { ok: true, text: async () => JSON.stringify({ status: '1', result: 'guid' }) };
  };
  doc.getElementById('ocLock').checked = false;
  await win.eval('oneClickUsdt()');
  const verifyCall = calls.find((c) => c.kind === 'verifysourcecode');
  if (!verifyCall) fail('source was not submitted for verification');
  if (verifyCall && verifyCall.params.apikey !== 'TESTKEY') fail('stored api key not used');
  if (verifyCall && !verifyCall.params.constructorArguements) fail('constructor args missing from the verify payload');
  if (doc.getElementById('btnWatch').disabled) fail('buttons left disabled after the run');
  await new Promise((r) => setTimeout(r, 3400));
  if (!/verified/.test(doc.getElementById('stVerify').textContent)) fail('verify status never flipped to verified');
  if (!doc.getElementById('oc6').classList.contains('done')) fail('verify step not marked done');

  // ---- a different chain: its own router, coin and tether icon ----
  calls.length = 0;
  win.localStorage.clear();
  doc.getElementById('ocPreset').value = 'tether';
  doc.getElementById('ocLock').checked = false;
  win.eval("setChain('ethereum')");
  if (doc.getElementById('net').value !== 'ethereum') fail('chain select did not move');
  if (!/ETH/.test(doc.getElementById('ocSay').textContent)) fail('preflight does not use the chain native coin');
  if (!/etherscan/.test(doc.getElementById('ocKeyLabel').textContent)) fail('api key label was not relabelled');
  if (!/blockchains\/ethereum\/assets/.test(doc.getElementById('ocLogo').src)) fail('logo did not switch to the eth tether icon');

  await win.eval('oneClickUsdt()');
  const sw = calls.find((c) => c.method === 'wallet_switchEthereumChain');
  if (!sw || sw.params[0].chainId !== '0x1') fail('wallet was not switched to ethereum');
  const liqEth = calls.find((c) => c.kind === 'addLiquidityETH');
  if (!liqEth) fail('no pool on ethereum');
  else if (liqEth.at.toLowerCase() !== '0x7a250d5630b4cf539739df2c5dacb4c659f2488d') {
    fail('pool seeded on the wrong router: ' + liqEth.at);
  }
  const wEth = calls.find((c) => c.method === 'wallet_watchAsset');
  if (!wEth || !/blockchains\/ethereum\//.test(wEth.params.options.image)) fail('wallet image is not the eth tether logo');
  if (win.localStorage.getItem('fuf_chain') !== 'ethereum') fail('chain choice not remembered');

  // ---- the coin comes back into the wallet by itself ----
  calls.length = 0;
  await win.eval('reAddStored()');
  const re = calls.filter((c) => c.method === 'wallet_watchAsset');
  if (!re.length) fail('the stored coin was not re-offered automatically');
  else if (!/blockchains\/ethereum\//.test(re[0].params.options.image)) fail('re-add used the wrong chain icon');

  // an "already added" answer counts as success, not as an error
  doc.getElementById('stLogo').textContent = '';
  win.ethereum.request = async () => {
    throw new Error('Token already added.');
  };
  await win.eval('reAddStored()');
  win.ethereum.request = realRequest;
  if (!/already/.test(doc.getElementById('stLogo').textContent)) fail('already-added was not treated as success');

  // the preference can switch the behaviour off
  calls.length = 0;
  doc.getElementById('ocAuto').checked = false;
  doc.getElementById('ocAuto').onchange();
  await win.eval('reAddStored()');
  if (calls.some((c) => c.method === 'wallet_watchAsset')) fail('re-add still ran with the preference off');
  if (win.localStorage.getItem('fuf_autowatch') !== '0') fail('preference not saved');

  // ---- a wallet that cannot cover the pool: exact shortfall, then the fix ----
  const lowBal = 3200000000000000n; // 0.0032
  win.eval('S.provider.getBalance = async () => ' + lowBal + 'n');
  win.eval('S.balance = ' + lowBal + 'n');
  win.eval('ocSay()');
  if (doc.getElementById('ocSay').className !== 'ocsay short') fail('shortfall not flagged in the preflight');
  if (!/short 0\.0/.test(doc.getElementById('ocSay').textContent)) fail('preflight does not state the shortfall');

  calls.length = 0;
  let err = '';
  try {
    await win.eval('oneClickUsdt()');
  } catch (e) {
    err = e.message;
  }
  if (!/short/.test(err) || !/pool \+/.test(err) || !/fit the pool to my balance/.test(err)) {
    fail('shortfall error is not actionable: ' + err);
  }
  if (calls.some((c) => c.kind === 'deploy')) fail('it deployed despite being short');

  // ---- fitting the pool to the balance makes the same run go through ----
  doc.getElementById('ocBnb').value = '0.02';
  doc.getElementById('ocPool').checked = true;
  win.eval('fitToBalance()');
  const fitted = Number(doc.getElementById('ocBnb').value);
  if (!fitted || fitted >= 0.0032) fail('pool was not fitted to the balance: ' + doc.getElementById('ocBnb').value);
  if (doc.getElementById('ocSay').className === 'ocsay short') fail('preflight still short after fitting');

  calls.length = 0;
  await win.eval('oneClickUsdt()');
  const fitLiq = calls.find((c) => c.kind === 'addLiquidityETH');
  if (!fitLiq) fail('the fitted run did not seed the pool');
  else if (Number(ethers.formatEther(fitLiq.args[6].value)) !== fitted) fail('pool amount does not match the fitted value');

  win.eval('S.provider.getBalance = async () => 10n ** 18n');

  console.log(process.exitCode ? 'SMOKE TEST FAILED' : 'SMOKE TEST PASSED');
})();
