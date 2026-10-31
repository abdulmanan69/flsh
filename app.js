'use strict';

/* ---------- constants ---------- */

const NET = {
  mainnet: {
    id: '0x38',
    name: 'BNB Smart Chain',
    sym: 'BNB',
    scan: 'https://bscscan.com',
    api: 'https://api.bscscan.com/api',
    router: '0x10ED43C718714eb63d5aA57B78B54704E256024E',
    factory: '0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73',
    wbnb: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
    rpc: ['https://bsc-dataseed.binance.org'],
  },
  testnet: {
    id: '0x61',
    name: 'BSC Testnet',
    sym: 'tBNB',
    scan: 'https://testnet.bscscan.com',
    api: 'https://api-testnet.bscscan.com/api',
    router: '0xD99D1c33F9fC3444f8101754aBC46c52416550D1',
    factory: '0x6725F303b657a9451d8BA641348b6761A6CC7a17',
    wbnb: '0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd',
    rpc: ['https://data-seed-prebsc-1-s1.binance.org:8545'],
  },
};

const ABI_ROUTER = [
  'function addLiquidityETH(address,uint256,uint256,uint256,address,uint256) payable returns (uint256,uint256,uint256)',
  'function removeLiquidityETH(address,uint256,uint256,uint256,address,uint256) returns (uint256,uint256)',
];
const ABI_FACTORY = ['function getPair(address,address) view returns (address)'];
const ABI_PAIR = [
  'function balanceOf(address) view returns (uint256)',
  'function approve(address,uint256) returns (bool)',
  'function getReserves() view returns (uint112,uint112,uint32)',
  'function token0() view returns (address)',
];

/* ---------- state ---------- */

const S = {
  provider: null,
  signer: null,
  account: null,
  chainId: null,
  busy: false,
  decimals: null,
};

const $ = (id) => document.getElementById(id);

/* ---------- storage ---------- */

const KEY = 'fuf_';
const store = (k, v) => {
  if (v === undefined) return localStorage.getItem(KEY + k);
  localStorage.setItem(KEY + k, v);
};
const drop = (k) => localStorage.removeItem(KEY + k);

const tokenAddr = () => store('token');
const pairAddr = () => store('pair');
const batchAddr = () => store('batch');
const lockerAddr = () => store('locker');

const wallets = () => {
  try {
    return JSON.parse(store('wallets') || '[]');
  } catch {
    return [];
  }
};

const net = () => NET[$('net').value];
const dec = () => S.decimals ?? (parseInt($('tDec').value, 10) || 6);

/* ---------- logging ---------- */

function log(msg, kind) {
  const el = $('log');
  if (el.textContent === 'idle.') el.textContent = '';
  const line = document.createElement('div');
  if (kind) line.className = kind;
  const t = new Date().toLocaleTimeString([], { hour12: false });
  line.textContent = '[' + t + '] ' + msg;
  el.appendChild(line);
  el.scrollTop = el.scrollHeight;
}

function banner(msg) {
  const b = $('banner');
  b.style.display = msg ? 'block' : 'none';
  b.textContent = msg || '';
}

/* ---------- ui state ---------- */

function paint() {
  const t = tokenAddr();
  const p = pairAddr();
  $('stToken').textContent = t || 'none yet';
  $('stPair').textContent = p || 'no pair';
  $('stBatch').textContent = batchAddr() || 'not deployed';
  $('stLocker').textContent = lockerAddr() || 'no locker';
  const n = net();
  $('netPill').textContent = $('net').value === 'mainnet' ? 'bsc mainnet' : 'bsc testnet';
  $('netPill').title = n.name;
  $('wTotal').textContent = '(' + wallets().length + ')';
  $('wFundTotal').value = wallets().length
    ? (wallets().length * (parseFloat($('wFund').value) || 0)).toFixed(4) + ' ' + n.sym
    : '\u2014';
  $('bRows').value = parseBatch().length;
}

function setBusy(on) {
  S.busy = on;
  document.querySelectorAll('button').forEach((b) => {
    if (b.classList.contains('tab')) return;
    b.disabled = on;
  });
  if (!on) paint();
}

/*  Wrap every action so one failure never leaves the UI disabled forever,
    and so double-clicks cannot fire two transactions. */
