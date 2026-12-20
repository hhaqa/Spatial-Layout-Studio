// Portable layout math. Positions use cm, +Y up, +Z toward viewer.
// For a +Z-facing object apply pitch around X, then yaw around Y, in degrees.
// All layouts preserve input order. The height offset is applied after fitting.
const PI = Math.PI, TAU = 2 * PI, RAD = PI / 180;
function finite(value, fallback) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

// Distance along the polyline rather than pointer speed controls sampling.
// A loop closes across the final gap, without stacking its two endpoints.
function sampleStroke(points, n, radius) {
    const line = [];
    let length = 0;
    if (Array.isArray(points)) {
        for (const p of points) {
            if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
            const x = clamp(p.x, 0, 1), y = clamp(p.y, 0, 1);
            if (line.length) {
                const a = line[line.length - 1];
                const step = Math.hypot(x - a.x, y - a.y);
                if (step < 0.000001) continue;
                length += step;
            }
            line.push({x, y, length});
        }
    }
    if (length < 0.001) {
        return sampleStroke([{x:0,y:.65},{x:.25,y:.3},{x:.75,y:.7},{x:1,y:.35}], n, radius);
    }
    const first = line[0], last = line[line.length - 1];
    const gap = Math.hypot(first.x - last.x, first.y - last.y);
    const loop = gap < Math.min(.025, length * .05);
    if (loop && gap > 0) {
        length += gap;
        line.push({x:first.x, y:first.y, length});
    }
    const out = [];
    let j = 1;
    for (let i = 0; i < n; i++) {
        const at = length * i / (loop ? n : n - 1);
        while (j < line.length - 1 && line[j].length < at) j++;
        const a = line[j - 1], b = line[j], t = (at - a.length) / (b.length - a.length);
        out.push({x: (a.x + t*(b.x-a.x) - .5)*2*radius,
                  y: (.5 - a.y - t*(b.y-a.y))*2*radius, z: 0});
    }
    return out;
}

// In freeform mode, lift intersecting samples along Z rather than distorting
// the drawn silhouette. Other curved forms grow uniformly about their origin.
function fitDepth(points, diameters, gap, freeform) {
    let scale = 1;
    for (let i = 1; i < points.length; i++) {
        const a = points[i];
        const blocked = [];
        for (let j = 0; j < i; j++) {
            const b = points[j];
            const separation = gap + (diameters[i] + diameters[j]) / 2;
            const dx = a.x-b.x, dy = a.y-b.y, dz = a.z-b.z;
            const distance2 = dx*dx + dy*dy + dz*dz;
            if ((freeform ? dx*dx+dy*dy : distance2) >= separation*separation) continue;
            if (freeform || distance2 < 1e-12) {
                const h = Math.sqrt(Math.max(0, separation*separation - dx*dx - dy*dy));
                blocked.push([b.z-h,b.z+h]);
            } else {
                scale = Math.max(scale, separation / Math.sqrt(distance2));
            }
        }
        // Find the nearest free depth even when several layers intersect.
        if (blocked.length) {
            blocked.sort((a,b)=>a[0]-b[0]);
            for (const region of blocked) {
                if (region[0] > a.z) break;
                a.z = Math.max(a.z, region[1]);
            }
        }
    }
    if (scale > 1) {
        for (const p of points) { p.x *= scale; p.y *= scale; p.z *= scale; }
    }
}

/**
 * radius is the requested ring radius or half width of the path canvas.
 * angle is the curve span in degrees. columns = 0 picks an automatic width.
 * sizes are centered, scaled local bounds {w,h,d}. Smart spacing accounts for
 * these bounds, not off-center pivots, animated meshes or arbitrary geometry.
 * face=false gives neutral rotation so callers can retain existing rotations.
 * phase is an optional carousel offset in degrees. Path uses normalized {x,y}
 * from the top left. A missing or zero-length stroke displays a sample curve.
 */
