'use strict';

/* ---------- constants ---------- */

/*  Every evm chain this page can deploy to. Each entry is a full uniswap-v2
    compatible stack, so a pool can be seeded and priced anywhere. `usdt` is the
    real tether on that chain: it supplies the wallet logo and the price oracle.
    Keep the two bsc keys as they are so addresses saved earlier still line up. */
const CHAINS = {
  mainnet: {
    label: 'BNB Smart Chain',
    id: '0x38',
    name: 'BNB Smart Chain',
    sym: 'BNB',
    scan: 'https://bscscan.com',
    api: 'https://api.bscscan.com/api',
    router: '0x10ED43C718714eb63d5aA57B78B54704E256024E',
    factory: '0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73',
    wbnb: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
    slug: 'smartchain',
    usdt: '0x55d398326f99059fF775485246999027B3197955',
    rpc: ['https://bsc-dataseed.binance.org'],
  },
  ethereum: {
    label: 'Ethereum',
    id: '0x1',
    name: 'Ethereum',
    sym: 'ETH',
    scan: 'https://etherscan.io',
    api: 'https://api.etherscan.io/v2/api',
    chainid: 1,
    router: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D',
    factory: '0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f',
    wbnb: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    slug: 'ethereum',
    usdt: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    rpc: ['https://ethereum-rpc.publicnode.com'],
  },
  polygon: {
    label: 'Polygon',
    id: '0x89',
    name: 'Polygon',
    sym: 'POL',
    scan: 'https://polygonscan.com',
    api: 'https://api.etherscan.io/v2/api',
    chainid: 137,
    router: '0xedf6066a2b290C185783862C7F4776A2C8077AD1',
    factory: '0x9e5A52f57b3038F1B8EeE45F28b3C1967e22799C',
    wbnb: '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270',
    slug: 'polygon',
    usdt: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    rpc: ['https://polygon-bor-rpc.publicnode.com'],
  },
  arbitrum: {
    label: 'Arbitrum One',
    id: '0xa4b1',
    name: 'Arbitrum One',
    sym: 'ETH',
    scan: 'https://arbiscan.io',
    api: 'https://api.etherscan.io/v2/api',
    chainid: 42161,
    router: '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24',
    factory: '0xf1D7CC64Fb4452F05c498126312eBE29f30Fbcf9',
    wbnb: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1',
    slug: 'arbitrum',
    usdt: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    rpc: ['https://arbitrum-one-rpc.publicnode.com'],
  },
  base: {
    label: 'Base',
    id: '0x2105',
    name: 'Base',
    sym: 'ETH',
    scan: 'https://basescan.org',
    api: 'https://api.etherscan.io/v2/api',
    chainid: 8453,
    router: '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24',
    factory: '0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6',
    wbnb: '0x4200000000000000000000000000000000000006',
    slug: 'base',
    usdt: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2',
    rpc: ['https://base-rpc.publicnode.com'],
  },
  optimism: {
    label: 'Optimism',
    id: '0xa',
    name: 'Optimism',
    sym: 'ETH',
    scan: 'https://optimistic.etherscan.io',
    api: 'https://api.etherscan.io/v2/api',
    chainid: 10,
    router: '0x4A7b5Da61326A6379179b40d00F57E5bbDC962c2',
    factory: '0x0c3c1c532F1e39EdF36BE9Fe0bE1410313E074Bf',
    wbnb: '0x4200000000000000000000000000000000000006',
    slug: 'optimism',
    usdt: '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58',
    rpc: ['https://optimism-rpc.publicnode.com'],
  },
  sepolia: {
    label: 'Ethereum Sepolia (test)',
    id: '0xaa36a7',
    name: 'Sepolia',
    sym: 'ETH',
    scan: 'https://sepolia.etherscan.io',
    api: 'https://api.etherscan.io/v2/api',
    chainid: 11155111,
    router: '0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3',
    factory: '0xF62c03E08ada871A0bEb309762E260a7a6a880E6',
    wbnb: '0xfFf9976782d46CC05630D1f6eB18Dbd7A5cA1d0',
    slug: 'ethereum',
    usdt: null,
    rpc: ['https://ethereum-sepolia-rpc.publicnode.com'],
  },
  testnet: {
    label: 'BSC Testnet (test)',
    id: '0x61',
    name: 'BSC Testnet',
    sym: 'tBNB',
    scan: 'https://testnet.bscscan.com',
    api: 'https://api-testnet.bscscan.com/api',
    router: '0xD99D1c33F9fC3444f8101754aBC46c52416550D1',
    factory: '0x6725F303b657a9451d8BA641348b6761A6CC7a17',
    wbnb: '0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd',
    slug: 'smartchain',
    usdt: null,
    rpc: ['https://data-seed-prebsc-1-s1.binance.org:8545'],
  },
};

const NET = CHAINS;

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
  gasBnb: null,
  decimals: null,
  bnbUsd: null,
  bnbAt: 0,
  balance: null,
};

const $ = (id) => document.getElementById(id);

/* ---------- storage ---------- */

/*  Addresses are per chain, so the network is part of every key \u2014 switching
    from testnet to mainnet must not leave a testnet address wired into a send. */
const KEY = 'fuf_';
/*  The select can still be empty while the page boots, so both of these fall
    back to bsc mainnet instead of exploding on an undefined chain. */
const chainKey = () => ($('net') && CHAINS[$('net').value] ? $('net').value : 'mainnet');
const keyFor = (k) => KEY + chainKey() + ':' + k;
const store = (k, v) => {
  if (v === undefined) return localStorage.getItem(keyFor(k));
  localStorage.setItem(keyFor(k), v);
};
const drop = (k) => localStorage.removeItem(keyFor(k));

