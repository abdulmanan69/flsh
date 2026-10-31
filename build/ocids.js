const fs = require('fs');
for (const [h, j] of [
  ['index.html', 'app.js'],
  ['flsh.html', 'flsh.html'],
]) {
  const html = fs.readFileSync(h, 'utf8');
  const js = fs.readFileSync(j, 'utf8');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const set = new Set(ids);
  const refs = [...new Set([...js.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]))];
  const miss = refs.filter((r) => !set.has(r));
  const seen = new Set();
  const dup = ids.filter((x) => (seen.has(x) ? true : (seen.add(x), false)));
  console.log(h + ' -> missing ids: ' + (miss.length ? miss.join(', ') : 'none'));
  console.log(h + ' -> duplicate ids: ' + (dup.length ? dup.join(', ') : 'none'));
  const need = ['ocLogo','ocNet','netHint','netNote','mBalK','ocPreset','ocAmt','ocBnb','ocTax','ocDeadline','ocKey','ocName','ocSym','ocCustomRow','ocCustomHint','ocPool','ocWatch','ocAuto','ocVerify','ocLock','ocLockHint','ocLockDays','ocSay','btnOneClick','btnFit','oc1','oc2','oc3','oc4','oc5','oc6','oc7','ocDone','ocDoneLogo','ocDoneName','ocDoneSym','ocDoneAmt','ocDoneSym2','ocDoneAddr','btnOcScan','btnOcCopy','btnOcAgain','tokRow','tokName','tokSym','tokBal','btnWatch','btnKit','stVerify','stLogo'];
  const gone = need.filter((i) => !set.has(i));
  console.log(h + ' -> missing markup: ' + (gone.length ? gone.join(', ') : 'none'));
  console.log(h + ' -> bundled logo referenced: ' + (/src="assets\/usdt-logo\.png"/.test(html) ? 'yes' : 'NO'));
}
