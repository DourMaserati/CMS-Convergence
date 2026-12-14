# CMS-Convergence
CMS Toons: Convergence — The World of Chaos. A 2D fighter in the style of KOF, Fatal Fury and Street Fighter, running in the browser on one HTML canvas (no engine, no build step).

Live in the CMS Games console: https://creativemindzsociety.com/games/ (and on its own at `/games/convergence/`).

## Controls
| Console | Keyboard | Does |
|---|---|---|
| D-pad | Arrows | Move, jump (tap ↑ for a short hop), crouch. Hold ← to guard, ↙ to guard lows |
| X / Y | Z / X | Light / heavy punch |
| A / B | A / S | Light / heavy kick |
| R | C | Special: R = Chaos Orb, → + R = Rising Chaos, ↓ + R = Chaos Rush |
| L | Shift | Guard |
| L + R | Shift + C | CHAOS BURST super (costs 1 of 3 gauge stocks) |

Classic inputs work too: ↓↘→ + punch (Chaos Orb), →↓↘ + punch (Rising Chaos), ↓↙← + kick (Chaos Rush), ↓↘→↓↘→ + any (super). Y + B blowback, → or ← + Y/B up close throws (same input escapes), X + A rolls, → → runs, ← ← backsteps.

Combos: lights chain into lights (up to 3) and into heavies; normals cancel into specials; specials cancel into the super. Example: X, X, Y, then ↓↘→ + X.

## Engine notes (game.js)
- Runs at a fixed 60 frames per second. All timing is in frames.
- `M` is the move table: `st` startup, `act` active, `rec` recovery, `hs` hitstun, `bs` blockstun, `h` mid / low / air (overhead), `tier` 1 light, 2 heavy, 3 special, 4 super.
- `ROSTER` gives each fighter health, walk/run speed, jump, damage and fireball speed (Balanced, Power, Zoner, Rushdown, Speed).
- `levels` is the CPU for Easy / Normal / Hard: reaction time in frames, how often it guards and reads lows, anti-airs, combo length, specials, throws and punishes.
- Art: `art.js` draws every fighter in the CMS Toons style (bold ink outline, flat color, cel shade, gold rim light) as a jointed character animated every frame, so each move has its own motion: idle, walk, run, crouch, jumps, all 12 normals, the 3 specials, super, throw, roll, blowback, guard, hit, knockdown, down and win.
  - `CH` holds each fighter's look (build, skin, hair, outfit, shoes, extras), based on the original sprites.
  - `P` holds the poses (joint angles in degrees); `MV` says which poses each move uses. Changing a pose changes it for all nine fighters.
  - Milton throws his briefcase and Granny throws her purse as their Chaos Orb.
- The original pixel sprites are still in `assets/` (`<fighter>-<frame>.png`) for reference.
- `console.js` turns on console mode (`index.html?console=1`) for the CMS Games console.