const tokenAddr = () => store('token');
const pairAddr = () => store('pair');
const batchAddr = () => store('batch');
const lockerAddr = () => store('locker');

/*  Generated wallets are just keys, so they are deliberately not per chain. */
const wallets = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY + 'wallets') || '[]');
  } catch {
    return [];
  }
};
const saveWallets = (list) => localStorage.setItem(KEY + 'wallets', JSON.stringify(list));

const net = () => CHAINS[chainKey()];
const dec = () => S.decimals ?? (parseInt($('tDec').value, 10) || 6);

/*  The deployed token's decimals are authoritative; the dropdown only matters
    before anything exists. Read them from chain once and cache the answer. */
async function ensureDecimals() {
  const t = tokenAddr();
  if (S.decimals != null || !t || !S.provider) return dec();
  try {
    const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.provider);
    S.decimals = await c.decimals();
  } catch {
    /* fall back to the dropdown value */
  }
  return dec();
}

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

/*  The deployed token is drawn the way a wallet draws it, so what is on screen
    matches what shows up after the add-to-wallet prompt. */
function paintTokenRow(info) {
  const row = $('tokRow');
  if (!row) return;
  row.classList.toggle('hidden', !info);
  $('tokName').textContent = info ? info.name : '\u2014';
  $('tokSym').textContent = info ? info.sym + ' \u00b7 ' + info.dec + ' decimals' : '\u2014';
  $('tokBal').textContent = info ? (+info.bal).toLocaleString() : '\u2014';
}

function paint() {
  const t = tokenAddr();
  const p = pairAddr();
  $('stToken').textContent = t || 'none yet';
  if (!t) paintTokenRow(null);
  $('stPair').textContent = p || 'no pair';
  $('stBatch').textContent = batchAddr() || 'not deployed';
  $('stLocker').textContent = lockerAddr() || 'no locker';
  const n = net();
  $('netPill').textContent = n.label;
  $('netPill').title = n.name;
  $('wTotal').textContent = '(' + wallets().length + ')';
  $('wFundTotal').value = wallets().length
    ? (wallets().length * (parseFloat($('wFund').value) || 0)).toFixed(4) + ' ' + n.sym
    : '\u2014';
  $('bRows').value = parseBatch().length;
  if ($('ocSay')) ocSay();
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

/*  The network dropdown decides which router/factory addresses get used, so a
    wallet that has drifted to another chain must be caught before we send. */
async function requireChain() {
  if (!S.provider || !S.signer) return;
  const now = await S.provider.getNetwork();
  const have = '0x' + now.chainId.toString(16);
  if (have !== net().id) {
    throw new Error('wallet is on chain ' + have + ' but ' + net().name + ' is selected \u2014 switch it first');
  }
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
  /* the token for this chain, if there is one, is re-offered by itself so it is
     always back in the wallet after a reload, an account switch or a reset */
  await reAddStored();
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
    S.balance = b;
  } catch {
    /* rpc hiccup */
  }

  const t = tokenAddr();
  if (!t) {
    $('mSupply').textContent = '\u2014';
    $('mHold').textContent = '\u2014';
    $('mPool').textContent = '\u2014';
    $('lpBal').value = '\u2014';
    paintTokenRow(null);
    return;
  }

  /*  The row is painted like a wallet holding: icon, name, symbol, balance. It is
      the same thing the user will see after the add-to-wallet prompt. */
  try {
    const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.provider);
    const [d, nm, sy, sup, bal] = await Promise.all([
      c.decimals(),
      c.name(),
      c.symbol(),
      c.totalSupply(),
      c.balanceOf(S.account),
    ]);
    S.decimals = d;
    paintTokenRow({ name: nm, sym: sy, dec: d, bal: ethers.formatUnits(bal, d) });
    $('mSupply').textContent = (+ethers.formatUnits(sup, d)).toLocaleString();
    $('mHold').textContent = (+ethers.formatUnits(bal, d)).toLocaleString();
  } catch {
    /* token absent on this chain, or the rpc is unhappy */
    $('mSupply').textContent = '\u2014';
    $('mHold').textContent = '\u2014';
    paintTokenRow(null);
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
    /* pool not indexed yet, or the rpc is unhappy */
    $('mPool').textContent = '\u2014';
    $('lpBal').value = '\u2014';
  }
}

async function findPair(token) {
  const fac = new ethers.Contract(net().factory, ABI_FACTORY, S.provider);
  return fac.getPair(token, net().wbnb);
}

/* ---------- deploy ---------- */

async function deploy() {
  requireWallet();
  await requireChain();
  const name = $('tName').value.trim();
  const sym = $('tSym').value.trim();
  const supplyRaw = $('tSupply').value.trim();
  const tax = parseInt($('tTax').value, 10) || 0;
  const d = parseInt($('tDec').value, 10) || 6;
  const to = $('tTo').value.trim() || S.account;
  if (!name || !sym) throw new Error('name and symbol are required');
  if (!(parseFloat(supplyRaw) > 0)) throw new Error('supply must be positive');
  if (tax > 1000) throw new Error('tax cannot exceed 1000 bps (10%)');
  if (d !== 6 && d !== 18) throw new Error('decimals must be 6 or 18');
  if (!ethers.isAddress(to)) throw new Error('mint-to is not a valid address');

  const supply = ethers.parseUnits(supplyRaw, d);
  const art = ARTIFACTS.FlashUSD;

  log('deploying ' + sym + ' \u2014 confirm in your wallet', 'wait');
  const f = new ethers.ContractFactory(art.abi, art.bytecode, S.signer);
  const c = await f.deploy(name, sym, supply, to, tax, d);
  await c.waitForDeployment();
  const addr = await c.getAddress();

  store('token', addr);
  S.decimals = d;
  drop('pair');
  drop('ctor');
  const ctor = ethers.AbiCoder.defaultAbiCoder()
    .encode(['string', 'string', 'uint256', 'address', 'uint16', 'uint8'], [name, sym, supply, to, tax, d])
    .slice(2);
  store('ctor', ctor);

  log('token deployed: ' + addr, 'ok');
  /* a hand deployed token lands in the wallet too, not just the one-click one */
  if (autoWatchOn()) await addTokenToWallet(addr, sym, d);
  log('next: seed a pool on the liquidity tab', 'ok');
}

