/**
 * Candle Animation (WebGL shader)
 * A wax candle on a brass dish that melts as progress goes from 0 to 1.
 * - Flame with organic noise-driven flicker and sway, soft glow lighting the scene
 * - Translucent wax lit from within near the flame, melted pool on top
 * - Drips are born at random moments, run down the side and get consumed as the candle melts
 * - Wax puddle spreads on the dish; at 100% the flame goes out with a wisp of smoke
 * Each session gets a new random drip pattern.
 */
const CANDLE_SHADER = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uProgress;
uniform float uLit;     // 0..1 flame strength
uniform float uSmoke;   // seconds since the flame went out, -1 while lit
uniform float uDark;    // 1 in dark mode
uniform vec3 uBg;
uniform vec4 uDrips[9]; // x (fraction of radius), birth progress, max length, radius

const float BASE = 38.0;   // y of candle bottom (scene is 300 units tall)
const float R = 26.0;      // candle radius
const float HMAX = 190.0;
const float HMIN = 12.0;
const vec3 WARM = vec3(1.0, 0.62, 0.28);

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float noise(float x) {
    float i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), f);
}
float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n = i.x + i.y * 57.0;
    return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y);
}
float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
float sdEllipse(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}
// Coverage of a shape from its signed distance, w = antialias width
float cover(float d, float w) { return clamp(0.5 - d / (2.0 * w), 0.0, 1.0); }

