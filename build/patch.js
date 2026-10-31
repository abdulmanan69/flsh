const fs = require('fs');
let s = fs.readFileSync('app.js', 'utf8');

s = s.replace('  busy: false,\n};', '  busy: false,\n  decimals: null,\n};');
s = s.replace('const dec = () => parseInt', 'const dec = () => S.decimals ?? (parseInt');
s = s.replace('    const d = await c.decimals();', '    const d = await c.decimals();\n    S.decimals = d;');

fs.writeFileSync('app.js', s);
console.log('patched');