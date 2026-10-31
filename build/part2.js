"/* ---------- reads ---------- */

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
"