"/* ---------- manage ---------- */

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
"