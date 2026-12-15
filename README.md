[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/muhammadaldy198/swift-tally-7441/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard) [![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/muhammadaldy198/swift-tally-7441/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

# swift-tally

Entry for the make.fun bounty "Fastest top-10 word frequency sprint":
https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636

`node main.ts` reads the single `/input/<id>.in`, writes the ten most frequent words to
`/output/<id>.out` as `word count` lines (count descending, then byte-wise ascending, prefix
first). Plain JavaScript, Node standard library only.

## Design

Scoring is whole-process CPU net of a null entry, so the work is cutting the milliseconds
the program itself adds beyond Node startup.

- **One template literal.** Node strips TypeScript types token by token; the whole program
  is one string passed to `new Function`, so the stripper sees a single token.
- **Packed keys.** Words up to 12 letters pack 5 bits per letter into two integers
  (6 + 6), so equality is two integer compares and no string is ever built while counting.
- **Direct table for short words.** Words of up to 3 letters index a flat count array by
  their packed value and skip hashing entirely; prose is full of them.
- **Open-addressing table.** Longer words probe an Int32 index into stride-4 records
  (key a, key b, count, offset). The table doubles when records pass 2.8x its size.
- **Long words.** Past 12 letters the end is found with native `indexOf` for the next
  space, bounded by the next LF, when the file holds no tab or CR. The key is a hash of
  the first 12 letters, the length, and three sampled bytes (13th, middle, last); a hit
  still compares the full bytes, so hash-collision pairs stay separate.
- **Maglev from the first byte.** Two warm-up solves on small synthetic buffers complete
  the type feedback, then `%OptimizeMaglevOnNextCall` compiles the real run up front.
  Turbofan is disabled; its compile cost exceeds its gain at this size.
- **Sentinel byte.** The buffer is allocated one byte long and terminated with a space,
  so the scan loops need no end checks. `process.reallyExit(0)` skips teardown.

## Tests

`node test.js` runs the program on 68 synthetic inputs (ties, prefix order, constructor,
mixed whitespace, long shared-prefix words, counts past 65535, empty input, and 60 seeded
fuzz texts with words up to 80 letters) and compares against a Map-based oracle.