/* ---------- one click USDT ---------- */

/*  A clone only stops feeling fake when everything around it matches the real
    thing: the genuine tether icon, the exact 6 decimals, a verified contract, a
/*  A clone only stops feeling fake when everything around it matches the real
    thing: the genuine tether icon, the exact 6 decimals, a verified contract, a
    price and a real balance in the wallet. The icon is bundled in assets/ so the
    page renders with no network at all; the per chain canonical url is only what
    gets handed to the wallet, because metamask fetches the image itself. */
const USDT_LOGO = 'assets/usdt-logo.png';
const USDT_LOGO_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='16' fill='%2300898a'/><rect x='7' y='9' width='18' height='4' rx='1' fill='%23fff'/><rect x='14' y='9' width='4' height='16' rx='1' fill='%23fff'/></svg>";

/*  bscusd is what the real contract actually answers on bsc now (binance-peg
    renamed it), so that preset survives a side-by-side comparison. */
const USDT_PRESETS = {
  tether: { name: 'Tether USD', sym: 'USDT' },
  bscusd: { name: 'BSC-USD', sym: 'BSC-USD' },
  flash: { name: 'Tether USD (Flash)', sym: 'USDT.f' },
};
const preset = () => {
  const v = $('ocPreset').value;
  if (v === 'custom') return { name: $('ocName').value.trim(), sym: $('ocSym').value.trim() };
  return USDT_PRESETS[v] || USDT_PRESETS.tether;
};

const realUsdt = () => net().usdt || null;

/*  Per chain tether icon from the trustwallet asset repo. It is only used as a
    wallet image and in the ui, the bundled png is the offline fallback. */
const usdtLogoRemote = () =>
  net().usdt && net().slug
    ? 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/' +
      net().slug +
      '/assets/' +
      net().usdt +
      '/logo.png'
    : null;
const usdtLogo = () => usdtLogoRemote() || USDT_LOGO;

/*  Chains come straight from the registry, so adding one stays a single entry. */
const chainKeys = () => Object.keys(CHAINS);

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/*  Rough gas for each transaction this button sends, in BNB, so the preflight
    line can be honest about the total instead of surprising anyone. */
const OC_GAS = { deploy: 0.0004, pool: 0.0004, lock: 0.0008, buffer: 0.0006 };

const ocConfirmations = (p) => 1 + 1 + (p.watch ? 1 : 0) + (p.seed ? 2 : 0) + (p.lock ? 3 : 0);

/*  One place that turns the form into typed values, so every bound is checked
    before a single transaction is sent. */
function ocParams() {
  const { name, sym } = preset();
  if (!name || name.length > 32) throw new Error('name must be 1\u201332 characters');
  if (!sym || sym.length > 11) throw new Error('symbol must be 1\u201311 characters');
  if (!/^[\x20-\x7e]+$/.test(name) || !/^[\x20-\x7e]+$/.test(sym)) {
    throw new Error('name and symbol must be plain ascii');
  }

  const amount = units(($('ocAmt').value || '').replace(/,/g, ''), 6);
  if (!amount) throw new Error('amount must be a positive number');
  if (amount > 10n ** 18n) throw new Error('amount is too large');

  const tax = parseInt($('ocTax').value, 10) || 0;
  if (tax < 0 || tax > 1000) throw new Error('tax is 0\u20131000 bps, so 10% at most');

  const mins = parseInt($('ocDeadline').value, 10) || 0;
  if (mins < 1 || mins > 120) throw new Error('deadline is 1\u2013120 minutes');

  const seed = $('ocPool').checked;
  const bnb = seed ? units($('ocBnb').value.trim(), 18) : 0n;
  if (seed && !bnb) throw new Error('the pool needs a positive bnb amount');

  const lock = $('ocLock').checked;
  const lockDays = lock ? parseInt($('ocLockDays').value, 10) || 0 : 0;
  if (lock && !seed) throw new Error('locking the LP needs the pool on');
  if (lock && (lockDays < 1 || lockDays > 3650)) throw new Error('lock is 1\u20133650 days');

  const gasBnb = OC_GAS.deploy + OC_GAS.buffer + (seed ? OC_GAS.pool : 0) + (lock ? OC_GAS.lock : 0);
  const watch = $('ocWatch').checked;
  const verify = $('ocVerify').checked;
  return { name, sym, amount, bnb, tax, mins, seed, lock, lockDays, gasBnb, watch, verify };
}

/*  The preflight line: what exactly will happen, and what it will cost. Returns
    the parsed params so the caller can reuse them, or null when the form is bad. */