export function layout(kind, count, options = {}) {
    const n = Math.max(0, Math.floor(finite(count, 0)));
    if (!n) return [];
    const height = finite(options.height, 0);
    const radius = Math.max(1, finite(options.radius, 180));
    const gap = Math.max(0, finite(options.spacing, 8));
    const smart = options.smart !== false, face = options.face !== false;
    const columns = clamp(Math.floor(finite(options.columns, 0)), 0, n);
    const span = clamp(finite(options.angle, 120), 1, 360) * RAD;
    const phase = finite(options.phase, 0) * RAD;
    const diameters = [];
    let width = 0, thickness = 0;
    for (let i = 0; i < n; i++) {
        const s = smart && options.sizes && options.sizes[i] || {};
        const w = Math.max(.01, Math.abs(finite(s.w, 20)));
        const h = Math.max(.01, Math.abs(finite(s.h, 20)));
        const d = Math.max(.01, Math.abs(finite(s.d, 2)));
        width = Math.max(width, w);
        thickness = Math.max(thickness, h);
        diameters.push(Math.hypot(w,h,d));
    }
    const dx = width + gap, dy = thickness + gap;
    const middle = (n-1)/2;
    let out = [];
    function place(x, y, z, yaw = 0, pitch = 0) {
        out.push({x, y, z, yaw:face ? yaw/RAD : 0, pitch:face ? pitch/RAD : 0});
    }
    let spatial = false;
    if (n === 1) {
        place(0,0,0);
    } else if (kind === "path") {
        out = sampleStroke(options.path, n, radius);
        for (const p of out) { p.yaw = 0; p.pitch = 0; }
        spatial = true;
    } else if (kind === "grid" || kind === "honeycomb") {
        const cols = columns || Math.ceil(Math.sqrt(n));
        const rows = Math.ceil(n / cols);
        const honey = kind === "honeycomb" && cols > 1 && rows > 1;
        // A staggered triangular lattice with an equilateral unit cell.
        const step = honey ? Math.max(dx,dy) : dx;
        const rise = honey ? step*Math.sqrt(3)/2 : dy;
        for (let i = 0; i < n; i++) {
            const row = Math.floor(i/cols);
            const size = Math.min(cols, n-row*cols);
            const stagger = honey ? (row%2 ? .25 : -.25) : 0;
            place((i%cols - (size-1)/2 + stagger)*step, ((rows-1)/2-row)*rise, 0);
        }
        spatial = kind === "honeycomb";
    } else if (kind === "dock" || kind === "timeline") {
        for (let i = 0; i < n; i++) {
            const u = (i-middle)/middle;
            if (kind === "dock") place((i-middle)*dx, 0, -.55*dx*u*u);
            else place((i-middle)*dx, (i%2 ? -.6 : .6)*dy, 0);
        }
    } else if (kind === "sphere") {
        spatial = true;
        const golden = PI*(3-Math.sqrt(5));
        for (let i = 0; i < n; i++) {
            const y = 1-(2*i+1)/n;
            const r = radius*Math.sqrt(1-y*y), a = golden*i;
            place(r*Math.sin(a), radius*y, -r*Math.cos(a), -a, Math.asin(y));
        }
    } else if (kind === "showcase") {
        spatial = true;
        // The first object is the hero. Supporting pieces wrap behind it.
        place(0, .25*dy, 0);
        const arc = Math.min(PI*1.5, span);
        for (let i = 1; i < n; i++) {
            const a = n === 2 ? 0 : ((i-1)/(n-2)-.5)*arc;
            place(radius*Math.sin(a), -.25*dy, -radius*Math.cos(a), -a);
        }
    } else if (["circle","curve","spiral","cylinder","carousel"].indexOf(kind) !== -1) {
        spatial = true;
        const cylinder = kind === "cylinder";
        const cols = cylinder ? columns || Math.min(n, Math.ceil(Math.sqrt(2*n))) : n;
        const rows = Math.ceil(n/cols);
        const rowStep = smart ? diameters.reduce((m,d)=>Math.max(m,d),0)+gap : dy;
        const perTurn = columns || clamp(Math.ceil(Math.sqrt(3*n)), 3, 16);
        for (let i = 0; i < n; i++) {
            const row = Math.floor(i/cols);
            const size = Math.min(cols, n-row*cols);
            let a = TAU*(i%cols)/size;
            let y = ((rows-1)/2 - row)*rowStep;
            let z0 = 0;
            if (kind === "curve") {
                const step = Math.min(span/(n-1), TAU/n);
                a = (i-middle)*step;
                z0 = radius;
            } else if (kind === "spiral") {
                a = TAU*i/perTurn;
                y = (i-middle)*rowStep*1.6/perTurn;
            } else if (kind === "carousel") {
                a += phase + PI;
            }
            place(radius*Math.sin(a), y, z0-radius*Math.cos(a), kind === "carousel" ? PI-a : -a);
        }
    } else {
        throw new Error("Unknown layout " + kind);
    }
    if (spatial && smart) fitDepth(out, diameters, gap, kind === "path");
    for (const p of out) {
        p.y += height;
        p.yaw = ((p.yaw % 360) + 540) % 360 - 180;
    }
    return out;
}
