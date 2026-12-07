/**
 * Hourglass Animation (WebGL shader)
 * Glass bulbs in a turned wooden frame. Sand levels come from the real volume of the
 * glass shape, so the top drains and the bottom fills at a believable rate.
 * - Top sand forms a funnel as it drains; bottom sand builds a mound under the stream
 * - Thin grainy stream that falls in when counting starts, and whose tail falls out at the end
 * - Glass with rim lines, highlights and slight tint; wood with grain and bevels
 */
const HG = { YC: 150, HALF: 114, NECK: 3, BULB: 40, BOTTOM: 36, TOP: 264 };

/** Inner radius of the glass at height y (must match glassR in the shader) */
function hourglassRadius(y) {
    const a = Math.min(1, Math.abs(y - HG.YC) / HG.HALF);
    const e = (a - 0.54) / 0.48;
    const bulb = HG.BULB * Math.sqrt(Math.max(0, 1 - e * e));
    const n = Math.min(a, 0.12);
    const neck = HG.NECK + 60 * n * n;
    // smooth max
    const k = 4;
    const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (neck - bulb) / k));
    return (neck * h + bulb * (1 - h)) + k * h * (1 - h);
}

const HOURGLASS_SHADER = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uDark;
uniform vec3 uBg;
uniform float uTopLevel;  // y of the top sand surface (at the walls)
uniform float uBotLevel;  // y of the flat part of the bottom sand
uniform float uFunnel;    // depth of the dip in the top sand
uniform float uMound;     // height of the cone under the stream
uniform float uStart;     // seconds since sand started flowing (-1 = no stream)
uniform float uStop;      // seconds since sand stopped flowing (-1 = still flowing)
uniform float uEnd;       // 0..1, stream thinning near the end

const float YC = ${HG.YC.toFixed(1)};
const float HALF = ${HG.HALF.toFixed(1)};
const float NECK = ${HG.NECK.toFixed(1)};
const float BULB = ${HG.BULB.toFixed(1)};
const float GBOT = ${HG.BOTTOM.toFixed(1)};
const float GTOP = ${HG.TOP.toFixed(1)};

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n = i.x + i.y * 57.0;
    return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y);
}
float cover(float d, float w) { return clamp(0.5 - d / (2.0 * w), 0.0, 1.0); }
float sdBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float glassR(float y) {
    float a = min(1.0, abs(y - YC) / HALF);
    float e = (a - 0.54) / 0.48;
    float bulb = BULB * sqrt(max(0.0, 1.0 - e * e));
    float n = min(a, 0.12);
    float neck = NECK + 60.0 * n * n;
    float h = clamp(0.5 + 0.5 * (neck - bulb) / 4.0, 0.0, 1.0);
    return mix(bulb, neck, h) + 4.0 * h * (1.0 - h);
}

vec3 wood(vec2 p, float shade) {
    float warp = noise2(p * vec2(0.05, 0.3)) * 3.0;
    float g = noise2(vec2(p.x * 0.08 + warp, p.y * 1.2));
    float rings = 0.5 + 0.5 * sin(p.x * 0.35 + warp * 2.0);
    vec3 dk = vec3(0.33, 0.20, 0.11), lt = vec3(0.60, 0.40, 0.23);
    vec3 c = mix(dk, lt, 0.35 + 0.35 * g + 0.15 * rings);
    return c * shade;
}

vec3 sandColor(vec2 p, float nx) {
    vec3 c = vec3(0.86, 0.69, 0.45);
    c *= 0.80 + 0.20 * sqrt(max(0.0, 1.0 - nx * nx));
    c += (hash2(floor(p * 2.5)) - 0.5) * 0.09;      // grains
    c += (noise2(p * 0.25) - 0.5) * 0.06;            // gentle tone variation
    return c;
}

