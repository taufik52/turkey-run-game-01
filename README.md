# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/taufik52/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/taufik52/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Giblet's Great Escape: a turkey runs the farmyard, sneaks through the barn, and survives the kitchen to slip out the back door before Farmer Bram catches him. A complete 2D canvas escape game with a title screen, three stages, a HUD of score, distance and lives, and caught / escaped end screens with restart.

## Round 4 — what got better

- **Rolling barrels:** the barn has a new hazard — wooden barrels that roll toward Giblet faster than the road scrolls, so you have to time the jump, not just clear a static fence. Knives never land near one.
- **Pickup combos:** grabbing pickups back-to-back builds a combo — every 3 pickups raises the pickup multiplier (up to x4), shown as a gold COMBO badge under the score, with the pickup jingle climbing in pitch as the combo grows. Stumbling or waiting too long resets it.
- **A real difficulty ramp:** each stage is faster than the last now (farmyard 1.00x, barn 1.04x, kitchen 1.09x), Bram keeps pace with you, and hazards pack tighter in the barn and kitchen — stage 2–3 no longer feel like stage 1.
- **Play screenshot:** the mid-game shot now frames the barn, so the barrel is visible in the screenshots.

## Round 3 — what got better

- **Knives you can actually see — and survive:** knives are now thrown from just off the right edge, so you watch each one fall with a pulsing red target marking exactly where it will stick. A knife is only thrown when the ground there is clear of other hazards for 380px on both sides, so a stuck blade never lands on the heels of a fence you are already jumping — the trap that caused every lost life in testing is gone.
- **Fair knives:** falling knives fall slower, spawn less often, and never land on the spot Giblet is committed to. A knife in the air cannot catch a jumping turkey; only the landing, or the stuck blade, hurts, and the stuck blade's hitbox is its buried half.
- **No more ambush at the stage door:** hazards used to spawn on top of Giblet the moment a stage changed; the road ahead is now always clear for a breath after each stage banner.
- **Room to jump:** hazards are spaced wider and Giblet jumps higher, so a landing never drops him straight onto the next fence.
- **Livelier run:** dust puffs at Giblet's feet, and the distant barn is a proper little barn on the horizon instead of a flat red wall.
- **Best score:** your best run is saved on this browser and shown on the title screen; beating it earns a NEW BEST SCORE! banner.
- **Cleaner feedback:** a stumble sound plays only when a life is actually lost (no double sound while briefly invincible).

## Round 2 — what got better
- **No more ambush at the stage door:** hazards used to spawn on top of Giblet the moment a stage changed; the road ahead is now always clear for a breath after each stage banner.
- **Room to jump:** hazards are spaced wider and Giblet jumps higher, so a landing never drops him straight onto the next fence.
- **Livelier run:** dust puffs at Giblet's feet, and the distant barn is a proper little barn on the horizon instead of a flat red wall.
- **Best score:** your best run is saved on this browser and shown on the title screen; beating it earns a NEW BEST SCORE! banner.
- **Cleaner feedback:** a stumble sound plays only when a life is actually lost (no double sound while briefly invincible).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network requests, keyboard and mouse.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bvwh0bz2&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