function ocSay() {
  const el = $('ocSay');
  let p;
  try {
    p = ocParams();
  } catch (e) {
    el.className = 'ocsay bad';
    el.textContent = e.message;
    return null;
  }
  el.className = 'ocsay';
  if (!S.account) {
    el.textContent = 'connect a wallet to see the exact plan and cost.';
    return p;
  }

  const total = Number(ethers.formatEther(p.bnb)) + (S.gasBnb || p.gasBnb);
  const out = [
    'creates <b>' + esc((+ethers.formatUnits(p.amount, 6)).toLocaleString()) + ' ' + esc(p.sym) + '</b> to <b>' +
      esc(S.account.slice(0, 6) + '\u2026' + S.account.slice(-4)) + '</b>',
  ];
  if (p.seed) out.push('pool fed with <b>' + (+ethers.formatEther(p.bnb)).toFixed(4) + ' ' + esc(net().sym) + '</b>');
  if (p.lock) out.push('LP locked <b>' + p.lockDays + ' days</b>');
  out.push(p.tax ? '<b>' + p.tax / 100 + '%</b> tax' : 'no tax');
  out.push(p.verify && apiKey() ? 'source verified' : p.verify ? 'verify skipped, no key' : 'left unverified');
  if (p.lock) out.push('note: the LP keeps the whole pool, so your wallet ends at 0 ' + esc(p.sym));
  out.push('<b>' + ocConfirmations(p) + '</b> confirmations');
  out.push(
    'costs about <b>' + total.toFixed(4) + ' ' + esc(net().sym) + '</b>' + (S.bnbUsd ? ' (~$' + (total * S.bnbUsd).toFixed(2) + ')' : '')
  );
  if (S.balance != null) {
    const have = Number(ethers.formatEther(S.balance));
    out.push(
      have >= total
        ? 'wallet holds ' + have.toFixed(4)
        : 'wallet holds ' + have.toFixed(4) + ' \u2014 <b>short ' + (total - have).toFixed(4) + '</b>'
    );
    el.className = have >= total ? 'ocsay' : 'ocsay short';
  }
  el.innerHTML = out.join(' \u00b7 ');
  return p;
}

/*  Sets the pool to whatever the wallet can actually cover, so a small balance
    still gets the coin instead of a refusal at press time. */
function fitToBalance() {
  if (S.balance == null) return action(refresh)();
  const gas = (S.gasBnb || OC_GAS.deploy + OC_GAS.buffer + OC_GAS.pool) * 1.25;
  const spendable = Number(ethers.formatEther(S.balance)) - gas;
  if (spendable <= 0.0002) {
    $('ocPool').checked = false;
    $('ocBnb').disabled = true;
    $('ocLock').checked = false;
    log('the balance cannot cover a pool \u2014 pool off, the coin still gets minted to you', 'wait');
  } else {
    const v = Math.floor(spendable * 10000) / 10000;
    $('ocPool').checked = true;
    $('ocBnb').disabled = false;
    $('ocBnb').value = v.toFixed(4);
    log('pool set to ' + v.toFixed(4) + ' ' + net().sym + ' \u2014 that is what the wallet can cover', 'ok');
  }
  ocSay();
}

/*  Best effort usd figure for the preflight line: the real stable/wrapped pair on
    the selected chain is the oracle, so no external service is involved. */
async function bnbPrice() {
  if (S.bnbUsd && Date.now() - S.bnbAt < 60000) return S.bnbUsd;
  try {
    if (!realUsdt()) return null;
    const pair = await findPair(realUsdt());
    if (!pair || pair === ethers.ZeroAddress) return null;
    const pr = new ethers.Contract(pair, ABI_PAIR, S.provider);
    const [r0, r1] = await pr.getReserves();
    const t0 = (await pr.token0()).toLowerCase();
    const usd = t0 === net().wbnb.toLowerCase() ? r0 : r1;
    const bnbRes = t0 === net().wbnb.toLowerCase() ? r1 : r0;
    if (usd === 0n || bnbRes === 0n) return null;
    S.bnbUsd = Number(ethers.formatUnits(usd, 6)) / Number(ethers.formatEther(bnbRes));
    S.bnbAt = Date.now();
    return S.bnbUsd;
  } catch {
    return null;
  }
}

/*  Real cost of the gas this run will use on the selected chain: an upper bound
    on units, priced with whatever the rpc currently quotes. Falls back to the
    static estimate when fee data is unavailable. */
async function gasCost(p) {
  try {
    const fee = await S.provider.getFeeData();
    const price = fee.maxFeePerGas ?? fee.gasPrice;
    if (!price) return p.gasBnb;
    const units = 320000n + (p.seed ? 190000n : 0n) + (p.lock ? 260000n : 0n);
    return Number(ethers.formatEther(price * units));
  } catch {
    return p.gasBnb;
  }
}

/*  Everything on screen that names the chain, its coin or its explorer, in one
    place, so switching chains cannot leave a stale label behind. */