function action(fn) {
  return async (...args) => {
    if (S.busy) {
      log('busy, wait for the current transaction', 'wait');
      return;
    }
    setBusy(true);
    try {
      await fn(...args);
    } catch (e) {
      log(explain(e), 'err');
    } finally {
      setBusy(false);
      await refresh().catch(() => {});
    }
  };
}

/*  Turn raw wallet/RPC errors into something a human can act on. */
function explain(e) {
  const m = (e && (e.shortMessage || e.reason || e.message)) || String(e);
  if (/user rejected|ACTION_REJECTED/i.test(m)) return 'rejected in wallet';
  if (/insufficient funds/i.test(m)) return 'not enough gas in the wallet';
  if (/CALL_EXCEPTION/i.test(m)) return 'transaction would fail: ' + m;
  return m;
}

/* ---------- wallet ---------- */

function requireWallet() {
  if (!S.signer) throw new Error('connect a wallet first');
}

async function connect() {
  if (!window.ethereum) {
    banner('No wallet extension found. Install MetaMask, then reload this page.');
    return;
  }
  const accs = await window.ethereum.request({ method: 'eth_requestAccounts' });
  S.provider = new ethers.BrowserProvider(window.ethereum);
  S.signer = await S.provider.getSigner();
  S.account = accs[0];
  $('pill').textContent = S.account.slice(0, 6) + '\u2026' + S.account.slice(-4);
  $('pill').classList.add('on');
  $('pill').title = S.account;
  log('connected ' + S.account, 'ok');
  banner('');
  await ensureChain();
  await refresh();
}

async function ensureChain() {
  const want = net();
  const now = await S.provider.getNetwork();
  S.chainId = '0x' + now.chainId.toString(16);
  if (S.chainId === want.id) return;
  log('switching network\u2026', 'wait');
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: want.id }],
    });
  } catch (e) {
    if (e.code === 4902 || e.code === -32603) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: want.id,
            chainName: want.name,
            nativeCurrency: { name: want.sym, symbol: want.sym, decimals: 18 },
            rpcUrls: want.rpc,
            blockExplorerUrls: [want.scan],
          },
        ],
      });
    } else {
      log('network switch failed: ' + explain(e), 'err');
    }
  }
  const after = await S.provider.getNetwork();
  S.chainId = '0x' + after.chainId.toString(16);
}

/* ---------- reads ---------- */

const requireToken = () => {
  const t = tokenAddr();
  if (!t) throw new Error('deploy a token first');
  return t;
};

const requirePair = () => {
  const p = pairAddr();
  if (!p) throw new Error('no pool yet');
  return p;
};

async function refresh() {
  paint();
  if (!S.provider || !S.account) return;

  try {
    const b = await S.provider.getBalance(S.account);
    $('mBal').textContent = (+ethers.formatEther(b)).toFixed(4);
  } catch {
    /* rpc hiccup */
  }

  const t = tokenAddr();
  if (!t) {
    $('mSupply').textContent = '\u2014';
    $('mHold').textContent = '\u2014';
    $('mPool').textContent = '\u2014';
    $('lpBal').value = '\u2014';
    return;
  }

  try {
    const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.provider);
    const d = await c.decimals();
    S.decimals = d;
    $('mSupply').textContent = (+ethers.formatUnits(await c.totalSupply(), d)).toLocaleString();
    $('mHold').textContent = (+ethers.formatUnits(await c.balanceOf(S.account), d)).toLocaleString();
  } catch {
    /* token absent on this chain */
  }

  const p = pairAddr();
  if (!p) {
    $('mPool').textContent = '\u2014';
    $('lpBal').value = '\u2014';
    return;
  }
  try {
    const pr = new ethers.Contract(p, ABI_PAIR, S.provider);
    const [r0, r1] = await pr.getReserves();
    const t0 = await pr.token0();
    const bnbRes = t0.toLowerCase() === net().wbnb.toLowerCase() ? r0 : r1;
    $('mPool').textContent = (+ethers.formatEther(bnbRes)).toFixed(4);
    $('lpBal').value = ethers.formatEther(await pr.balanceOf(S.account));
  } catch {
    /* pool not indexed yet */
  }
}

