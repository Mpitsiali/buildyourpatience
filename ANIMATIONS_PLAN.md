# Animations v2 – Plan & Progress

Goal: the best possible animations for a lean, static site on GitHub Pages.
App behaviour stays as on `master`: the counter's progress (0–1) drives every animation.

**Approach:** Canvas 2D plus WebGL fragment shaders, using a small helper (`animations/gl.js`).
No build step, no frameworks, no dependencies.

Branch: `feat/animations-v2`

## Setup
- [x] Remove mobile app (branch, PR #1, `mobile/`)
- [x] New branch `feat/animations-v2` off `master`
- [x] Delete unused `animations/hourglass.js` and `animations/hourglass-css.js`
- [x] `animations/gl.js` – minimal WebGL shader layer

## Candle (WebGL shader) – done
- [x] Noise-driven flame: flicker, sway, blue base, bright core, glow that lights the scene
- [x] Wax glows from inside near the flame; melted pool on top; rim gets uneven as it melts
- [x] Random drips per session that run down the side and get consumed as the candle melts
- [x] Wax puddle spreads on the brass dish
- [x] At 100% the flame goes out, leaving a glowing ember and a smoke wisp; relights on reset
- [x] Light/dark mode: follows the container background; in dark mode the flame lights the scene
- [x] Committed (tweaks can follow later)

## Hourglass (WebGL shader) – in progress
- [ ] Sand follows the glass shape (cone pile on top, mound below)
- [ ] Stream thins and stops as sand runs out
- [ ] Glass with refraction and highlights, wooden frame

## Grass – not started
- [ ] Tapered blades, depth layers, settled (non-flickering) soil
- [ ] Light that shifts over the session

## Release
- [ ] Merge to `master`
- [ ] Enable GitHub Pages (serve from `master`, root)