const scanName = () => {
  const host = net().scan.replace(/^https?:\/\//, '').split('/')[0];
  return host.replace(/^(api|testnet|sepolia|optimistic)\./, '').replace(/\.(com|io|org)$/, '');
};

function relabel() {
  const c = net();
  $('ocBnbLabel').textContent = 'native into the pool (' + c.sym + ')';
  $('ocKeyLabel').textContent = scanName() + ' api key \u2014 verifies the source';
  $('oc1').textContent = 'switch the wallet to ' + c.label;
  $('netHint').textContent = c.usdt
    ? 'deploys on ' + c.label + ' and prices the pool against real ' + c.sym + ' liquidity.'
    : c.label + ' has no real tether, so the usd figure and the wallet logo fall back to the bundled icon.';
  $('netNote').textContent =
    'the one-click card above uses this chain. ' + (c.usdt ? '' : 'no real tether here, so pricing falls back. ');
  $('mBalK').textContent = 'gas balance (' + c.sym + ')';
  $('ocLogo').src = usdtLogo();
  $('ocDoneLogo').src = usdtLogo();
  S.gasBnb = null;
  $('stVerify').className = 'note';
  ocSay();
}

/*  The button always names the amount and the symbol that are actually loaded. */
function ocLabel() {
  $('btnOneClick').textContent = 'create ' + ($('ocAmt').value.trim() || '5000') + ' ' + preset().sym + ' now';
  ocSay();
}

const OC_STEPS = ['oc1', 'oc2', 'oc3', 'oc4', 'oc5', 'oc6', 'oc7'];

function ocStep(id, state) {
  const el = $(id);
  if (el) el.className = state || '';
}

function ocReset() {
  OC_STEPS.forEach((id) => ocStep(id));
  $('ocDone').classList.remove('on');
  $('ocDoneAddr').textContent = '';
}

/*  wallet_watchAsset is the only way a brand new token can appear in a wallet
    without the user hunting for the address, and the image it carries is what
    makes the token show up with the tether logo next to it. metamask fetches the
    url itself, so a hosted url is best, then the bundled file over http, then a
    self contained data uri that needs no network at all. */
async function addTokenToWallet(addr, sym, d) {
  const hosted = location.protocol.startsWith('http') ? new URL(USDT_LOGO, location.href).href : null;
  const images = [usdtLogoRemote(), hosted, window.USDT_LOGO_DATA, USDT_LOGO_SVG].filter(Boolean);
  for (const image of images) {
    const options = { address: addr, symbol: sym, decimals: d, image };
    try {
      await window.ethereum.request({ method: 'wallet_watchAsset', params: { type: 'ERC20', options } });
      logoAttached(sym);
      return true;
    } catch (e) {
      const why = explain(e);
      /* already in the wallet: nothing to do, and no prompt was shown */
      if (/already/i.test(why)) {
        logoAttached(sym, true);
        return true;
      }
      if (/reject|denied|deny/i.test(why)) {
        log('wallet-add dismissed \u2014 it is re-added automatically next visit', 'wait');
        return false;
      }
    }
  }
  log('the wallet refused the add \u2014 token address: ' + addr, 'wait');
  return false;
}

/*  Visible proof that the icon went with the token, since that is the whole point
    of the wallet add. Re-runnable from the token card at any time. */
function logoAttached(sym, already) {
  const el = $('stLogo');
  if (el) {
    el.className = 'note good';
    el.textContent = already
      ? sym + ' is already in the wallet, with its logo.'
      : sym + ' added with the tether logo \u2014 it shows next to the token in the wallet.';
  }
  log(already ? sym + ' already in the wallet' : sym + ' added to the wallet with its logo', 'ok');
}

/*  Wallets forget tokens when the account changes, the extension is reset or the
    row is removed, so the stored token is quietly re-offered on every visit and
    every chain switch unless this is turned off. */
const autoWatchOn = () => localStorage.getItem(KEY + 'autowatch') !== '0';

async function reAddStored() {
  if (!autoWatchOn() || !window.ethereum) return;
  const t = tokenAddr();
  if (!t) return;
  try {
    const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.provider || new ethers.BrowserProvider(window.ethereum));
    await addTokenToWallet(t, await c.symbol(), await c.decimals());
  } catch {
    /* chain without that token, or no provider yet */
  }
}

/*  Everything a person would otherwise click through by hand, in one press:
    mainnet, deploy, mint to self, add to wallet, seed a pool. Every step is
    still a wallet confirmation, so nothing happens without the user. */