async function findPair(token) {
  const fac = new ethers.Contract(net().factory, ABI_FACTORY, S.provider);
  return fac.getPair(token, net().wbnb);
}

/* ---------- deploy ---------- */

async function deploy() {
  requireWallet();
  const name = $('tName').value.trim();
  const sym = $('tSym').value.trim();
  const supplyRaw = $('tSupply').value.trim();
  const tax = parseInt($('tTax').value, 10) || 0;
  const d = parseInt($('tDec').value, 10) || 6;
  const to = $('tTo').value.trim() || S.account;
  if (!name || !sym) throw new Error('name and symbol are required');
  if (!(parseFloat(supplyRaw) > 0)) throw new Error('supply must be positive');
  if (tax > 1000) throw new Error('tax cannot exceed 1000 bps (10%)');

  const supply = ethers.parseUnits(supplyRaw, d);
  const art = ARTIFACTS.FlashUSD;

  log('deploying ' + sym + ' \u2014 confirm in your wallet', 'wait');
  const f = new ethers.ContractFactory(art.abi, art.bytecode, S.signer);
  const c = await f.deploy(name, sym, supply, to, tax, d);
  await c.waitForDeployment();
  const addr = await c.getAddress();

  store('token', addr);
  drop('pair');
  const ctor = ethers.AbiCoder.defaultAbiCoder()
    .encode(['string', 'string', 'uint256', 'address', 'uint16', 'uint8'], [name, sym, supply, to, tax, d])
    .slice(2);
  store('ctor', ctor);

  log('token deployed: ' + addr, 'ok');
  log('next: seed a pool on the liquidity tab', 'ok');
}

/* ---------- liquidity ---------- */

async function addLiquidity() {
  requireWallet();
  const t = requireToken();
  const d = dec();
  const amount = ethers.parseUnits($('liqTok').value.trim(), d);
  const bnb = ethers.parseEther($('liqBnb').value.trim());
  if (amount <= 0n) throw new Error('token amount must be positive');
  if (bnb <= 0n) throw new Error('bnb amount must be positive');

  const tok = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.signer);
  const router = new ethers.Contract(net().router, ABI_ROUTER, S.signer);

  log('approving router\u2026', 'wait');
  await (await tok.approve(net().router, amount)).wait();

  log('adding liquidity \u2014 confirm in your wallet', 'wait');
  const dl = Math.floor(Date.now() / 1000) + 1200;
  await (await router.addLiquidityETH(t, amount, 0, 0, S.account, dl, { value: bnb })).wait();

  const p = await findPair(t);
  if (p && p !== ethers.ZeroAddress) {
    store('pair', p);
    log('pool live: ' + p, 'ok');
  } else {
    log('liquidity added but the pair is not visible yet \u2014 hit refresh shortly', 'wait');
  }
}

async function pullLiquidity() {
  requireWallet();
  const t = requireToken();
  const p = requirePair();
  const pct = Math.min(100, Math.max(1, parseInt($('pullPct').value, 10) || 100));

  const pr = new ethers.Contract(p, ABI_PAIR, S.signer);
  const lp = await pr.balanceOf(S.account);
  if (lp <= 0n) throw new Error('you hold no LP tokens in this wallet');
  const amt = (lp * BigInt(pct)) / 100n;

  log('approving ' + pct + '% of your LP\u2026', 'wait');
  await (await pr.approve(net().router, amt)).wait();

  const router = new ethers.Contract(net().router, ABI_ROUTER, S.signer);
  log('removing liquidity \u2014 this is the flash', 'wait');
  const dl = Math.floor(Date.now() / 1000) + 1200;
  await (await router.removeLiquidityETH(t, amt, 0, 0, S.account, dl)).wait();
  log('liquidity pulled', 'ok');
}

/* ---------- wallets ---------- */

function renderWallets() {
  const tb = $('wTable').querySelector('tbody');
  tb.innerHTML = '';
  wallets().forEach((w, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML =
      '<td>' + (i + 1) + '</td><td>' + w.address + '</td><td>' + w.key.slice(0, 10) + '\u2026' + w.key.slice(-6) + '</td>';
    tb.appendChild(tr);
  });
  paint();
}

