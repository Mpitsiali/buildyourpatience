/**
 * ShaderLayer - minimal WebGL helper (no dependencies)
 * Creates a canvas inside a container and draws one full-screen fragment shader.
 * Used by shader-based animations; they pass uniforms each frame and call draw().
 */
class ShaderLayer {
    constructor(container, fragmentSource) {
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'shader-layer';
        Object.assign(this.canvas.style, {
            position: 'absolute', top: '0', left: '0',
            width: '100%', height: '100%', display: 'block'
        });
        container.appendChild(this.canvas);

        const gl = this.canvas.getContext('webgl', { antialias: false, alpha: false });
        if (!gl) {
            this.canvas.remove();
            throw new Error('WebGL not supported');
        }
        this.gl = gl;

        const vertexSource = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
        this.program = gl.createProgram();
        gl.attachShader(this.program, this.compile(gl.VERTEX_SHADER, vertexSource));
        gl.attachShader(this.program, this.compile(gl.FRAGMENT_SHADER, fragmentSource));
        gl.linkProgram(this.program);
        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(this.program));
        }
        gl.useProgram(this.program);

        // One triangle that covers the whole viewport
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(this.program, 'a');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        this.locations = {};
    }

    compile(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(shader));
        }
        return shader;
    }

    loc(name) {
        if (!(name in this.locations)) {
            this.locations[name] = this.gl.getUniformLocation(this.program, name);
        }
        return this.locations[name];
    }

    set1f(name, x) { this.gl.uniform1f(this.loc(name), x); }
    set2f(name, x, y) { this.gl.uniform2f(this.loc(name), x, y); }
    set3f(name, x, y, z) { this.gl.uniform3f(this.loc(name), x, y, z); }
    set4fv(name, values) { this.gl.uniform4fv(this.loc(name), values); }

    /** Match the drawing buffer to the displayed size (capped at 2x for performance) */
    resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w;
            this.canvas.height = h;
            this.gl.viewport(0, 0, w, h);
        }
        return { width: w, height: h };
    }

    draw() {
        this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    }

    destroy() {
        const lose = this.gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
        this.canvas.remove();
    }
}
