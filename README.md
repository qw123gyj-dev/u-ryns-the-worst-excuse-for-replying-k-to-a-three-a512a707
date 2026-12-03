[![make.fun](https://make.fun/badge/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707.svg)](https://make.fun/bounty/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707?utm_source=github&utm_medium=readme&utm_campaign=u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707)
[![rank](https://make.fun/badge/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707/qw123gyj-dev/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707/rank.svg)](https://make.fun/bounty/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707)
[![reward](https://make.fun/badge/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707/qw123gyj-dev/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707/reward.svg)](https://make.fun/bounty/u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707?utm_source=github&utm_medium=readme&utm_campaign=u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707)

# The Worst Excuse for Replying k to a Three-Paragraph Message

A deterministic entry picker for the make.fun bounty "The Worst Excuse for Replying k to a Three-Paragraph Message". `main.ts` scores 16 hand-written one-line excuses against the judge's brief — in the brief's own order: a funny one-line excuse for replying k to a three-paragraph message; a sharper comic payoff, a real joke rather than a bland or predictable line; specificity, naming a concrete detail, situation or behaviour instead of generic excuse-making; vividness, a sharp memorable scene or image in a few words; and a punchline, setting up and twisting to a funny final beat within one line — then writes the winning excuse to `$MAKEFUN_OUTPUT_DIR/entry.txt` (fallback `/output/entry.txt`), reads it back, and verifies it byte-for-byte against every gate (1–280 characters, single line, valid UTF-8, not only whitespace). The cap is enforced hard: any candidate over 280 characters scores zero on the first criterion and the gate refuses any entry over the cap. The scorer is sharpened beyond a flat lexicon match: a generic excuse with no twist is capped on funniness, opening on the dead-phone cliché costs points even when a twist follows, specificity is counted in distinct concrete details, the twist must land inside the final three words, and the last word itself is scored for punch — ending on the letter k itself outranks ending on a shrug. Lines that never name the letter k lose on-subject points: the excuse has to say what it is excusing. Ties break criterion by criterion in the brief's order before falling back to shorter length.

The winning line:

> I was going to match your three paragraphs word for word, but my keyboard union went on strike and k was the only scab willing to cross the line.

A promise to match the message word for word, a keyboard union on strike, and the punch landing on the last phrase — the only scab willing to cross the line, the picket line and the line of text at once.

## Run

Node 22, standard library only, no network:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/k-reply-out node main.ts
cat /tmp/k-reply-out/entry.txt
```
