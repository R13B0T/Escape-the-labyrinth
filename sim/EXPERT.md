# Expert playtest

22,002 seeded bot games. New Expert games use the scaled row. The current row is the pre-scaling baseline. Wins require at least one escape. The small comparison used the same 500 starting seeds per party size in each of eight variants. The scaled check used 3,334 new seeds per size.

| Variant | 2 explorers | 3 explorers | 4 explorers | Any escape | All escape | Hits per game |
|---|---:|---:|---:|---:|---:|---:|
| current | 50.4% | 62.6% | 64.6% | 59.2% | 35.3% | 9.7 |
| two | 36.6% | 50.0% | 52.0% | 46.2% | 23.3% | 12.4 |
| range | 43.8% | 58.0% | 59.2% | 53.7% | 28.5% | 11.0 |
| noise | 42.2% | 58.8% | 61.4% | 54.1% | 29.7% | 11.1 |
| collapse | 51.2% | 62.8% | 64.0% | 59.3% | 35.5% | 9.6 |
| twoRange | 25.4% | 39.8% | 47.4% | 37.5% | 15.5% | 14.0 |
| twoCollapse | 36.6% | 48.6% | 48.0% | 44.4% | 23.5% | 12.4 |
| all | 20.4% | 39.8% | 45.8% | 35.3% | 14.1% | 14.5 |
| scaled | 35.0% | 40.3% | 39.7% | 38.3% | 16.8% | 14.0 |

## Recommendation

Compare human playtests against these bot results. The all-four variant concentrates risk on pairs. The scaled version brings party sizes closer together, but four-explorer runs still lose more party members. Report wins and full-party escapes separately. The bots know how to secure pedestals but do not deliberately bait hunters with noise. These percentages estimate bot performance only. Sampling uncertainty for a scaled party size is about ±1.7 percentage points at 95% confidence.

- **two** starts a second hunter in a different safe lair, retaining the cap of three.
- **range** extends tracking from two steps to three.
- **noise** uses normal pursuit speed toward the loudest noise since the previous hunt when no charge or pursuit is available. Forced crossings, traps and placements beat searches and reveals. Most recent breaks ties.
- **collapse** raises the minimum to two attempts per round from round five. Existing gate-open rules still apply. Attempts can land on protected tiles.
- **twoRange** and **twoCollapse** pair the second hunter with one other change. **all** uses all four changes.
- **scaled** uses two hunters for every party. Three explorers add extended range. Four explorers get all four changes and a pursuit die of 1, 2, 2, 3, 3, 3 instead of 1, 1, 2, 2, 3, 3.

## Reproduce

Run from the repository root. Output columns are variant, party size, games, wins, full escapes, gate openings, total hits.

```sh
node sim/expert.js 500 current two range noise collapse twoRange twoCollapse all
OFFSET=500 node sim/expert.js 3334 scaled
```

