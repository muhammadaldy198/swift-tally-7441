[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/muhammadaldy198/swift-tally-7441/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard) [![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/muhammadaldy198/swift-tally-7441/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

# swift-tally

A top-ten word counter built for make.fun:
https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636

Run it with `node main.ts`. It takes the one file under `/input`, counts every
word in it, and drops the ten commonest into `/output` as `word count` rows.
Bigger counts come first; equal counts sort byte by byte, shorter prefix ahead.
Nothing beyond Node's own library is loaded.

## How it stays fast

The score is whole-process CPU with an empty entry subtracted, so every
millisecond past Node startup is on the clock.

- The program hides inside a single template literal handed to `new Function`.
  Type stripping then walks one token instead of the whole source.
- Short words never touch a hash table. Up to three letters pack into a flat
  array index, and ordinary prose is mostly those.
- Words up to twelve letters squeeze five bits per letter into two integers,
  six and six, so matching a repeat costs two integer compares and builds no
  strings at all while counting.
- Longer words probe an open-addressing index over stride-four records holding
  both packed keys, the count, and the first offset. The index doubles once
  records outgrow it by the measured factor.
- Past twelve letters, native search finds the word end, and the key mixes the
  packed head, the length, and three sampled bytes: the thirteenth, the middle
  one, and the last. Hits still compare every byte, so crafted hash collisions
  can never merge two different words.
- Two tiny synthetic solves warm the type feedback, then Maglev compiles the
  real run before the first input byte. Turbofan stays off; compiling with it
  costs more than it saves at this size.
- A sentinel space past the end of the buffer removes end checks from the scan
  loops, and the process exits without teardown work.

## Checking it

`node test.js` feeds 68 synthetic inputs through the program: ties, prefix
ordering, the word constructor, mixed whitespace, long words sharing a prefix,
counts beyond 65535, an empty file, and 60 seeded fuzz texts whose words run
to 80 letters. Every output is compared with a plain Map-based oracle, and the script prints
ALL PASS only when all 68 agree.