void main() {
    float scale = uRes.y / 300.0;
    vec2 p = vec2(gl_FragCoord.x - 0.5 * uRes.x, gl_FragCoord.y) / scale;
    float px = 1.0 / scale;
    float t = uTime;
    float prog = uProgress;
    float top = BASE + mix(HMAX, HMIN, prog);

    // Flame motion: layered noise, never a visible loop
    float fl = noise(t * 2.3) * 0.6 + noise(t * 7.1) * 0.4;
    float sway = (noise(t * 0.6 + 10.0) - 0.5) * 0.5 + (noise(t * 2.7 + 3.0) - 0.5) * 0.2;
    float flameH = (36.0 + 9.0 * fl) * uLit;
    vec2 flameBase = vec2(0.8, top + 5.0);
    vec2 glowC = flameBase + vec2(sway * 4.0, flameH * 0.4);
    float glowI = uLit * (0.85 + 0.3 * fl);

    // ---- Background with room light ----
    vec3 col = uBg;
    float dG = length((p - glowC) * vec2(1.0, 0.8));
    col *= mix(1.0, 0.62 + 0.38 * exp(-dG / 150.0), uDark);
    // Objects in dark mode are lit mostly by the flame
    float amb = mix(1.0, 0.30 + 0.70 * glowI * exp(-dG / 120.0), uDark);
    col += WARM * glowI * mix(0.04, 0.22, uDark) * exp(-dG / 70.0);
    col = mix(col, col * vec3(1.05, 0.99, 0.9), glowI * exp(-dG / 110.0) * (1.0 - uDark));

    // Soft shadow under the dish
    float dSh = sdEllipse(p - vec2(0.0, 25.0), vec2(80.0, 9.0));
    col *= 1.0 - 0.22 * (1.0 - smoothstep(-6.0, 10.0, dSh));

    // ---- Brass dish ----
    vec2 PR = vec2(64.0, 10.0);
    float dTop = sdEllipse(p - vec2(0.0, 36.0), PR);
    float dBot = sdEllipse(p - vec2(0.0, 28.0), PR);
    float dBand = max(abs(p.x) - PR.x, max(p.y - 36.0, 28.0 - p.y));
    float dPlate = min(min(dTop, dBot), dBand);
    if (dPlate < px) {
        float nx = clamp(p.x / PR.x, -1.0, 1.0);
        vec3 dk = vec3(0.36, 0.25, 0.10), md = vec3(0.70, 0.52, 0.24), lt = vec3(0.98, 0.86, 0.56);
        vec3 side = mix(dk, md, smoothstep(-1.0, -0.3, nx) * (1.0 - smoothstep(0.4, 1.0, nx)));
        side = mix(side, lt, pow(max(0.0, 1.0 - abs(nx + 0.45) / 0.2), 2.0) * 0.8);
        side += WARM * glowI * 0.3 * exp(-abs(nx) * 4.0);
        vec3 plateCol = side;
        vec2 q = (p - vec2(0.0, 36.0)) / PR;
        float r = length(q);
        vec3 topc = mix(md * 0.92, dk * 1.15, smoothstep(0.2, 0.95, r));
        topc = mix(topc, lt, (1.0 - smoothstep(0.0, 0.07, abs(r - 0.9))) * 0.65);
        topc += WARM * glowI * 0.35 * exp(-length(q - vec2(0.0, 0.45)) * 3.0);
        plateCol = mix(plateCol, topc, cover(dTop, px)) * mix(1.0, amb + 0.25, uDark);
        col = mix(col, plateCol, cover(dPlate, px));
    }

    // ---- Wax puddle on the dish ----
    if (prog > 0.0) {
        float g = pow(prog, 0.7);
        vec2 pudR = vec2(R + 3.0 + 26.0 * g, 4.5 + 3.5 * g);
        vec2 qd = (p - vec2(0.0, 37.5)) / pudR;
        float irr = (noise2(normalize(qd + 1e-4) * 1.7 + 3.0) - 0.5) * 0.28;
        float dPud = (length(qd) - 1.0 - irr) * pudR.y;
        if (dPud < px) {
            vec3 pc = vec3(0.93, 0.89, 0.81) * (0.86 + 0.14 * clamp(qd.y * 0.5 + 0.5, 0.0, 1.0));
            pc += 0.12 * exp(-length((qd - vec2(-0.35, 0.25)) * vec2(2.5, 5.0)));
            pc = pc * amb + WARM * glowI * 0.18;
            col = mix(col, pc, cover(dPud, px) * smoothstep(0.0, 0.03, prog));
        }
    }

    // ---- Candle body (cylinder seen slightly from above) ----
    float rimN = (noise(p.x * 0.18 + 7.0) - 0.5) * 4.0 * smoothstep(0.0, 0.15, prog);
    float bottomEdge = BASE - 5.0 * sqrt(max(0.0, 1.0 - (p.x / R) * (p.x / R)));
    float dCyl = max(abs(p.x) - R, max(p.y - top, bottomEdge - p.y));
    vec2 cq = p - vec2(0.0, top + rimN * 0.5);
    float dCap = sdEllipse(cq, vec2(R, 5.0));
    float dBody = min(dCyl, dCap);

    // Drips: born at a progress value, grow down the side, consumed as the top passes them
    float dDrip = 1e5;
    float dripNx = 0.0;
    for (int i = 0; i < 9; i++) {
        vec4 d = uDrips[i];
        if (prog < d.y) continue;
        float hb = BASE + mix(HMAX, HMIN, d.y);
        float len = min(d.z * smoothstep(d.y, d.y + 0.12, prog), hb - BASE - 4.0);
        float x = d.x * R;
        vec2 a = vec2(x, hb + 2.0);
        vec2 b = vec2(x, hb - len);
        float taper = 0.75 + 0.25 * clamp((hb - p.y) / max(len, 1.0), 0.0, 1.0);
        float s = sdSeg(p, a, b) - d.w * taper;
        float blob = length(p - b - vec2(0.0, d.w * 0.3)) - d.w * 1.4;
        float dd = smin(s, blob, 2.0);
        dd = max(dd, p.y - top + 1.0);
        if (dd < dDrip) {
            dDrip = dd;
            dripNx = clamp((p.x - x) / (d.w * 1.4), -1.0, 1.0);
        }
    }
    float dWax = smin(dBody, dDrip, 2.5);

    if (dWax < px) {
        float nx = clamp(p.x / (R + 2.0), -1.0, 1.0);
        float nz = sqrt(max(0.0, 1.0 - nx * nx));
        vec3 c = vec3(0.95, 0.91, 0.83) * (0.72 + 0.28 * nz);
        c *= 1.0 - 0.22 * smoothstep(0.2, 1.0, nx);
        c += 0.10 * exp(-pow((nx + 0.55) / 0.13, 2.0));

        float inDrip = cover(dDrip, 1.0);
        c *= 1.0 - 0.10 * (1.0 - smoothstep(0.0, 2.5, dDrip)) * (1.0 - inDrip) * step(0.0, dripNx);
        vec3 dc = c * (1.04 - 0.22 * dripNx) + 0.10 * exp(-pow((dripNx + 0.45) / 0.22, 2.0));
        dc *= vec3(1.0, 0.98, 0.94);
        c = mix(c, dc, inDrip);
        c *= amb;

        // Wax glows from inside near the flame
        float depth = max(top - p.y, 0.0);
        c += WARM * uLit * (0.30 + 0.1 * fl) * exp(-depth / 16.0);
        c += WARM * glowI * 0.06 * nz;
        c *= 0.82 + 0.18 * smoothstep(BASE - 2.0, BASE + 14.0, p.y);

        // Top surface: solid lip around a liquid pool
        if (dCap < px) {
            float r = length(cq / vec2(R, 5.0));
            float pool = mix(0.45, 0.86, smoothstep(0.0, 0.1, prog));
            vec3 lip = vec3(0.97, 0.93, 0.86) + WARM * 0.25 * uLit;
            vec3 liquid = vec3(0.90, 0.79, 0.60) * (0.86 + 0.03 * cq.y) + WARM * 0.38 * uLit;
            liquid += 0.25 * exp(-length((cq - vec2(-R * 0.25, 1.5)) / vec2(6.0, 1.2)));
            float inPool = 1.0 - smoothstep(pool - 0.05, pool + 0.05, r);
            vec3 tc = mix(lip, liquid, inPool * mix(0.55, 1.0, uLit));
            tc *= 1.0 - 0.12 * (1.0 - smoothstep(pool + 0.02, pool + 0.15, r)) * (1.0 - inPool);
            c = mix(c, tc, cover(dCap, px) * (1.0 - inDrip));
        }
        col = mix(col, c, cover(dWax, px));
    }

    // ---- Wick ----
    float wy0 = top - 1.0;
    float wt = clamp((p.y - wy0) / 10.0, 0.0, 1.0);
    float wx = 0.4 + 2.2 * wt * wt;
    float dWick = max(abs(p.x - wx) - 0.9 * (1.0 - 0.3 * wt), max(wy0 - p.y, p.y - (wy0 + 10.0)));
    float ember = uSmoke >= 0.0 ? exp(-uSmoke * 1.5) : uLit * 0.6;
    vec3 wc = mix(vec3(0.12, 0.10, 0.09), vec3(0.05), wt);
    wc += vec3(1.0, 0.35, 0.08) * ember * smoothstep(0.7, 1.0, wt);
    col = mix(col, wc, cover(dWick, px * 0.8));
    vec2 tip = vec2(2.6, wy0 + 10.0);
    col += vec3(1.0, 0.4, 0.1) * ember * 0.5 * exp(-length(p - tip) / 2.0);

    // ---- Flame ----
    if (uLit > 0.001) {
        vec2 q = p - flameBase;
        float y = q.y / max(flameH, 0.001);
        float xs = q.x - sway * 6.0 * y * y - (noise2(vec2(y * 3.0 - t * 3.5, t * 0.5)) - 0.5) * 3.0 * y;
        float w = flameH * 0.34 * pow(clamp(y + 0.06, 0.0, 2.0), 0.55) * pow(clamp(1.0 - y, 0.0, 1.0), 0.75);
        float f = 1.0 - abs(xs) / max(w, 0.001);
        float body = smoothstep(0.0, 0.45, f) * smoothstep(-0.06, 0.04, y) * (1.0 - step(0.98, y));
        float core = smoothstep(0.35, 0.9, f) * (1.0 - smoothstep(0.15, 0.7, y)) * smoothstep(-0.02, 0.1, y);
        float blue = (1.0 - smoothstep(0.0, 0.22, y)) * smoothstep(-0.06, 0.03, y) * smoothstep(0.0, 0.5, f);
        vec3 fc = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.78, 0.35), smoothstep(0.0, 0.6, f));
        fc = mix(fc, vec3(1.0, 0.97, 0.88), core);
        fc = mix(fc, vec3(0.35, 0.45, 1.0), blue * (1.0 - core) * 0.55);
        float fa = body * mix(0.75, 1.0, core) * mix(0.55, 1.0, smoothstep(0.0, 0.25, y)) * uLit;
        col = mix(col, fc, clamp(fa, 0.0, 1.0));
        col += WARM * glowI * 0.35 * exp(-length((p - glowC) * vec2(1.0, 0.55)) / 9.0);
    }

    // ---- Smoke after the flame goes out ----
    if (uSmoke >= 0.0) {
        float rise = p.y - tip.y;
        if (rise > 0.0) {
            float tt = uSmoke;
            float xo = sin(rise * 0.07 - tt * 1.6) * rise * 0.10
                     + (noise2(vec2(rise * 0.05, tt * 0.8)) - 0.5) * rise * 0.25;
            float wd = 1.2 + rise * 0.05;
            float dens = exp(-pow((p.x - tip.x - xo) / wd, 2.0));
            dens *= 1.0 - smoothstep(tt * 55.0 - 25.0, tt * 55.0 + 5.0, rise);
            dens *= exp(-rise / 80.0) * exp(-tt * 0.55);
            dens *= 0.5 + 0.5 * noise2(vec2(p.x * 0.15, rise * 0.08 - tt * 2.0));
            col = mix(col, mix(vec3(0.45), vec3(0.72), uDark), clamp(dens * 0.6, 0.0, 1.0));
        }
    }

    // Tiny dither to avoid banding in the glow
    col += (hash(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
}
`;

class CandleAnimation extends BaseAnimation {
    constructor(canvas) {
        super(canvas);
        this.layer = null;
        this.lit = 1;
        this.extinguishedAt = null;
        this.lastProgress = 0;
        this.lastFrame = 0;
        this.frame = 0;
        this.bg = [0.91, 0.91, 0.86];
        this.drips = new Float32Array(36);
        this.seedDrips();
    }

    init() {
        super.init();
        const container = document.querySelector('.animation-container');
        try {
            this.layer = new ShaderLayer(container, CANDLE_SHADER);
        } catch (error) {
            console.error('Candle animation needs WebGL:', error);
        }
    }

    /** New random drip pattern: some on the front face, some spilling over the edges */
    seedDrips() {
        for (let i = 0; i < 9; i++) {
            const onEdge = Math.random() < 0.45;
            const side = Math.random() < 0.5 ? -1 : 1;
            this.drips[i * 4] = onEdge ? side * this.random(0.9, 1.0) : this.random(-0.65, 0.65);
            this.drips[i * 4 + 1] = 0.04 + i * 0.1 + this.random(0, 0.06);
            this.drips[i * 4 + 2] = this.random(15, 60);
            this.drips[i * 4 + 3] = onEdge ? this.random(2.4, 3.2) : this.random(1.8, 2.6);
        }
    }

    update(progress) {
        super.update(progress);
        if (!this.initialized) this.init();

        // Progress went backwards: a new session started, so make new drips
        if (this.progress < this.lastProgress) this.seedDrips();
        this.lastProgress = this.progress;

        if (this.progress >= 1 && this.extinguishedAt === null) {
            this.extinguishedAt = performance.now();
        } else if (this.progress < 1 && this.extinguishedAt !== null) {
            this.extinguishedAt = null; // relight
        }
    }

    readBackground() {
        const container = document.querySelector('.animation-container');
        const match = container && getComputedStyle(container).backgroundColor.match(/\d+(\.\d+)?/g);
        if (match) this.bg = match.slice(0, 3).map(v => parseFloat(v) / 255);
    }

    render() {
        if (!this.initialized) this.init();
        this.clearCanvas();
        if (!this.layer) return;

        const now = performance.now();
        const dt = Math.min(0.1, (now - (this.lastFrame || now)) / 1000);
        this.lastFrame = now;

        // Flame goes out quickly, relights gently
        const target = this.extinguishedAt === null ? 1 : 0;
        const speed = target > this.lit ? 2.5 : 8;
        this.lit += (target - this.lit) * Math.min(1, dt * speed);

        // Theme can change at any time; follow the container's background
        if (this.frame++ % 10 === 0) this.readBackground();

        const { width, height } = this.layer.resize();
        this.layer.set2f('uRes', width, height);
        this.layer.set1f('uTime', now / 1000);
        this.layer.set1f('uProgress', this.progress);
        this.layer.set1f('uLit', this.lit);
        this.layer.set1f('uSmoke', this.extinguishedAt === null ? -1 : (now - this.extinguishedAt) / 1000);
        this.layer.set1f('uDark', document.body.classList.contains('dark-mode') ? 1 : 0);
        this.layer.set3f('uBg', this.bg[0], this.bg[1], this.bg[2]);
        this.layer.set4fv('uDrips', this.drips);
        this.layer.draw();
    }

    reset() {
        // Keep the WebGL layer; just go back to a fresh, lit candle
        this.progress = 0;
        this.extinguishedAt = null;
        this.clearCanvas();
    }

    cleanup() {
        if (this.layer) this.layer.destroy();
        this.layer = null;
        this.initialized = false;
        this.progress = 0;
        this.clearCanvas();
    }

    setDuration(seconds) { this.duration = seconds; }
    startAnimation() {}
    stopAnimation() {}
}