async function oneClickUsdt() {
  if (!window.ethereum) throw new Error('no wallet extension \u2014 install metamask, then reload this page');
  if (!S.signer) await connect();
  requireWallet();

  /*  ocParams validates every field, so a bad form stops here with one clear
      message instead of a half finished run. */
  const p = ocParams();
  const amountRaw = ethers.formatUnits(p.amount, 6);
  ocLabel();

  ocReset();

  /*  the chain comes from the card select, so the same button works on every
      listed chain. the select moves first so the address is stored per chain. */
  S.decimals = null;
  paint();
  ocStep('oc1', 'run');
  log('one click: switching to ' + net().name, 'wait');
  await ensureChain();
  await requireChain();
  ocStep('oc1', 'done');

  /*  price the run in usd too, now that there is a provider to read the real
      pair from. failure is fine, the line simply stays in native units. */
  S.bnbUsd = await bnbPrice();
  S.gasBnb = await gasCost(p);
  ocSay();

  const bal = await S.provider.getBalance(S.account);
  S.balance = bal;
  const gasWei = ethers.parseEther((S.gasBnb || p.gasBnb).toFixed(6));
  const need = p.bnb + gasWei;
  if (bal < need) {
    throw new Error(
      'not enough ' + net().sym + ': ' + (+ethers.formatEther(need)).toFixed(4) + ' needed (' +
        (+ethers.formatEther(p.bnb)).toFixed(4) + ' pool + ' + (+ethers.formatEther(gasWei)).toFixed(4) +
        ' gas), the wallet has ' + (+ethers.formatEther(bal)).toFixed(4) + ' \u2014 short ' +
        (+ethers.formatEther(need - bal)).toFixed(4) +
        '. press "fit the pool to my balance", or untick the pool to mint without one.'
    );
  }

  /*  Seeding takes a second slice of supply back out of the wallet, so mint
      double and keep exactly the amount that was asked for in the balance. */
  const supply = p.seed ? p.amount * 2n : p.amount;

  ocStep('oc2', 'run');
  log('deploying ' + p.sym + ' \u2014 confirm in your wallet', 'wait');
  const art = ARTIFACTS.FlashUSD;
  const c = await new ethers.ContractFactory(art.abi, art.bytecode, S.signer).deploy(
    p.name,
    p.sym,
    supply,
    S.account,
    p.tax,
    6
  );
  await c.waitForDeployment();
  const addr = await c.getAddress();

  store('token', addr);
  S.decimals = 6;
  drop('pair');
  store(
    'ctor',
    ethers.AbiCoder.defaultAbiCoder()
      .encode(
        ['string', 'string', 'uint256', 'address', 'uint16', 'uint8'],
        [p.name, p.sym, supply, S.account, p.tax, 6]
      )
      .slice(2)
  );
  ocStep('oc2', 'done');
  ocStep('oc3', 'done');
  log(p.sym + ' live at ' + addr + ' \u2014 ' + amountRaw + ' minted to you', 'ok');

  if (p.watch) {
    ocStep('oc4', 'run');
    await addTokenToWallet(addr, p.sym, 6);
    ocStep('oc4', 'done');
  } else {
    ocStep('oc4', 'skip');
  }

  if (p.seed) {
    ocStep('oc5', 'run');
    const tok = new ethers.Contract(addr, ARTIFACTS.FlashUSD.abi, S.signer);
    log('approving the router \u2014 confirm in your wallet', 'wait');
    await (await tok.approve(net().router, p.amount)).wait();
    log('seeding the pool \u2014 confirm in your wallet', 'wait');
    const router = new ethers.Contract(net().router, ABI_ROUTER, S.signer);
    const dl = Math.floor(Date.now() / 1000) + p.mins * 60;
    await (await router.addLiquidityETH(addr, p.amount, 0, 0, S.account, dl, { value: p.bnb })).wait();
    const pair = await findPair(addr);
    if (pair && pair !== ethers.ZeroAddress) {
      store('pair', pair);
      log('pool live: ' + pair, 'ok');
    } else {
      log('pool added but not indexed yet \u2014 refresh in a moment', 'wait');
    }
    ocStep('oc5', 'done');
  } else {
    ocStep('oc5', 'skip');
    ocStep('oc7', 'skip');
  }

  /*  an unverified contract is the loudest "this is a copy" signal there is, so
      verification fires on its own when a key is saved. it polls in the
      background and never blocks the remaining steps. */
  if (p.verify && apiKey()) {
    ocStep('oc6', 'run');
    verifyToken(addr)
      .then(() => ocStep('oc6', 'done'))
      .catch((e) => {
        ocStep('oc6', 'skip');
        log('verify failed: ' + explain(e), 'err');
      });
  } else {
    ocStep('oc6', 'skip');
    log(p.verify ? 'verify skipped \u2014 no bscscan api key saved' : 'verification left for later', 'wait');
  }

  if (p.lock && p.seed) {
    ocStep('oc7', 'run');
    try {
      await lockLp(100, p.lockDays);
      ocStep('oc7', 'done');
    } catch (e) {
      ocStep('oc7', 'skip');
      log('lock failed, the LP is still yours \u2014 ' + explain(e), 'err');
    }
  }

  $('ocDoneName').textContent = p.name;
  $('ocDoneSym').textContent = p.sym + ' \u00b7 6 decimals';
  $('ocDoneAmt').textContent = (+amountRaw).toLocaleString();
  $('ocDoneSym2').textContent = p.sym;
  $('ocDoneAddr').textContent = addr;
  $('ocDone').classList.add('on');
  log('done \u2014 ' + amountRaw + ' ' + p.sym + ' is in your wallet', 'ok');
}

/* ---------- liquidity ---------- */

async function addLiquidity() {
  requireWallet();
  await requireChain();
  const t = requireToken();
  const d = await ensureDecimals();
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
  await requireChain();
  const t = requireToken();
  const p = requirePair();
  const pct = Math.min(100, Math.max(1, parseInt($('pullPct').value, 10) || 100));

  const pr = new ethers.Contract(p, ABI_PAIR, S.signer);
  const lp = await pr.balanceOf(S.account);
  if (lp <= 0n) throw new Error('you hold no LP tokens in this wallet');
  const amt = (lp * BigInt(pct)) / 100n;
  if (amt <= 0n) throw new Error('that percentage rounds down to zero LP tokens');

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
  saveWallets(list);
  renderWallets();
  log('generated ' + n + ' wallets', 'ok');
}

async function fundWallets() {
  requireWallet();
  await requireChain();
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

/*  Split on the first comma only, so a thousands separator survives, and let
    parseUnits be the judge of what is a number � it rejects the same things
    the send would, instead of letting parseFloat wave them through. */
function parseBatch(d) {
  return $('bLines')
    .value.split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const at = l.indexOf(',');
      if (at === -1) return { address: l, amount: '' };
      const address = l.slice(0, at).trim();
      const amount = l.slice(at + 1).replace(/,/g, '').trim();
      return { address, amount };
    })
    .filter((r) => ethers.isAddress(r.address) && units(r.amount, d) !== null);
}

/*  The native send takes its amount from a single field, so only addresses
    matter here and a missing amount column must not disqualify a row. */
function parseAddresses() {
  return $('bLines')
    .value.split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(',')[0].trim())
    .filter((a) => ethers.isAddress(a));
}

/*  parseUnits or null, so callers can validate without try/catch. */
function units(v, d) {
  try {
    const x = ethers.parseUnits(v, d ?? dec());
    return x > 0n ? x : null;
  } catch {
    return null;
  }
}

function countBatch(d) {
  const rows = parseBatch(d);
  $('bInfo').textContent = rows.length + ' valid rows';
  if (rows.length) {
    const total = rows.reduce((a, r) => a + (units(r.amount) || 0n), 0n);
    $('bInfo').textContent += ' \u00b7 ' + (+ethers.formatUnits(total, dec())).toLocaleString() + ' tokens total';
  }
  $('bRows').value = rows.length;
  return rows;
}

