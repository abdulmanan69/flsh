"/* ---------- source panel ---------- */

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
"