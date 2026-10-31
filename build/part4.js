"/* ---------- wallets ---------- */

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
"