function genWallets() {
  const n = Math.min(200, Math.max(1, parseInt($('wCount').value, 10) || 1));
  const prefix = $('wPrefix').value.trim() || 'holder';
  const list = wallets();
  for (let i = 0; i < n; i++) {
    const w = ethers.Wallet.createRandom();
    list.push({ label: prefix + '-' + (list.length + 1), address: w.address, key: w.privateKey });
  }
  store('wallets', JSON.stringify(list));
  renderWallets();
  log('generated ' + n + ' wallets', 'ok');
}

async function fundWallets() {
  requireWallet();
  const b = batchAddr();
  if (!b) throw new Error('deploy the batch sender first (batch tab)');
  const list = wallets();
  if (!list.length) throw new Error('no wallets to fund');
  const each = ethers.parseEther($('wFund').value.trim());
  if (each <= 0n) throw new Error('bnb per wallet must be positive');

  const addrs = list.map((w) => w.address);
  const c = new ethers.Contract(b, ARTIFACTS.BatchSender.abi, S.signer);
  log('sending ' + ethers.formatEther(each * BigInt(addrs.length)) + ' ' + net().sym + ' to ' + addrs.length + ' wallets', 'wait');
  await (await c.disperseEtherEqual(addrs, each, { value: each * BigInt(addrs.length) })).wait();
  log('wallets funded', 'ok');
}

function parseBatch() {
  return $('bLines')
    .value.split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const parts = l.split(',');
      const a = (parts[0] || '').trim();
      const v = (parts[1] || '').trim();
      return { address: a, amount: v };
    })
    .filter((r) => ethers.isAddress(r.address) && !isNaN(parseFloat(r.amount)) && parseFloat(r.amount) > 0);
}

function countBatch() {
  const rows = parseBatch();
  $('bInfo').textContent = rows.length + ' valid rows';
  if (rows.length) {
    const total = rows.reduce((a, r) => a + (parseFloat(r.amount) || 0), 0);
    $('bInfo').textContent += ' \u00b7 ' + total.toLocaleString() + ' tokens total';
  }
  $('bRows').value = rows.length;
  return rows;
}

async function deployBatch() {
  requireWallet();
  const art = ARTIFACTS.BatchSender;
  log('deploying batch sender\u2026', 'wait');
  const c = await new ethers.ContractFactory(art.abi, art.bytecode, S.signer).deploy();
  await c.waitForDeployment();
  const addr = await c.getAddress();
  store('batch', addr);
  log('batch sender: ' + addr, 'ok');
}

async function batchToken() {
  requireWallet();
  const t = requireToken();
  const b = batchAddr();
  if (!b) throw new Error('deploy the batch sender first');
  const rows = countBatch();
  if (!rows.length) throw new Error('no valid rows');

  const d = dec();
  const amts = rows.map((r) => ethers.parseUnits(r.amount, d));
  const total = amts.reduce((a, x) => a + x, 0n);

  const tok = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.signer);
  log('approving ' + ethers.formatUnits(total, d) + ' tokens to the sender\u2026', 'wait');
  await (await tok.approve(b, total)).wait();

  log('dispersing to ' + rows.length + ' addresses', 'wait');
  const c = new ethers.Contract(b, ARTIFACTS.BatchSender.abi, S.signer);
  await (await c.disperseToken(t, rows.map((r) => r.address), amts)).wait();
  log('batch sent to ' + rows.length + ' addresses', 'ok');
}

async function batchBnb() {
  requireWallet();
  const b = batchAddr();
  if (!b) throw new Error('deploy the batch sender first');
  const rows = countBatch();
  if (!rows.length) throw new Error('no valid rows');
  const each = ethers.parseEther($('bBnb').value.trim());
  if (each <= 0n) throw new Error('bnb per address must be positive');

  const c = new ethers.Contract(b, ARTIFACTS.BatchSender.abi, S.signer);
  log('sending bnb to ' + rows.length + ' addresses', 'wait');
  await (await c.disperseEtherEqual(rows.map((r) => r.address), each, { value: each * BigInt(rows.length) })).wait();
  log('bnb sent', 'ok');
}

/* ---------- manage ---------- */

