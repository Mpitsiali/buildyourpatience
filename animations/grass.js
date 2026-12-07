/**
 * Grass Growing Animation (Canvas 2D)
 * A meadow that sprouts and grows as progress goes from 0 to 1.
 * - Three depth layers of tapered, curved blades (back layers paler, as if further away)
 * - Blades sprout at different moments and turn from fresh yellow-green to deep green
 * - Wind: gentle sway plus gusts that roll across the field
 * - Soil is drawn once (no flicker); light warms through the session
 * - Dark mode: moonlit field with fireflies that appear as the grass grows
 * Each session gets a new random field.
 */
class GrassAnimation extends BaseAnimation {
    constructor(canvas) {
        super(canvas);
        this.blades = [];
        this.fireflies = [];
        this.soil = null;
        this.soilKey = '';
        this.lastProgress = 0;
        this.frame = 0;
        this.bg = [0.91, 0.91, 0.86];
    }

    init() {
        super.init();
        this.seed();
    }

    /** New random field. Positions are fractions of the width so resizing keeps the layout. */
    seed() {
        this.blades = [];
        const layers = [
            { count: 110, h: [30, 62], w: [2.0, 3.4], rootDy: 3, haze: 0.45, birth: [0.0, 0.45] },
            { count: 120, h: [50, 95], w: [2.8, 4.6], rootDy: 3, haze: 0.18, birth: [0.0, 0.55] },
            { count: 90, h: [70, 132], w: [3.6, 6.4], rootDy: 1, haze: 0.0, birth: [0.05, 0.6] }
        ];
        layers.forEach((layer, index) => {
            for (let i = 0; i < layer.count; i++) {
                const birth = this.random(layer.birth[0], layer.birth[1]);
                this.blades.push({
                    layer: index,
                    x: Math.random(),
                    rootDy: layer.rootDy + this.random(-2, 2),
                    height: this.random(layer.h[0], layer.h[1]),
                    width: this.random(layer.w[0], layer.w[1]),
                    lean: this.random(-0.22, 0.22),
                    flex: this.random(0.7, 1.3),
                    phase: this.random(0, Math.PI * 2),
                    birth,
                    span: Math.min(1 - birth, this.random(0.3, 0.45)),
                    hue: this.random(-6, 6),
                    haze: layer.haze
                });
            }
        });

        this.fireflies = [];
        for (let i = 0; i < 14; i++) {
            this.fireflies.push({
                x: Math.random(), y: this.random(0.25, 0.75),
                appear: this.random(0.15, 0.95),
                speed: this.random(0.15, 0.35), phase: this.random(0, Math.PI * 2),
                blink: this.random(0.6, 1.4)
            });
        }
    }

    update(progress) {
        super.update(progress);
        if (!this.initialized) this.init();
        // Progress went backwards: a new session started, so grow a new field
        if (this.progress < this.lastProgress) this.seed();
        this.lastProgress = this.progress;
    }

    groundY(x, H) {
        return H - 34 + Math.sin(x * 0.013) * 3 + Math.sin(x * 0.031 + 1) * 2;
    }

    /** Soil is rendered once per size/theme into an offscreen canvas */
    buildSoil(W, H, dpr, dark) {
        const key = `${W}x${H}@${dpr}:${dark}`;
        if (this.soil && this.soilKey === key) return;
        this.soilKey = key;

        const c = document.createElement('canvas');
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
        const g = c.getContext('2d');
        g.scale(dpr, dpr);

        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= W; x += 4) g.lineTo(x, this.groundY(x, H));
        g.lineTo(W, H);
        g.closePath();
        const grad = g.createLinearGradient(0, H - 40, 0, H);
        grad.addColorStop(0, dark ? '#3a2e24' : '#7d6448');
        grad.addColorStop(1, dark ? '#211a14' : '#5a4532');
        g.fillStyle = grad;
        g.fill();

