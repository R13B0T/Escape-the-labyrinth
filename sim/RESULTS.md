# Simulator results

Heuristic bots, 1,000 games per difficulty and player count, seed 1. Regenerate with `node sim/run.js 1000 legacy` and `node sim/run.js 1000 new`.

"legacy" approximates the original v3 rules: an open maze, wandering Minotaur, no time limit, no collapse, and a 1 AP rescue.

```
preset=legacy games=1000 per cell
┌─────────┬────────────┬─────────┬────────┬───────────┬───────────┬──────────────┬───────────┬───────────────┬──────────────────┬───────────────┐
│ (index) │ mode       │ players │ win    │ winRounds │ allRounds │ stars        │ closeLoss │ downedPerGame │ collapsedPerGame │ reasons       │
├─────────┼────────────┼─────────┼────────┼───────────┼───────────┼──────────────┼───────────┼───────────────┼──────────────────┼───────────────┤
│ 0       │ 'Intro'    │ 2       │ '100%' │ '6.5'     │ '6.6'     │ '0%/23%/77%' │ '100%'    │ '0.0'         │ '0.0'            │ 'turn cap 0%' │
│ 1       │ 'Intro'    │ 3       │ '100%' │ '6.8'     │ '7.0'     │ '0%/22%/77%' │ '100%'    │ '0.0'         │ '0.0'            │ 'turn cap 0%' │
│ 2       │ 'Intro'    │ 4       │ '100%' │ '6.6'     │ '6.6'     │ '1%/19%/80%' │ '–'       │ '0.1'         │ '0.0'            │ ''            │
│ 3       │ 'Standard' │ 2       │ '100%' │ '6.7'     │ '6.8'     │ '0%/45%/55%' │ '100%'    │ '0.0'         │ '0.0'            │ 'turn cap 0%' │
│ 4       │ 'Standard' │ 3       │ '100%' │ '6.6'     │ '6.6'     │ '1%/40%/59%' │ '–'       │ '0.1'         │ '0.0'            │ ''            │
│ 5       │ 'Standard' │ 4       │ '100%' │ '6.5'     │ '6.6'     │ '1%/39%/60%' │ '100%'    │ '0.1'         │ '0.0'            │ 'turn cap 0%' │
│ 6       │ 'Expert'   │ 2       │ '100%' │ '6.7'     │ '7.0'     │ '0%/45%/54%' │ '100%'    │ '0.0'         │ '0.0'            │ 'turn cap 0%' │
│ 7       │ 'Expert'   │ 3       │ '100%' │ '6.8'     │ '6.8'     │ '1%/44%/55%' │ '100%'    │ '0.1'         │ '0.0'            │ 'turn cap 0%' │
│ 8       │ 'Expert'   │ 4       │ '100%' │ '6.7'     │ '6.7'     │ '2%/40%/58%' │ '100%'    │ '0.2'         │ '0.0'            │ 'turn cap 0%' │
└─────────┴────────────┴─────────┴────────┴───────────┴───────────┴──────────────┴───────────┴───────────────┴──────────────────┴───────────────┘

preset=new games=1000 per cell
┌─────────┬────────────┬─────────┬───────┬───────────┬───────────┬──────────────┬───────────┬───────────────┬──────────────────┬──────────────────────────────────────────────────────────────────────────┐
│ (index) │ mode       │ players │ win   │ winRounds │ allRounds │ stars        │ closeLoss │ downedPerGame │ collapsedPerGame │ reasons                                                                  │
├─────────┼────────────┼─────────┼───────┼───────────┼───────────┼──────────────┼───────────┼───────────────┼──────────────────┼──────────────────────────────────────────────────────────────────────────┤
│ 0       │ 'Intro'    │ 2       │ '92%' │ '7.9'     │ '8.3'     │ '2%/48%/42%' │ '98%'     │ '0.1'         │ '1.6'            │ 'player lost while downed 2%, time ran out 6%, pedestals collapsed 0%'   │
│ 1       │ 'Intro'    │ 3       │ '91%' │ '8.1'     │ '8.4'     │ '3%/51%/38%' │ '94%'     │ '0.3'         │ '1.5'            │ 'time ran out 4%, player lost while downed 4%, pedestals collapsed 0%'   │
│ 2       │ 'Intro'    │ 4       │ '88%' │ '7.9'     │ '8.1'     │ '3%/46%/39%' │ '98%'     │ '0.5'         │ '1.3'            │ 'player lost while downed 9%, time ran out 3%, pedestals collapsed 0%'   │
│ 3       │ 'Standard' │ 2       │ '73%' │ '7.2'     │ '7.8'     │ '3%/44%/26%' │ '94%'     │ '0.2'         │ '3.1'            │ 'time ran out 22%, pedestals collapsed 1%, player lost while downed 4%'  │
│ 4       │ 'Standard' │ 3       │ '71%' │ '7.5'     │ '8.0'     │ '3%/50%/18%' │ '94%'     │ '0.4'         │ '2.9'            │ 'time ran out 18%, player lost while downed 10%, pedestals collapsed 1%' │
│ 5       │ 'Standard' │ 4       │ '64%' │ '7.5'     │ '7.9'     │ '4%/41%/18%' │ '88%'     │ '0.8'         │ '2.7'            │ 'time ran out 17%, player lost while downed 18%, pedestals collapsed 2%' │
│ 6       │ 'Expert'   │ 2       │ '47%' │ '6.4'     │ '7.2'     │ '1%/23%/22%' │ '90%'     │ '0.2'         │ '4.1'            │ 'time ran out 48%, pedestals collapsed 2%, player lost while downed 4%'  │
│ 7       │ 'Expert'   │ 3       │ '40%' │ '6.7'     │ '7.3'     │ '2%/23%/15%' │ '88%'     │ '0.6'         │ '3.7'            │ 'time ran out 46%, pedestals collapsed 3%, player lost while downed 11%' │
│ 8       │ 'Expert'   │ 4       │ '35%' │ '6.7'     │ '7.1'     │ '3%/19%/13%' │ '82%'     │ '1.0'         │ '3.3'            │ 'time ran out 38%, player lost while downed 25%, pedestals collapsed 2%' │
└─────────┴────────────┴─────────┴───────┴───────────┴───────────┴──────────────┴───────────┴───────────────┴──────────────────┴──────────────────────────────────────────────────────────────────────────┘
```
