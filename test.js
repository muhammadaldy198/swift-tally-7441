// Oracle tests for the top-10 word counter.
// Each case runs main.ts as a child process with MAKEFUN_INPUT_DIR and
// MAKEFUN_OUTPUT_DIR pointed at a fresh temp folder, then compares the
// output file with a plain Map-based reference implementation.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const main = path.join(__dirname, 'main.ts');

function oracle(text) {
  const counts = new Map();
  for (const w of text.split(/\s+/)) {
    if (w) counts.set(w, (counts.get(w) || 0) + 1);
  }
  const rows = [...counts.entries()].sort((a, b) =>
    b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return rows.slice(0, 10).map(([w, c]) => w + ' ' + c).join('\n') +
    (rows.length ? '\n' : '');
}

function run(text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tally-'));
  const inDir = path.join(dir, 'in');
  const outDir = path.join(dir, 'out');
  fs.mkdirSync(inDir);
  fs.mkdirSync(outDir);
  fs.writeFileSync(path.join(inDir, 'case.in'), text);
  execFileSync(process.execPath, [main], {
    env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir },
  });
  const got = fs.readFileSync(path.join(outDir, 'case.out'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return got;
}

let seed = 123456789;
function rnd() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

const cases = [
  '',
  'a a a b b c',
  'ab aba abb ab aba ab',
  'constructor constructor toString valueOf constructor',
  'one\ttwo\r\nthree   four\n\nfive one two',
  'x'.repeat(3000) + ' ' + 'x'.repeat(2999) + 'a ' + 'x'.repeat(3000),
  'big '.repeat(70000) + 'small '.repeat(66000),
  'the quick brown fox jumps over the lazy dog the fox',
];
for (let i = 0; i < 60; i++) {
  const words = [];
  const n = 50 + Math.floor(rnd() * 500);
  for (let j = 0; j < n; j++) {
    const len = 1 + Math.floor(rnd() * 80);
    let w = '';
    for (let k = 0; k < len; k++) w += String.fromCharCode(97 + Math.floor(rnd() * 26));
    words.push(w);
  }
  cases.push(words.join(rnd() < 0.5 ? ' ' : '\n'));
}

let failed = 0;
cases.forEach((text, i) => {
  const want = oracle(text);
  const got = run(text);
  if (got !== want) {
    failed++;
    console.log('FAIL case', i);
    console.log('want:', JSON.stringify(want.slice(0, 200)));
    console.log('got: ', JSON.stringify(got.slice(0, 200)));
  }
});
console.log(failed === 0
  ? 'ALL PASS ' + cases.length + ' cases'
  : failed + ' of ' + cases.length + ' FAILED');
process.exit(failed === 0 ? 0 : 1);
