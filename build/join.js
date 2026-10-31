const fs = require('fs');
let out = fs.readFileSync('app.js', 'utf8').replace(/^\uFEFF/, '');
out = out.replace(/\s*$/, '') + '\n\n';
for (const p of ['part2', 'part3', 'part4', 'part5', 'part6']) {
  let c = fs.readFileSync('build/' + p + '.js', 'utf8').replace(/^\uFEFF/, '').trim();
  if (c.startsWith('\"')) c = c.slice(1);
  if (c.endsWith('\"')) c = c.slice(0, -1);
  out += c.replace(/^\s+/, '') + '\n\n';
}
fs.writeFileSync('app.js', out);
console.log('lines: ' + out.split('\n').length);
