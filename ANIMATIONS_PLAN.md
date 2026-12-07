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

## Hourglass (WebGL shader) – done
- [x] Rebuilt as `animations/hourglass.js` (replaces `hourglass-v2.js`; animation key is now `hourglass`)
- [x] Sand levels computed from the real glass volume (∫ r² dy), so draining and filling look right for the shape
- [x] Funnel dip in the top sand, cone mound under the stream
- [x] Stream falls in when counting starts, breaks up in the last 5%, and its tail falls out at 100%
- [x] Grains bounce where the stream lands
- [x] Glass with rim lines, edge brightening and highlights; turned wooden posts, collars and bevelled plates with grain
- [x] Light/dark mode
- [x] Committed (tweaks can follow later)

## Grass (Canvas 2D) – done
- [x] Three depth layers of tapered, curved blades; back layers fade into the background
- [x] Blades sprout at different moments, grow with easing, and turn from yellow-green to deep green
- [x] Wind: gentle sway plus gusts that roll across the field
- [x] Soil rendered once to an offscreen canvas (no more flicker)
- [x] Warm light builds over the session; dark mode is moonlit with fireflies that appear as it grows
- [x] New random field each session; layout survives window resizes
- [x] Shared: canvas now renders at device resolution (sharp on retina); `readContainerBackground()` moved to BaseAnimation
- [x] Committed (tweaks can follow later)

## Release
- [x] Merge to `master` (fast-forward)
- [x] GitHub Pages serves `master` root: https://mpitsiali.github.io/buildyourpatience/
