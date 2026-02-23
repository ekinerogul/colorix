# Colorix

A gradient-sorting puzzle game. Each chapter is a different color and polygon shape — sort the tiles so the color flows smoothly from lightest to darkest.

[Latest CI Run](https://github.com/ekinerogul/colorix/actions/runs/22313595214)

## Run

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## How to Play

- **Click** a tile to select it, click another to **swap** them.
- Arrange all tiles so the color gradient flows smoothly across the grid.
- Two tiles are always **locked** (marked with ×): the lightest (white anchor) and the darkest (fully saturated anchor). Use them as reference points.
- Complete all 3 stages of a chapter to unlock the next color.

## Dev Shortcuts

Only active in development mode (`npm run dev`):

| Key | Action |
|---|---|
| `N` | Solve current stage instantly and advance |
| `R` | Restart current stage |
| `T` | Toggle target view (shows solved state while held) |

## Chapters

12 chapters, each with a unique hue and polygon shape:

| Chapter | Hue | Shape |
|---|---|---|
| Red | 0° | Triangle |
| Red-Orange | 20° | Square |
| Orange | 35° | Pentagon |
| Yellow-Orange | 50° | Hexagon |
| Yellow | 60° | Heptagon |
| Yellow-Green | 85° | Octagon |
| Green | 130° | Nonagon |
| Blue-Green | 170° | Decagon |
| Blue | 215° | Hendecagon |
| Blue-Violet | 265° | Dodecagon |
| Violet | 285° | Dodecagon |
| Red-Violet | 335° | Dodecagon |

Each chapter has 3 stages: 3×3 → 6×6 → 9×9 tiles. The color from the solved stage carries into the next as the starting anchor.

## Architecture

### Core (`src/core/`)

Platform-agnostic — no DOM, canvas, or browser APIs. Pure functions and data only, portable to any JS runtime.

| Module | Responsibility |
|---|---|
| `api.js` | Unified re-export surface |
| `chapters.js` | Chapter metadata (hue, polygon sides, display names) |
| `state.js` | Chapter definitions, progress computation (`isSolved`, `computeCarryColor`) |
| `color.js` | HSV math, perceptual luma normalization, hex/rgb conversion |
| `rng.js` | Deterministic xorshift32 PRNG, seeded Fisher-Yates shuffle, `stageSeed` |
| `layout.js` | Polygon layout generation (triangular, square, n-gon) |
| `target.js` | Target grid generation with normalized color positions |
| `expand.js` | Stage creation: lock lightest + darkest tiles, scramble the rest |

**`createStage` API:**
```js
createStage({ chapterId, stageIndex, rows, sMax, baseColorA, baseSeed })
// Returns: { targetGrid, currentGrid, layout, meta }
// meta: { seedUsed }
```

**Deterministic seeding:**
```
seed = hash32("${baseSeed}:${chapterId}:${stageIndex}:${rows}")
```
Same `baseSeed` always produces the same stage layout.

**Color model:**

Each tile's color is computed from its normalized grid position `(normR, normC)`:

```
t = pow(normR, 1.35)                        // contrast curve
t = t * 0.65 + round(t*10)/10 * 0.35       // soft quantization (banding)
h = hue + (normC - 0.5) * 6                // ±3° hue drift across columns
vMax = min(100, (0.299 / hueLumaCoeff(hue)) * 78)  // perceptual luma compensation
sat   = lerp(10, sMax, t)
value = lerp(100, vMax, t)
color = hsvToRgb(h, sat, value) + gamma correction + carry tint
```

`hueLumaCoeff(hue)` normalises all hues to the same perceived brightness as red, so every chapter produces the same perceptual contrast without per-chapter tuning.

### UI (`src/ui/`)

Canvas rendering and click input. The only layer that touches DOM/canvas.

| Module | Responsibility |
|---|---|
| `render.js` | Tile drawing, transitions, HUD, interlude/purify screens |
| `input.js` | Click hit-test, swap logic, locked tile feedback |
| `palette.js` | Chapter selection wheel |

### Game (`src/game/`)

Stage orchestration and phase state machine.

**Transition timing:** HOLD 350ms → FORM 2400ms → SETTLE 450ms = ~3.2s total

**Phase flow:**
```
BIRTH (play) → solve stage → TRANSITION → next stage
                           ↓ (final stage)
                        INTERLUDE → PURIFY → chapter complete
```

### Services (`src/services/`)

Persistence via localStorage — designed for easy swap to real API calls.

| Service | Responsibility |
|---|---|
| `seedService.js` | Generate and store `baseSeed` |
| `profileService.js` | User profile (unlocked chapters, best scores, carry colors) |
| `scoreService.js` | Run recording (moves, duration, grid hash) |

**Swapping to a real backend:** replace `localStorage` calls in each service with `fetch()`, make the functions `async`. Core and UI need zero changes.

## File Structure

```
src/
  core/
    api.js          – unified re-export surface
    chapters.js     – chapter metadata
    state.js        – chapter definitions, progress helpers
    color.js        – HSV math, perceptual luma normalization
    rng.js          – deterministic xorshift32, seeded shuffle
    layout.js       – polygon layout generation
    target.js       – target grid generation
    expand.js       – stage creation (dual-lock + scramble)
  ui/
    render.js       – canvas rendering, HUD, phase screens
    input.js        – click handling, swap logic
    palette.js      – chapter selection wheel
  game/
    loop.js         – stage progression, transitions, phase flow
  services/
    seedService.js      – base seed management
    profileService.js   – user profile persistence
    scoreService.js     – run recording
  main.js           – entry point
index.html
style.css
```
