const fs = require('fs');
const q = String.fromCharCode(39);
const nl = String.fromCharCode(10);
let L = fs.readFileSync('app.js', 'utf8').split(nl);
const start = L.findIndex((l) => l.includes('btnForget'));
const end = start + L.slice(start).findIndex((l) => l.trim() === '};');
const pad = '    ';
const block = [
  '  $(' + q + 'btnForget' + q + ').onclick = () => {',
  pad + 'drop(' + q + 'token' + q + ');',
  pad + 'drop(' + q + 'pair' + q + ');',
  pad + 'drop(' + q + 'ctor' + q + ');',
  pad + 'S.decimals = null;',
  pad + 'paint();',
  pad + 'log(' + q + 'forgot the current token' + q + ');',
  '  };',
];
L.splice(start, end - start + 1, ...block);
fs.writeFileSync('app.js', L.join(nl));
console.log('forget block fixed');