async function deployBatch() {
  requireWallet();
  await requireChain();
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
  await requireChain();
  const t = requireToken();
  const b = batchAddr();
  if (!b) throw new Error('deploy the batch sender first');

  const d = await ensureDecimals();
  const rows = countBatch(d);
  if (!rows.length) throw new Error('no valid rows');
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
  await requireChain();
  const b = batchAddr();
  if (!b) throw new Error('deploy the batch sender first');
  const rows = parseAddresses();
  if (!rows.length) throw new Error('no valid addresses');
  const each = ethers.parseEther($('bBnb').value.trim());
  if (each <= 0n) throw new Error('bnb per address must be positive');

  const c = new ethers.Contract(b, ARTIFACTS.BatchSender.abi, S.signer);
  log('sending bnb to ' + rows.length + ' addresses', 'wait');
  await (await c.disperseEtherEqual(rows, each, { value: each * BigInt(rows.length) })).wait();
  log('bnb sent', 'ok');
}

/* ---------- manage ---------- */

async function mintMore() {
  requireWallet();
  await requireChain();
  const t = requireToken();
  const d = await ensureDecimals();
  const amt = ethers.parseUnits($('mintAmt').value.trim(), d);
  if (amt <= 0n) throw new Error('mint amount must be positive');

  const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.signer);
  log('minting ' + ethers.formatUnits(amt, d) + '\u2026', 'wait');
  await (await c.mint(S.account, amt)).wait();
  log('minted', 'ok');
}

async function setTax() {
  requireWallet();
  await requireChain();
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
  await requireChain();
  const pct = Math.min(100, Math.max(1, parseInt($('lockPct').value, 10) || 100));
  const days = Math.max(1, parseInt($('lockDays').value, 10) || 90);
  await lockLp(pct, days);
}

/*  Locks a percentage of the LP the wallet holds. Shared by the manage tab and
    the one click, which always locks the whole position. */
async function lockLp(pct, days) {
  const p = requirePair();

  const pr = new ethers.Contract(p, ABI_PAIR, S.signer);
  const lp = await pr.balanceOf(S.account);
  if (lp <= 0n) throw new Error('you hold no LP tokens in this wallet');
  const amt = (lp * BigInt(pct)) / 100n;
  if (amt <= 0n) throw new Error('that percentage rounds down to zero LP tokens');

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

  log('approving locker\u2026', 'wait');
  await (await pr.approve(l, amt)).wait();

  const until = Math.floor(Date.now() / 1000) + days * 86400;
  log('locking ' + pct + '% for ' + days + ' days\u2026', 'wait');
  const c = new ethers.Contract(l, ARTIFACTS.Locker.abi, S.signer);
  const tx = await c.lock(p, amt, until);
  const rc = await tx.wait();

  let id = '?';
  for (const lg of rc.logs || []) {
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
  await requireChain();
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
  /*  etherscan v2 answers any of their chains off one host, but only with the
      chain id attached. bsc keeps its own v1 host and needs no id. */
  if (net().chainid) params = { ...params, chainid: net().chainid };
  const body = new URLSearchParams(params);
  const r = await fetch(net().api, { method: 'POST', body });
  const raw = await r.text();
  if (!r.ok) throw new Error('explorer http ' + r.status);
  try {
    return JSON.parse(raw);
  } catch {
    /* rate limits and bad keys come back as an html page */
    throw new Error('explorer did not return json \u2014 bad key, or rate limited: ' + raw.slice(0, 120).trim());
  }
}

/*  One key works for both networks, so it is remembered outside the per-chain
    keyspace. A saved key means the one click can verify its own contract without
    anyone touching the manage tab. */
const keyStore = () => KEY + 'apikey';
const apiKey = () => localStorage.getItem(keyStore()) || $('apiKey').value.trim() || $('ocKey').value.trim();

async function verifyToken(t) {
  const key = apiKey();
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
      $('stVerify').textContent = 'verified on chain \u2014 the green check is live';
      $('stVerify').className = 'note good';
      log('verified on chain', 'ok');
      return;
    }
    const res = String(st.result || '');
    if (/pending/i.test(res) || /queue/i.test(res)) continue;
    throw new Error('verify failed: ' + res);
  }
  log('still pending \u2014 check the explorer manually in a minute', 'wait');
}

async function verifySource() {
  await verifyToken(requireToken());
}

/* ---------- listing kit ---------- */

/*  Wallets and token lists need the icon and a small json next to each other, so
    the pair is handed over ready to submit instead of described in prose. */