        // Specks and pebbles (seeded once, so they never flicker)
        g.save();
        g.clip();
        for (let i = 0; i < W * 0.6; i++) {
            const x = Math.random() * W;
            const y = this.groundY(x, H) + Math.random() * 36;
            const r = Math.random() < 0.08 ? this.random(1.5, 3) : this.random(0.4, 1.2);
            const light = Math.random() < 0.5;
            g.fillStyle = light
                ? (dark ? 'rgba(255,240,220,0.06)' : 'rgba(255,240,220,0.14)')
                : 'rgba(0,0,0,0.16)';
            g.beginPath();
            g.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
            g.fill();
        }
        g.restore();
        this.soil = c;
    }

    wind(x, t) {
        const sway = 0.10 * Math.sin(t * 1.1 + x * 0.015) + 0.05 * Math.sin(t * 2.3 + x * 0.04);
        const gust = 0.16 * Math.pow(Math.max(0, Math.sin(t * 0.35 - x * 0.004)), 3);
        return sway + gust;
    }

    bladeColor(blade, growth, dark) {
        // Fresh yellow-green when young, deep green when grown
        const young = [178, 214, 120], mature = [72, 138, 64];
        const k = Math.min(1, growth * 1.2);
        let r = this.lerp(young[0], mature[0], k);
        let g = this.lerp(young[1], mature[1], k);
        let b = this.lerp(young[2], mature[2], k);
        g += blade.hue;
        if (dark) {
            r *= 0.42; g *= 0.5; b = b * 0.55 + 18;
        }
        // Distant layers fade into the background
        const bg = this.bg.map(v => v * 255);
        r = this.lerp(r, bg[0], blade.haze);
        g = this.lerp(g, bg[1], blade.haze);
        b = this.lerp(b, bg[2], blade.haze);
        return [r, g, b];
    }

    drawBlade(ctx, blade, W, H, t, dark) {
        const local = (this.progress - blade.birth) / blade.span;
        if (local <= 0) return;
        const growth = Math.min(1, local);
        const eased = 1 - Math.pow(1 - growth, 2.2);
        const h = blade.height * (H / 300) * eased;
        if (h < 1.5) return;

        const x0 = blade.x * W;
        const y0 = this.groundY(x0, H) + blade.rootDy;
        const angle = blade.lean + this.wind(x0, t) * blade.flex * (0.4 + 0.6 * growth)
            + 0.03 * Math.sin(t * 1.7 + blade.phase);
        const tipX = x0 + Math.sin(angle) * h;
        const tipY = y0 - Math.cos(angle) * h;
        const cx = x0 + Math.sin(angle) * h * 0.25;
        const cy = y0 - h * 0.6;
        const w = blade.width * (0.45 + 0.55 * growth);

        // Tapered outline along a quadratic curve
        const steps = 7;
        const left = [], right = [];
        for (let i = 0; i <= steps; i++) {
            const s = i / steps;
            const u = 1 - s;
            const px = u * u * x0 + 2 * u * s * cx + s * s * tipX;
            const py = u * u * y0 + 2 * u * s * cy + s * s * tipY;
            const dx = 2 * u * (cx - x0) + 2 * s * (tipX - cx);
            const dy = 2 * u * (cy - y0) + 2 * s * (tipY - cy);
            const len = Math.hypot(dx, dy) || 1;
            const half = (w / 2) * Math.pow(1 - s, 0.9);
            left.push([px - (dy / len) * half, py + (dx / len) * half]);
            right.push([px + (dy / len) * half, py - (dx / len) * half]);
        }

        const [r, g, b] = this.bladeColor(blade, growth, dark);
        const grad = ctx.createLinearGradient(x0, y0, tipX, tipY);
        grad.addColorStop(0, `rgb(${r * 0.62 | 0},${g * 0.62 | 0},${b * 0.62 | 0})`);
        grad.addColorStop(0.6, `rgb(${r | 0},${g | 0},${b | 0})`);
        grad.addColorStop(1, `rgb(${Math.min(255, r * 1.12) | 0},${Math.min(255, g * 1.1) | 0},${Math.min(255, b * 1.05) | 0})`);

        ctx.beginPath();
        ctx.moveTo(left[0][0], left[0][1]);
        for (let i = 1; i <= steps; i++) ctx.lineTo(left[i][0], left[i][1]);
        for (let i = steps; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Midrib highlight on the nearest blades
        if (blade.layer === 2 && h > 25) {
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.quadraticCurveTo(cx, cy, tipX, tipY);
            ctx.strokeStyle = dark ? 'rgba(200,220,255,0.10)' : 'rgba(255,255,220,0.22)';
            ctx.lineWidth = Math.max(0.5, w * 0.18);
            ctx.stroke();
        }
    }

    drawLight(ctx, W, H, dark) {
        const p = this.progress;
        let g;
        if (dark) {
            g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, `rgba(150,170,230,${0.07 + 0.05 * p})`);
            g.addColorStop(1, 'rgba(150,170,230,0)');
        } else {
            g = ctx.createRadialGradient(W * 0.18, -H * 0.25, 0, W * 0.18, -H * 0.25, H * 1.5);
            g.addColorStop(0, `rgba(255,228,170,${0.10 + 0.22 * p})`);
            g.addColorStop(1, 'rgba(255,228,170,0)');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
    }

    drawFireflies(ctx, W, H, t) {
        for (const f of this.fireflies) {
            const vis = Math.min(1, (this.progress - f.appear) / 0.08);
            if (vis <= 0) continue;
            const x = (f.x * W + Math.sin(t * f.speed + f.phase) * 30 + Math.sin(t * f.speed * 2.3) * 10 + W) % W;
            const y = f.y * H + Math.sin(t * f.speed * 1.7 + f.phase) * 18;
            const blink = Math.pow(Math.max(0, Math.sin(t * f.blink + f.phase)), 2);
            const a = vis * (0.25 + 0.75 * blink);
            const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
            g.addColorStop(0, `rgba(235,255,150,${0.9 * a})`);
            g.addColorStop(0.25, `rgba(210,255,120,${0.35 * a})`);
            g.addColorStop(1, 'rgba(210,255,120,0)');
            ctx.fillStyle = g;
            ctx.fillRect(x - 9, y - 9, 18, 18);
        }
    }

    render() {
        if (!this.initialized) this.init();
        const ctx = this.ctx;
        const dpr = this.canvas.width / (this.canvas.clientWidth || this.canvas.width);
        const W = this.canvas.width / dpr;
        const H = this.canvas.height / dpr;
        const dark = document.body.classList.contains('dark-mode');
        const t = performance.now() / 1000;
        if (this.frame++ % 10 === 0) this.bg = this.readContainerBackground(this.bg);

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        this.drawLight(ctx, W, H, dark);

        // Back and middle layers sit behind the soil's front edge
        for (const blade of this.blades) {
            if (blade.layer < 2) this.drawBlade(ctx, blade, W, H, t, dark);
        }
        this.buildSoil(W, H, dpr, dark);
        ctx.drawImage(this.soil, 0, 0, W, H);
        for (const blade of this.blades) {
            if (blade.layer === 2) this.drawBlade(ctx, blade, W, H, t, dark);
        }

        if (dark) this.drawFireflies(ctx, W, H, t);
    }

    reset() {
        // Keep the field (resizes call reset); a new one is seeded when a new session starts
        this.progress = 0;
        this.soil = null;
    }

    cleanup() {
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.clearCanvas();
        this.blades = [];
        this.initialized = false;
        this.progress = 0;
    }

    setDuration(seconds) { this.duration = seconds; }
    startAnimation() {}
    stopAnimation() {}
}
