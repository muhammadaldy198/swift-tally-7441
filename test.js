const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function oracle(text) {
  const m = new Map();
  for (const w of text.split(/[^a-z]+/)) if (w) m.set(w, (m.get(w) || 0) + 1);
  const a = [...m.entries()];
  a.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
  return a.slice(0, 10).map(e => e[0] + ' ' + e[1]).join('\n') + (a.length ? '\n' : '');
}

function run(text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wf-'));
  const inDir = path.join(dir, 'in'), outDir = path.join(dir, 'out');
  fs.mkdirSync(inDir); fs.mkdirSync(outDir);
  fs.writeFileSync(path.join(inDir, 't.in'), text);
  execFileSync(process.execPath, [path.join(__dirname, 'main.ts')], {
    env: { ...process.env, WF_INPUT_DIR: inDir, WF_OUTPUT_DIR: outDir },
  });
  return fs.readFileSync(path.join(outDir, 't.out'), 'utf8');
}

// Deterministic fuzz: same seed every run, so a failure reproduces exactly.
let seed = 123456789;
function rnd(n) { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed % n; }

const cases = [
  'alpha beta alpha gamma beta alpha delta',
  '\t  constructor\r\nconstructor constructor ten ten ten ten ten ten ten ten ten ten\r nine nine nine nine nine nine nine nine nine a a a a ab ab ab zebra zebra zebra aba aba abab abab abb abb abc abc b b',
  '  solo\t solo\r\n duo  duo duo',
  'ab aba abb b ab ab aba',
  'x '.repeat(70000) + 'y '.repeat(65535) + 'z',
  ('a'.repeat(3000) + ' ').repeat(3) + ('a'.repeat(2999) + 'b ').repeat(3) + 'short short',
  '',
  '   \t\r\n  ',
];
for (let t = 0; t < 60; t++) {
  const vocab = [];
  const nv = 1 + rnd(500);
  for (let v = 0; v < nv; v++) {
    let w = '';
    const len = 1 + rnd(80);
    for (let k = 0; k < len; k++) w += String.fromCharCode(97 + rnd(26));
    vocab.push(w);
  }
  const ws = [' ', '  ', '\t', '\n', '\r\n', '\r', ' \t '];
  let text = rnd(2) ? ws[rnd(ws.length)] : '';
  const nw = rnd(3000);
  for (let k = 0; k < nw; k++) text += vocab[rnd(nv)] + ws[rnd(ws.length)];
  if (rnd(2)) text += vocab[rnd(nv)];
  cases.push(text);
}

let fail = 0;
cases.forEach((text, idx) => {
  const got = run(text), want = oracle(text);
  if (got !== want) { fail++; console.log('FAIL case', idx, '\ngot:\n' + got + 'want:\n' + want); }
});
console.log(fail === 0 ? `ALL PASS (${cases.length} cases)` : `${fail} FAILURES`);
process.exit(fail ? 1 : 0);