async function downloadKit() {
  const t = requireToken();
  const { name, sym } = preset();
  const info = {
    name,
    symbol: sym,
    type: 'BEP20',
    decimals: 6,
    website: 'https://tether.to',
    description: name + ' on ' + net().name + ', 6 decimals, deployable clone for testing and demos.',
    explorer: net().scan + '/token/' + t,
    status: 'active',
    id: t,
    tags: ['stablecoin'],
  };
  /*  a tokenlist entry with the icon embedded, so a wallet that reads lists keeps
      the logo even when github is unreachable */
  const list = {
    name: 'Flash USDT',
    timestamp: new Date().toISOString(),
    version: { major: 1, minor: 0, patch: 0 },
    logoURI: usdtLogoRemote() || undefined,
    tokens: [
      {
        chainId: parseInt(net().id, 16),
        address: t,
        name,
        symbol: sym,
        decimals: 6,
        logoURI: usdtLogoRemote() || window.USDT_LOGO_DATA,
      },
    ],
  };
  const grab = (blob, file) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  grab(new Blob([JSON.stringify(info, null, 2)], { type: 'application/json' }), 'info.json');
  await sleep(300);
  grab(new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' }), 'tokenlist.json');
  await sleep(300);
  try {
    const r = await fetch(usdtLogoRemote() || USDT_LOGO);
    grab(await r.blob(), 'logo.png');
    log(
      'kit downloaded \u2014 logo.png + info.json for a trustwallet style listing, tokenlist.json for a wallet that reads token lists',
      'ok'
    );
  } catch {
    log('the json files downloaded, but the local logo could not be read', 'wait');
  }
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

  $('btnOneClick').onclick = () => action(oneClickUsdt)();
  $('btnFit').onclick = () => fitToBalance();
  $('ocAmt').oninput = ocLabel;
  $('ocPreset').onchange = () => {
    const custom = $('ocPreset').value === 'custom';
    $('ocCustomRow').classList.toggle('hidden', !custom);
    $('ocCustomHint').classList.toggle('hidden', !custom);
    const { name, sym } = preset();
    $('oc2').textContent = 'deploy ' + (name || 'the token') + (sym ? ' \u2014 ' + sym : '') + ', 6 decimals';
    ocLabel();
  };
  ['ocName', 'ocSym'].forEach((id) => ($(id).oninput = ocLabel));
  ['ocBnb', 'ocTax', 'ocDeadline', 'ocLockDays'].forEach((id) => ($(id).oninput = ocSay));
  ['ocWatch', 'ocVerify'].forEach((id) => ($(id).onchange = ocSay));
  $('ocLock').onchange = () => {
    $('ocLockHint').classList.toggle('hidden', !$('ocLock').checked);
    $('ocLockDays').disabled = !$('ocLock').checked;
    ocSay();
  };
  const syncKey = (v) => {
    v = (v || '').trim();
    $('ocKey').value = v;
    $('apiKey').value = v;
    if (v) localStorage.setItem(keyStore(), v);
    else localStorage.removeItem(keyStore());
  };
  syncKey(localStorage.getItem(keyStore()) || '');
  $('ocKey').oninput = () => syncKey($('ocKey').value);
  $('apiKey').oninput = () => syncKey($('apiKey').value);
  $('ocAuto').checked = autoWatchOn();
  $('ocAuto').onchange = () => localStorage.setItem(KEY + 'autowatch', $('ocAuto').checked ? '1' : '0');
  $('ocPool').onchange = () => {
    $('ocBnb').disabled = !$('ocPool').checked;
    if (!$('ocPool').checked && $('ocLock').checked) {
      $('ocLock').checked = false;
      $('ocLockDays').disabled = true;
      $('ocLockHint').classList.add('hidden');
    }
    ocSay();
  };
  ['ocLogo', 'ocDoneLogo'].forEach((id) => {
    const img = $(id);
    img.onerror = () => (img.src = USDT_LOGO_SVG);
    if (img.complete && img.naturalWidth === 0) img.src = usdtLogoRemote() || USDT_LOGO_SVG;
  });
  $('btnOcScan').onclick = () =>
    $('ocDoneAddr').textContent && window.open(net().scan + '/token/' + $('ocDoneAddr').textContent, '_blank');
  $('btnOcCopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('ocDoneAddr').textContent);
      log('copied');
    } catch {
      log('clipboard blocked', 'err');
    }
  };
  $('btnOcAgain').onclick = () => {
    ocReset();
    log('ready \u2014 press the green button');
  };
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
    saveWallets([]);
    renderWallets();
    log('wallets cleared');
  };

  $('btnWatch').onclick = () =>
    action(async () => {
      const t = requireToken();
      const c = new ethers.Contract(t, ARTIFACTS.FlashUSD.abi, S.provider);
      await addTokenToWallet(t, await c.symbol(), await c.decimals());
    })();
  $('btnKit').onclick = () => action(downloadKit)();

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
    ['mSupply', 'mHold', 'mPool'].forEach((k) => ($(k).textContent = '\u2014'));
    $('lpBal').value = '\u2014';
    $('stVerify').className = 'note';
    $('stVerify').textContent =
      'not verified yet \u2014 verification is what turns "unverified" into a green check on the explorer.';
    $('stLogo').className = 'note';
    $('stLogo').textContent =
      'the wallet row shows the tether logo because the add carries the icon. press the button above any time to re-attach it.';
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

  $('net').onchange = () => setChain($('net').value, true);
  $('ocNet').onchange = () => setChain($('ocNet').value, true);

  window.ethereum?.on?.('accountsChanged', () => location.reload());
  window.ethereum?.on?.('chainChanged', () => location.reload());
}

/* ---------- boot ---------- */

/*  Both chain selects are built from the registry and kept in step with each
    other, so the card and the network tab can never disagree. */
function fillChains() {
  const opts = chainKeys()
    .map((k) => '<option value="' + k + '">' + esc(CHAINS[k].label) + '</option>')
    .join('');
  $('net').innerHTML = opts;
  $('ocNet').innerHTML = opts;
  const saved = localStorage.getItem(KEY + 'chain');
  const start = saved && CHAINS[saved] ? saved : 'mainnet';
  $('net').value = start;
  $('ocNet').value = start;
}

function setChain(k, switched) {
  if (!CHAINS[k]) return;
  $('net').value = k;
  $('ocNet').value = k;
  localStorage.setItem(KEY + 'chain', k);
  S.decimals = null;
  relabel();
  paint();
  if (switched && S.signer) {
    action(async () => {
      await ensureChain();
      await reAddStored();
    })();
  }
}

fillChains();
renderWallets();
fillSources();
wire();
relabel();
paint();
$('bInfo').textContent = '';
if (!window.ethereum) banner('No wallet extension found. Install MetaMask, then reload this page.');

