const FlightView = (() => {
  function mesh(groups) {
    const pos = [],
      norm = [],
      col = [],
      idx = [],
      met = [],
      lookup = new Map();
    let bounds = [
      Infinity,
      Infinity,
      Infinity,
      -Infinity,
      -Infinity,
      -Infinity,
    ];
    let mate = 0;
    for (const { color, f, acero } of [...groups].sort(
      (a, b) => !!a.acero - !!b.acero,
    )) {
      lookup.clear();
      const rgb = [1, 3, 5].map(
        (i) => parseInt(color.slice(i, i + 2), 16) / 255,
      );
      for (const tri of f) {
        const n = BSP.normal(tri);
        if (Math.hypot(...n) < 1e-7) continue;
        for (const p of tri) {
          let j = lookup.get(p);
          if (j === undefined) {
            j = pos.length / 3;
            pos.push(...p);
            norm.push(0, 0, 0);
            col.push(...rgb);
            met.push(acero ? 1 : 0);
            lookup.set(p, j);
            for (let k = 0; k < 3; k++) {
              bounds[k] = Math.min(bounds[k], p[k]);
              bounds[k + 3] = Math.max(bounds[k + 3], p[k]);
            }
          }
          // Las piezas cortadas por color traen la normal de la pieza entera.
          for (let k = 0; k < 3; k++) norm[j * 3 + k] += (p.n ?? n)[k];
          idx.push(j);
        }
      }
      if (!acero) mate = idx.length;
    }
    for (let i = 0; i < norm.length; i += 3) {
      const d = Math.hypot(norm[i], norm[i + 1], norm[i + 2]);
      if (d < 1e-10) norm[i + 2] = 1;
      else for (let k = 0; k < 3; k++) norm[i + k] /= d;
    }
    return {
      pos: new Float32Array(pos),
      norm: new Float32Array(norm),
      col: new Float32Array(col),
      met: new Float32Array(met),
      mate,
      idx: new Uint32Array(idx),
      bounds,
    };
  }
  function glb(m) {
    const convert = (arr, scale) =>
      arr.map(
        (x, i) =>
          scale * (i % 3 === 0 ? x : i % 3 === 1 ? arr[i + 1] : -arr[i - 1]),
      );
    const data = [
      convert(m.pos, 0.001),
      convert(m.norm, 1),
      m.col.map((c) => c ** 2.2),
      m.idx,
    ];
    let length = 0;
    const bufferViews = data.map((a) => {
      const v = { buffer: 0, byteOffset: length, byteLength: a.byteLength };
      length += a.byteLength;
      return v;
    });
    const accessors = data.map((a, i) => ({
      bufferView: i,
      componentType: i === 3 ? 5125 : 5126,
      count: a.length / (i === 3 ? 1 : 3),
      type: i === 3 ? "SCALAR" : "VEC3",
    }));
    // Un tramo de índices por material: pintado y acero.
    const tramos = [
      [0, m.mate ?? m.idx.length],
      [m.mate ?? m.idx.length, m.idx.length],
    ]
      .map(([a, b], material) => ({ a, n: b - a, material }))
      .filter((t) => t.n);
    accessors.pop();
    for (const t of tramos)
      accessors.push({
        bufferView: 3,
        byteOffset: t.a * 4,
        componentType: 5125,
        count: t.n,
        type: "SCALAR",
      });
    const min = [Infinity, Infinity, Infinity],
      max = min.map(() => -Infinity);
    data[0].forEach((v, i) => {
      min[i % 3] = Math.min(min[i % 3], v);
      max[i % 3] = Math.max(max[i % 3], v);
    });
    Object.assign(accessors[0], { min, max });
    const doc = {
      asset: {
        version: "2.0",
        generator: "Toysco Aerospace · concepto sin escala de fabricación",
      },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0 }],
      meshes: [
        {
          primitives: tramos.map((t, i) => ({
            attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
            indices: 3 + i,
            material: t.material,
          })),
        },
      ],
      materials: [
        {
          doubleSided: true,
          pbrMetallicRoughness: { metallicFactor: 0.23, roughnessFactor: 0.36 },
        },
        {
          name: "Acero satinado",
          doubleSided: true,
          pbrMetallicRoughness: { metallicFactor: 0.95, roughnessFactor: 0.3 },
        },
      ],
      buffers: [{ byteLength: length }],
      bufferViews,
      accessors,
    };
    const json = new TextEncoder().encode(JSON.stringify(doc)),
      l = (json.length + 3) & ~3;
    const pad = new Uint8Array(l).fill(32);
    pad.set(json);
    return new Blob(
      [
        new Uint32Array([0x46546c67, 2, 28 + l + length, l, 0x4e4f534a]),
        pad,
        new Uint32Array([length, 0x004e4942]),
        ...data,
      ],
      { type: "model/gltf-binary" },
    );
  }
  function renderer(canvas) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    if (!gl) return fallback(canvas);
    const program = gl.createProgram();
    function shader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    shader(
      gl.VERTEX_SHADER,
      `#version 300 es
 layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec3 c;layout(location=3) in float m;
 uniform mat3 camera;uniform vec3 offset,scale;out vec3 normal;out vec3 color;out float metal;
 void main(){metal=m;normal=camera*n;color=c;gl_Position=vec4((camera*a-offset)*scale,1.);}`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `#version 300 es
 precision highp float;in vec3 normal;in vec3 color;in float metal;out vec4 result;
 void main(){
 vec3 n=normalize(normal);if(n.z<0.)n=-n;
 vec3 L=normalize(vec3(-.55,.82,.53));
 float diff=max(0.,dot(n,L));
 float rim=pow(1.-n.z,3.);
 vec3 ref=reflect(vec3(0,0,-1),n);
 float strip=smoothstep(.18,.21,ref.y)*(1.-smoothstep(.48,.75,ref.y));
 float spec=pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),44.);
 vec3 base=color*(.48+.44*diff+.095*n.y+.07*n.x);
 vec3 shine=vec3(.74,.87,1.)*(spec*.39+strip*.076+rim*.29);
 float white=step(.7,color.g);
 vec3 paint=base+shine*(1.-.45*white);
 // Acero satinado: entorno de estudio con cielo, horizonte oscuro y suelo claro.
 float sky=mix(.42,.98,smoothstep(-.05,1.,ref.y));
 float ground=mix(.62,.3,smoothstep(-.9,-.08,ref.y));
 float env=mix(ground,sky,smoothstep(-.1,.1,ref.y));
 env+=.34*smoothstep(.3,.42,ref.x)*(1.-smoothstep(.55,.72,ref.x));
 vec3 steel=color*(.2+env)+vec3(.8,.9,1.)*(spec*.5+rim*.16);
 result=vec4(mix(paint,steel,metal),1.);}`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const buffers = [0, 1, 2, 3, 4].map(() => gl.createBuffer());
    const uni = (k) => gl.getUniformLocation(program, k);
    let active;
    return (m, yaw, pitch, zoom = 1) => {
      const w = canvas.width,
        h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (active !== m) {
        [m.pos, m.norm, m.col, m.idx].forEach((arr, i) => {
          const kind = i === 3 ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
          gl.bindBuffer(kind, buffers[i]);
          gl.bufferData(kind, arr, gl.STATIC_DRAW);
          if (i !== 3) {
            gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(i);
          }
        });
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[4]);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          m.met ?? new Float32Array(m.pos.length / 3),
          gl.STATIC_DRAW,
        );
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(3);
        active = m;
      }
      const { mat, cx, cy, scale } = project(m, yaw, pitch, w, h, zoom);
      gl.uniformMatrix3fv(uni("camera"), false, mat);
      gl.uniform3f(uni("offset"), cx, cy, 0);
      gl.uniform3f(uni("scale"), scale / w, scale / h, -0.002);
      gl.drawElements(gl.TRIANGLES, m.idx.length, gl.UNSIGNED_INT, 0);
    };
  }
  function project(m, yaw, pitch, w, h, zoom) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      b = Math.sin(pitch),
      a = Math.cos(pitch);
    const mat = [c, s * b, -s * a, -s, c * b, -c * a, 0, a, b];
    let l = Infinity,
      r = -Infinity,
      u = -Infinity,
      d = Infinity;
    const p = m.pos;
    for (let i = 0; i < p.length; i += 3) {
      const x = c * p[i] - s * p[i + 1],
        y = s * b * p[i] + c * b * p[i + 1] + a * p[i + 2];
      l = Math.min(l, x);
      r = Math.max(r, x);
      d = Math.min(d, y);
      u = Math.max(u, y);
    }
    return {
      mat,
      cx: (l + r) / 2,
      cy: (u + d) / 2,
      scale: zoom * Math.min((1.82 * w) / (r - l), (1.69 * h) / (u - d)),
    };
  }
  function fallback(canvas) {
    const ctx = canvas.getContext("2d");
    return (m, yaw, pitch, zoom = 1) => {
      const w = canvas.width,
        h = canvas.height,
        { mat: t, cx, cy, scale: s } = project(m, yaw, pitch, w, h, zoom);
      ctx.clearRect(0, 0, w, h);
      const points = [],
        image = ctx.createImageData(w, h),
        pixels = image.data,
        depth = new Float32Array(w * h).fill(-Infinity);
      for (let i = 0; i < m.pos.length; i += 3) {
        const x = m.pos[i],
          y = m.pos[i + 1],
          z = m.pos[i + 2];
        const nx = m.norm[i],
          ny = m.norm[i + 1],
          nz = m.norm[i + 2];
        const vx = t[0] * nx + t[3] * ny,
          vy = t[1] * nx + t[4] * ny + t[7] * nz,
          vz = t[2] * nx + t[5] * ny + t[8] * nz;
        const diffuse =
          0.45 +
          0.53 *
            Math.max(0, Math.sign(vz) * (-vx * 0.5 + vy * 0.72 + vz * 0.48));
        const shine =
          0.23 * (1 - Math.abs(vz)) ** 3 +
          0.25 *
            Math.max(0, Math.sign(vz) * (-vx * 0.3 + vy * 0.45 + vz * 0.84)) **
              32;
        points.push([
          w / 2 + (s * (x * t[0] + y * t[3] - cx)) / 2,
          h / 2 - (s * (x * t[1] + y * t[4] + z * t[7] - cy)) / 2,
          x * t[2] + y * t[5] + z * t[8],
          diffuse,
          shine,
        ]);
      }
      for (let i = 0; i < m.idx.length; i += 3) {
        const j = m.idx[i],
          a = points[j],
          b = points[m.idx[i + 1]],
          c = points[m.idx[i + 2]];
        const [x, y, z] = a,
          [u, v, q] = b,
          [l, h2, r] = c;
        const det = (v - h2) * (x - l) + (l - u) * (y - h2);
        if (Math.abs(det) < 1e-9) continue;
        const x0 = Math.max(0, Math.floor(Math.min(x, u, l))),
          x1 = Math.min(w - 1, Math.ceil(Math.max(x, u, l)));
        const y0 = Math.max(0, Math.floor(Math.min(y, v, h2))),
          y1 = Math.min(h - 1, Math.ceil(Math.max(y, v, h2)));
        for (let py = y0; py <= y1; py++)
          for (let px = x0; px <= x1; px++) {
            const A = ((v - h2) * (px - l) + (l - u) * (py - h2)) / det;
            if (A < 0) continue;
            const B = ((h2 - y) * (px - l) + (x - l) * (py - h2)) / det,
              C = 1 - A - B;
            if (B < 0 || C < 0) continue;
            const at = py * w + px,
              d = A * z + B * q + C * r;
            if (d <= depth[at]) continue;
            depth[at] = d;
            const f = A * a[3] + B * b[3] + C * c[3],
              gloss = A * a[4] + B * b[4] + C * c[4];
            for (let k = 0; k < 3; k++)
              pixels[4 * at + k] = 255 * (f * m.col[j * 3 + k] + gloss);
            pixels[4 * at + 3] = 255;
          }
      }
      ctx.putImageData(image, 0, 0);
    };
  }
  return { renderer, glb, mesh };
})();
if (typeof module === "object") module.exports = FlightView;
