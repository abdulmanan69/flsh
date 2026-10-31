"/* ---------- deploy ---------- */

async function deploy() {
  requireWallet();
  const name = $('tName').value.trim();
  const sym = $('tSym').value.trim();
  const supplyRaw = $('tSupply').value.trim();
  const tax = parseInt($('tTax').value, 10) || 0;
  const d = dec();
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
"