async function mintMore() {
  requireWallet();
  const t = requireToken();
  const d = dec();
  const amt = ethers.parseUnits($('mintAmt').value.trim(), d);
  if (amt <= 0n) throw new Error('mint amount must be positive');

  const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.signer);
  log('minting ' + ethers.formatUnits(amt, d) + '\u2026', 'wait');
  await (await c.mint(S.account, amt)).wait();
  log('minted', 'ok');
}

async function setTax() {
  requireWallet();
  const t = requireToken();
  const bps = parseInt($('taxBps').value, 10) || 0;
  if (bps > 1000) throw new Error('tax cannot exceed 1000 bps (10%)');

  const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.signer);
  log('setting tax to ' + bps + ' bps\u2026', 'wait');
  await (await c.setTax(bps)).wait();
  log('tax set', 'ok');
}

async function lockLiquidity() {
  requireWallet();
  const p = requirePair();
  const pct = Math.min(100, Math.max(1, parseInt($('lockPct').value, 10) || 100));
  const days = Math.max(1, parseInt($('lockDays').value, 10) || 90);

  let l = lockerAddr();
  if (!l) {
    const art = ARTIFACTS.Locker;
    log('deploying locker\u2026', 'wait');
    const c = await new ethers.ContractFactory(art.abi, art.bytecode, S.signer).deploy();
    await c.waitForDeployment();
    l = await c.getAddress();
    store('locker', l);
    log('locker: ' + l, 'ok');
  }

  const pr = new ethers.Contract(p, ABI_PAIR, S.signer);
  const lp = await pr.balanceOf(S.account);
  if (lp <= 0n) throw new Error('you hold no LP tokens in this wallet');
  const amt = (lp * BigInt(pct)) / 100n;

  log('approving locker\u2026', 'wait');
  await (await pr.approve(l, amt)).wait();

  const until = Math.floor(Date.now() / 1000) + days * 86400;
  log('locking ' + pct + '% for ' + days + ' days\u2026', 'wait');
  const c = new ethers.Contract(l, ARTIFACTS.Locker.abi, S.signer);
  const tx = await c.lock(p, amt, until);
  const rc = await tx.wait();

  let id = '?';
  for (const lg of rc.logs) {
    try {
      const parsed = c.interface.parseLog(lg);
      if (parsed && parsed.name === 'Locked') id = parsed.args.id.toString();
    } catch {
      /* not ours */
    }
  }

  log('LP locked until ' + new Date(until * 1000).toISOString().slice(0, 10) + ' (lock #' + id + ')', 'ok');
}

async function renounce() {
  requireWallet();
  const t = requireToken();
  const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.signer);
  log('renouncing ownership\u2026', 'wait');
  await (await c.renounce()).wait();
  log('ownership renounced \u2014 no more minting or tax changes', 'ok');
}

/* ---------- verify ---------- */

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function explorer(params) {
  const body = new URLSearchParams(params);
  const r = await fetch(net().api, { method: 'POST', body });
  return r.json();
}

async function verifySource() {
  const t = requireToken();
  const key = $('apiKey').value.trim();
  if (!key) throw new Error('bscscan api key required');
  const v = VERIFY.FlashUSD;

  log('submitting source to ' + net().name + ' explorer\u2026', 'wait');
  const sub = await explorer({
    module: 'contract',
    action: 'verifysourcecode',
    apikey: key,
    contractaddress: t,
    sourceCode: v.input,
    codeformat: 'solidity-standard-json-input',
    contractname: 'FlashUSD.sol:FlashUSD',
    compilerversion: v.compilerVersion,
    constructorArguements: store('ctor') || '',
  });
  if (sub.status !== '1') throw new Error('submit rejected: ' + (sub.result || sub.message));

  const guid = sub.result;
  log('submitted, guid ' + guid + ' \u2014 checking\u2026', 'wait');
  for (let i = 0; i < 20; i++) {
    await sleep(3000);
    const st = await explorer({ module: 'contract', action: 'checkverifystatus', apikey: key, guid });
    if (st.status === '1') {
      log('verified on chain', 'ok');
      return;
    }
    const res = String(st.result || '');
    if (/pending/i.test(res) || /queue/i.test(res)) continue;
    throw new Error('verify failed: ' + res);
  }
  log('still pending \u2014 check the explorer manually in a minute', 'wait');
}

