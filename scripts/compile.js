// Precompiles contracts to build/ so the page needs no CDN compiler and no fetch().
const fs = require('fs');
const path = require('path');
const solc = require('solc');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'contracts');
const outDir = path.join(root, 'build');

// solc.version() appends '.Emscripten.clang'; verifiers want the bare 'v0.8.20+commit.<hash>'.
const SOLC_VERSION = solc.version().match(/^\d+\.\d+\.\d+\+commit\.[0-9a-f]+/)[0];

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sol'));
const sources = {};
for (const f of files) sources[f] = { content: fs.readFileSync(path.join(dir, f), 'utf8') };

const settings = {
  optimizer: { enabled: true, runs: 200 },
  evmVersion: 'paris',
  outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
};

const output = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources, settings })));

const errors = (output.errors || []).filter((e) => e.severity === 'error');
for (const e of output.errors || []) console.log(e.formattedMessage.trim());
if (errors.length) {
  console.error('\ncompile failed');
  process.exit(1);
}

const artifacts = {};
const verify = {};

for (const f of files) {
  const name = f.replace(/\.sol$/, '');
  const c = output.contracts[f][name];
  artifacts[name] = {
    abi: c.abi,
    bytecode: '0x' + c.evm.bytecode.object,
    deployedBytecode: '0x' + c.evm.deployedBytecode.object,
  };
  // Standard-JSON verification payload: only this contract's file, exact same settings.
  verify[name] = {
    compilerVersion: 'v' + SOLC_VERSION,
    input: JSON.stringify({
      language: 'Solidity',
      sources: { [f]: { content: sources[f].content } },
      settings,
    }),
  };
  console.log(name + ': ' + c.evm.bytecode.object.length / 2 + ' bytes');
}

fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(path.join(outDir, 'artifacts.js'), 'window.ARTIFACTS = ' + JSON.stringify(artifacts, null, 2) + ';\n');

fs.writeFileSync(
  path.join(outDir, 'sources.js'),
  'window.SOURCES = ' +
    JSON.stringify(Object.fromEntries(files.map((f) => [f.replace(/\.sol$/, ''), sources[f].content])), null, 2) +
    ';\n'
);

fs.writeFileSync(path.join(outDir, 'verify.js'), 'window.VERIFY = ' + JSON.stringify(verify, null, 2) + ';\n');

console.log('\nwrote build/artifacts.js, build/sources.js, build/verify.js');
console.log('solc ' + SOLC_VERSION);