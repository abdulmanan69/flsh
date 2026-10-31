const fs = require('fs');
let s = fs.readFileSync('app.js', 'utf8');
s = s.replace(/\r\n/g, '\n');
s = s.replace(/\n{3,}/g, '\n\n');
fs.writeFileSync('app.js', s);
console.log('lines: ' + s.split('\n').length);