void main() {
    float scale = uRes.y / 300.0;
    vec2 p = vec2(gl_FragCoord.x - 0.5 * uRes.x, gl_FragCoord.y) / scale;
    float px = 1.0 / scale;
    float t = uTime;
    float objLight = mix(1.0, 0.8, uDark);

    // ---- Background ----
    vec3 col = uBg;
    float vign = length((p - vec2(0.0, 150.0)) * vec2(0.6, 1.0));
    col *= mix(1.0, 0.75 + 0.25 * exp(-vign / 160.0), uDark);
    // soft shadow under the base
    float sh = length((p - vec2(0.0, 18.0)) / vec2(86.0, 6.0));
    col *= 1.0 - 0.25 * (1.0 - smoothstep(0.4, 1.0, sh));

    // ---- Posts (behind the glass) ----
    for (int s = 0; s < 2; s++) {
        float sx = s == 0 ? -54.0 : 54.0;
        float bead = exp(-pow((p.y - 44.0) / 3.0, 2.0)) + exp(-pow((p.y - 256.0) / 3.0, 2.0))
                   + 0.7 * exp(-pow((p.y - 150.0) / 4.0, 2.0))
                   + 0.4 * exp(-pow((p.y - 100.0) / 2.5, 2.0)) + 0.4 * exp(-pow((p.y - 200.0) / 2.5, 2.0));
        float pr = 3.0 + 1.6 * bead;
        float d = max(abs(p.x - sx) - pr, max(GBOT - p.y, p.y - GTOP));
        if (d < px) {
            float nx = clamp((p.x - sx) / pr, -1.0, 1.0);
            float shade = 0.55 + 0.45 * sqrt(1.0 - nx * nx) - 0.15 * nx;
            col = mix(col, wood(vec2(p.y * 0.2, p.x * 3.0), shade) * objLight, cover(d, px));
        }
    }

    // ---- Glass contents ----
    float r = glassR(p.y);
    float inGlassY = step(GBOT, p.y) * step(p.y, GTOP);
    float dGlass = abs(p.x) - r;
    float nxg = clamp(p.x / max(r, 0.001), -1.0, 1.0);

    if (inGlassY > 0.0 && dGlass < 1.5) {
        float inside = cover(dGlass, px);
        // faint tint of the glass interior
        col = mix(col, col * vec3(0.97, 0.99, 1.0) + 0.03, inside);

        // Top sand: from the neck up to a surface with a funnel dip in the middle
        if (p.y > YC && uTopLevel > YC + 0.01) {
            float wTop = max(glassR(uTopLevel), 4.0);
            float dip = uFunnel * exp(-pow(p.x / (wTop * 0.45), 2.0));
            float surf = uTopLevel - dip + (noise2(vec2(p.x * 0.4, 1.0)) - 0.5) * 0.6;
            float dS = p.y - surf;
            if (dS < px) {
                vec3 sc = sandColor(p, nxg);
                sc *= 1.0 + 0.10 * (1.0 - smoothstep(0.0, 3.0, -dS));   // lit surface
                col = mix(col, sc * objLight, cover(dS, px) * inside);
            }
        }

        // Bottom sand: flat bed plus a cone under the stream
        float w = max(6.0, uMound * 2.4);
        float cone = uMound * pow(max(0.0, 1.0 - abs(p.x) / w), 1.25);
        float bsurf = uBotLevel + cone + (noise2(vec2(p.x * 0.4, 7.0)) - 0.5) * 0.6;
        if (p.y < YC && uMound + (uBotLevel - GBOT) > 0.01) {
            float dB = p.y - bsurf;
            if (dB < px) {
                vec3 sc = sandColor(p, nxg);
                sc *= 1.0 + 0.10 * (1.0 - smoothstep(0.0, 3.0, -dB));
                sc *= 1.0 - 0.07 * clamp(p.x / 6.0, -1.0, 1.0) * smoothstep(0.0, 4.0, -dB) * step(abs(p.x), w); // cone sides
                col = mix(col, sc * objLight, cover(dB, px) * inside);
            }
        }

        // Stream through the neck
        if (uStart >= 0.0) {
            float speed = 200.0;
            float b0 = uBotLevel + uMound;
            float head = max(b0, YC + 2.0 - uStart * speed);
            float tail = uStop < 0.0 ? YC + 3.0 : YC + 3.0 - uStop * speed;
            if (p.y > head && p.y < tail) {
                float wob = sin(p.y * 0.35 + t * 9.0) * 0.12;
                float sw = 0.6 + 0.35 * (1.0 - uEnd);
                float d = abs(p.x - wob) - sw;
                float grain = 0.7 + 0.3 * noise2(vec2(p.x * 3.0, p.y * 0.8 + t * 120.0));
                float gaps = mix(1.0, step(0.45, noise2(vec2(0.0, p.y * 0.5 + t * 90.0))), uEnd);
                vec3 sc = vec3(0.86, 0.69, 0.45) * grain * objLight;
                col = mix(col, sc, cover(d, px * 0.8) * gaps);
            }
            // grains bouncing off the mound where the stream lands
            if (uStop < 0.0 && uStart > 0.3) {
                vec2 q = p - vec2(0.0, b0);
                if (length(q) < 5.0 && q.y > -1.0) {
                    vec2 cell = floor(q * 1.6);
                    float spark = step(0.93, hash2(cell + floor(t * 24.0)));
                    col = mix(col, vec3(0.9, 0.74, 0.5) * objLight, spark * (1.0 - length(q) / 5.0));
                }
            }
        }

        // Glass: rim lines, edge brightening and highlights
        float edge = smoothstep(r - 5.0, r, abs(p.x)) * inside;
        col = mix(col, vec3(1.0), 0.12 * edge);
        float hl = exp(-pow((nxg + 0.55) / 0.10, 2.0)) * smoothstep(GBOT + 12.0, GBOT + 30.0, p.y)
                 * (1.0 - smoothstep(GTOP - 30.0, GTOP - 12.0, p.y)) * step(10.0, r);
        col += vec3(0.30) * hl * inside * (0.6 + 0.4 * sin(p.y * 0.02));
        col += vec3(0.15) * exp(-pow((nxg - 0.72) / 0.05, 2.0)) * inside * step(10.0, r);
        float rim = abs(dGlass + 0.3) - 0.7;
        vec3 rimCol = mix(vec3(0.55, 0.6, 0.65), vec3(0.75, 0.8, 0.85), uDark);
        col = mix(col, rimCol, cover(rim, px) * 0.55);
        col = mix(col, vec3(1.0), cover(abs(dGlass + 1.6) - 0.3, px) * 0.25);
    }

    // ---- Collars where the glass meets the plates ----
    for (int s = 0; s < 2; s++) {
        float cy = s == 0 ? 39.0 : 261.0;
        float d = sdBox(p - vec2(0.0, cy), vec2(15.0, 3.5), 1.5);
        if (d < px) {
            float ny = (p.y - cy) / 3.5;
            vec3 c = wood(p * vec2(1.0, 4.0), 0.75 + 0.25 * (s == 0 ? ny : -ny));
            col = mix(col, c * objLight, cover(d, px));
        }
    }

    // ---- Top and bottom plates ----
    for (int s = 0; s < 2; s++) {
        float cy = s == 0 ? 28.0 : 272.0;
        float d = sdBox(p - vec2(0.0, cy), vec2(66.0, 8.0), 3.0);
        if (d < px) {
            float ny = (p.y - cy) / 8.0;
            float shade = 0.78 + 0.22 * ny;
            shade += 0.25 * (1.0 - smoothstep(0.0, 1.5, 8.0 - (p.y - cy)));   // top bevel highlight
            shade -= 0.20 * (1.0 - smoothstep(0.0, 1.5, (p.y - cy) + 8.0));   // bottom bevel shadow
            shade *= 1.0 - 0.15 * smoothstep(50.0, 66.0, abs(p.x));            // rounded ends
            col = mix(col, wood(p, shade) * objLight, cover(d, px));
        }
    }

    col += (hash2(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
}
`;

class HourglassAnimation extends BaseAnimation {
    constructor(canvas) {
        super(canvas);
        this.layer = null;
        this.frame = 0;
        this.bg = [0.91, 0.91, 0.86];
        this.flowStart = null;
        this.flowStop = null;
        this.buildVolumeTables();
    }

    /** Cumulative volume (∝ ∫ r² dy) of each bulb, used to turn sand volume into a level */
    buildVolumeTables() {
        const step = 0.25;
        this.top = [];
        let v = 0;
        for (let y = HG.YC; y <= HG.TOP; y += step) {
            this.top.push([y, v]);
            v += hourglassRadius(y) ** 2 * step;
        }
        this.bottom = [];
        v = 0;
        for (let y = HG.BOTTOM; y <= HG.YC; y += step) {
            this.bottom.push([y, v]);
            v += hourglassRadius(y) ** 2 * step;
        }
        this.sandVolume = this.top[this.top.length - 1][1] * 0.6;
    }

    levelFor(table, volume) {
        for (let i = 1; i < table.length; i++) {
            if (table[i][1] >= volume) {
                const [y0, v0] = table[i - 1];
                const [y1, v1] = table[i];
                return y0 + (y1 - y0) * ((volume - v0) / Math.max(v1 - v0, 1e-6));
            }
        }
        return table[table.length - 1][0];
    }

    init() {
        super.init();
        const container = document.querySelector('.animation-container');
        try {
            this.layer = new ShaderLayer(container, HOURGLASS_SHADER);
        } catch (error) {
            console.error('Hourglass animation needs WebGL:', error);
        }
    }

    update(progress) {
        super.update(progress);
        if (!this.initialized) this.init();

        const now = performance.now();
        const flowing = this.progress > 0 && this.progress < 1;
        if (flowing && (this.flowStart === null || this.flowStop !== null)) {
            this.flowStart = now;
            this.flowStop = null;
        } else if (!flowing && this.flowStart !== null && this.flowStop === null) {
            if (this.progress >= 1) {
                this.flowStop = now;     // let the tail of the stream fall
            } else {
                this.flowStart = null;   // reset: stream disappears
            }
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
        const p = this.progress;
        if (this.frame++ % 10 === 0) this.readBackground();

        const topLevel = p >= 1 ? HG.YC : this.levelFor(this.top, this.sandVolume * (1 - p));
        const botLevel = this.levelFor(this.bottom, this.sandVolume * p * 0.8);
        const funnel = Math.min(9 * Math.min(1, p / 0.04), Math.max(0, topLevel - HG.YC));
        const mound = p <= 0 ? 0 : 3 + 13 * Math.min(1, p / 0.12);

        const { width, height } = this.layer.resize();
        this.layer.set2f('uRes', width, height);
        this.layer.set1f('uTime', (now / 1000) % 1000);
        this.layer.set1f('uDark', document.body.classList.contains('dark-mode') ? 1 : 0);
        this.layer.set3f('uBg', this.bg[0], this.bg[1], this.bg[2]);
        this.layer.set1f('uTopLevel', topLevel);
        this.layer.set1f('uBotLevel', botLevel);
        this.layer.set1f('uFunnel', funnel);
        this.layer.set1f('uMound', mound);
        this.layer.set1f('uStart', this.flowStart === null ? -1 : (now - this.flowStart) / 1000);
        this.layer.set1f('uStop', this.flowStop === null ? -1 : (now - this.flowStop) / 1000);
        this.layer.set1f('uEnd', Math.max(0, Math.min(1, (p - 0.95) / 0.05)));
        this.layer.draw();
    }

    reset() {
        this.progress = 0;
        this.flowStart = null;
        this.flowStop = null;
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