/* ---------- source panel ---------- */

function fillSources() {
  $('srcToken').textContent = SOURCES.FlashUSD;
  $('srcBatch').textContent = SOURCES.BatchSender;
  $('srcLock').textContent = SOURCES.Locker;
}

/* ---------- wiring ---------- */

function wire() {
  document.querySelectorAll('.tab').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
      document.querySelectorAll('.panel').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      $('p-' + b.dataset.p).classList.add('active');
      paint();
    };
  });

  document.querySelectorAll('[data-copy]').forEach((b) => {
    b.onclick = async () => {
      try {
        await navigator.clipboard.writeText($(b.dataset.copy).textContent);
        log('copied');
      } catch {
        log('clipboard blocked by the browser', 'err');
      }
    };
  });

  $('btnConnect').onclick = () => action(connect)();
  $('btnDeploy').onclick = () => action(deploy)();
  $('btnLiq').onclick = () => action(addLiquidity)();
  $('btnPull').onclick = () => action(pullLiquidity)();
  $('btnRefreshPair').onclick = () => action(refresh)();
  $('btnFund').onclick = () => action(fundWallets)();
  $('btnBatch').onclick = () => action(batchToken)();
  $('btnBatchBnb').onclick = () => action(batchBnb)();
  $('btnDeployBatch').onclick = () => action(deployBatch)();
  $('btnMint').onclick = () => action(mintMore)();
  $('btnTax').onclick = () => action(setTax)();
  $('btnLock').onclick = () => action(lockLiquidity)();
  $('btnVerify').onclick = () => action(verifySource)();
  $('btnRenounce').onclick = () => action(renounce)();

  $('btnGen').onclick = () => {
    genWallets();
    paint();
  };
  $('btnParse').onclick = () => {
    countBatch();
    paint();
  };
  $('bLines').oninput = () => countBatch();
  $('bBnb').oninput = () => countBatch();
  $('wFund').oninput = () => paint();

  $('btnFillW').onclick = () => {
    $('bLines').value = wallets()
      .map((w) => w.address + ',1000')
      .join('\n');
    countBatch();
  };
  $('btnDump').onclick = () => {
    $('dump').value = JSON.stringify(wallets(), null, 2);
    log('dumped ' + wallets().length + ' wallets below');
  };
  $('btnExport').onclick = () => {
    if (!wallets().length) return log('no wallets to export', 'err');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(wallets(), null, 2)], { type: 'application/json' }));
    a.download = 'wallets.json';
    a.click();
    URL.revokeObjectURL(a.href);
    log('exported wallets.json', 'ok');
  };
  $('btnClearW').onclick = () => {
    if (!confirm('clear all generated wallets? export them first.')) return;
    store('wallets', '[]');
    renderWallets();
    log('wallets cleared');
  };

  $('btnScanTok').onclick = () => tokenAddr() && window.open(net().scan + '/token/' + tokenAddr(), '_blank');
  $('btnScanPair').onclick = () => pairAddr() && window.open(net().scan + '/address/' + pairAddr(), '_blank');
  $('btnCopyTok').onclick = async () => {
    try {
      await navigator.clipboard.writeText(tokenAddr() || '');
      log('copied');
    } catch {
      log('clipboard blocked', 'err');
    }
  };
  $('btnForget').onclick = () => {
    drop('token');
    drop('pair');
    drop('ctor');
    S.decimals = null;
    paint();
    log('forgot the current token');
  };

  $('btnClearLog').onclick = () => {
    $('log').textContent = 'idle.';
  };
  $('btnReset').onclick = () => {
    if (!confirm('wipe all saved state, including wallets?')) return;
    localStorage.clear();
    location.reload();
  };

  $('net').onchange = () => action(async () => {
    if (S.signer) await ensureChain();
  })();

  window.ethereum?.on?.('accountsChanged', () => location.reload());
  window.ethereum?.on?.('chainChanged', () => location.reload());
}

/* ---------- boot ---------- */

renderWallets();
fillSources();
wire();
paint();
$('bInfo').textContent = '';
if (!window.ethereum) banner('No wallet extension found. Install MetaMask, then reload this page.');

