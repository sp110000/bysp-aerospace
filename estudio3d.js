// Visor WebGL2 con perspectiva, materiales metal/rugosidad, sombra y transparencia.
// Pinta solo cuando algo cambia. Recibe piezas {f, color, metal, rugoso, alfa, explota}.
(function (root) {
  const hex = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);
  // Normales suaves salvo en aristas de más de `limite` grados.
  function malla(f, limite = 38) {
    const n = f.length, pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), cara = new Float32Array(n * 3), mapa = new Map(), corte = Math.cos((limite * Math.PI) / 180);
    f.forEach(([a, b, c], i) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      cara.set([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], i * 3);
      [a, b, c].forEach((p, j) => { pos.set(p, i * 9 + j * 3); const k = Math.round(p[0] * 20) + "," + Math.round(p[1] * 20) + "," + Math.round(p[2] * 20), l = mapa.get(k); if (l) l.push(i); else mapa.set(k, [i]); });
    });
    for (let i = 0; i < n; i++) {
      const c = cara.subarray(i * 3, i * 3 + 3), lc = Math.hypot(...c) || 1;
      for (let j = 0; j < 3; j++) {
        const p = f[i][j], s = [0, 0, 0];
        for (const q of mapa.get(Math.round(p[0] * 20) + "," + Math.round(p[1] * 20) + "," + Math.round(p[2] * 20))) {
          const x = cara[q * 3], y = cara[q * 3 + 1], z = cara[q * 3 + 2], l = Math.hypot(x, y, z) || 1;
          if ((x * c[0] + y * c[1] + z * c[2]) / (l * lc) > corte) { s[0] += x; s[1] += y; s[2] += z; }
        }
        const l = Math.hypot(...s) || 1; nor.set(s.map((x) => x / l), i * 9 + j * 3);
      }
    }
    return { pos, nor, n: n * 3 };
  }
  const por = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return r; };
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function mira(o, t, arriba) { const z = uni([0, 1, 2].map((i) => o[i] - t[i])), x = uni(cruz(arriba, z)), y = cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pun(x, o), -pun(y, o), -pun(z, o), 1]); }
  const persp = (fov, a, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); };
  const orto = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]);
  const VS = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;uniform mat4 M,S;uniform vec3 D;out vec3 w,N;out vec4 s;
void main(){w=p+D;N=n;s=S*vec4(w,1.);gl_Position=M*vec4(w,1.);}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 w,N;in vec4 s;out vec4 o;
uniform vec3 C,E,L;uniform float metal,rug,alfa,emite,rx,realce,corte;uniform sampler2DShadow T;uniform int modo;
float sombra(){vec3 q=s.xyz/s.w*.5+.5;if(q.z>1.)return 1.;float r=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)r+=texture(T,vec3(q.xy+vec2(i,j)/2048.*1.3,q.z-.0016));return r/9.;}
vec3 cielo(vec3 d,float r){float h=d.z;vec3 c=mix(vec3(.40,.44,.50),vec3(.93,.96,1.),smoothstep(-.25,.55,h));
 float a=mix(60.,3.,r);c+=vec3(1.5)*pow(max(dot(d,normalize(vec3(-.5,-.35,.8))),0.),a)*(1.-r*.8);
 float b=smoothstep(.09+r*.3,0.,abs(h-.52))*(1.-r);return c+b*.5;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){if(w.x>corte)discard;
 if(modo==1){float v=1.-sombra();float d=length(w.xy-E.xy);o=vec4(.09,.14,.22,v*.34);return;}
 vec3 V=normalize(E-w),n=normalize(N);if(dot(n,V)<0.)n=-n;float nv=max(dot(n,V),.02);
 if(rx>0.){float f=pow(1.-nv,1.6);o=vec4(mix(C*.6+.08,vec3(.05,.2,.45),.6),mix(.05,.5,f)*rx);return;}
 vec3 H=normalize(V+L);float nl=max(dot(n,L),0.),nh=max(dot(n,H),0.),vh=max(dot(V,H),0.),a=max(rug*rug,.012),a2=a*a;
 vec3 F0=mix(vec3(.045),C,metal),F=F0+(1.-F0)*pow(1.-vh,5.);float d=nh*nh*(a2-1.)+1.,D=a2/(3.1416*d*d),k=(rug+1.)*(rug+1.)/8.,G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.);
 float so=sombra();vec3 dif=C*(1.-metal);
 vec3 c=(dif/3.1416*(1.-F)+D*G*F)*nl*so*vec3(3.1,3.0,2.85);
 vec3 amb=mix(vec3(.30,.30,.32),vec3(.78,.83,.90),n.z*.5+.5);c+=dif*amb*.62*mix(.72,1.,so);
 vec3 Fr=F0+(max(vec3(1.-rug),F0)-F0)*pow(1.-nv,5.);c+=cielo(reflect(-V,n),rug)*Fr*mix(1.,.6,rug)*mix(.75,1.,so);
 c+=C*emite*2.;c=mix(c,vec3(1.,.45,.08),realce*.42);
 float al=alfa<1.?clamp(alfa+pow(1.-nv,3.)*.5+D*G*F.x*nl*.3,0.,.9):1.;o=vec4(pow(aces(c*.92),vec3(1./2.2)),al);}`;
  const FID = `#version 300 es
precision highp float;in vec3 w,N;in vec4 s;out vec4 o;uniform vec3 C;uniform float corte;void main(){if(w.x>corte)discard;o=vec4(C,1.);}`;

  function estudio(canvas, { al = () => {} } = {}) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "high-performance" });
    if (!gl) return null;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    const main = prog(VS, FS), ids = prog(VS, FID), tam = 2048;
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, tam, tam);
    for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const vao = (m) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = [m.pos, m.nor].map((d, i) => { const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); return q; }); gl.bindVertexArray(null); return { v, b, n: m.n }; };
    let piezas = [], suelo = null, zSuelo = -1000, pedido = 0, L = uni([-0.42, -0.3, 0.86]);
    const est = { yaw: -0.75, pitch: 0.36, dist: 26000, centro: [0, 3000, 200], fov: 0.5, explota: 0, rx: false, corte: 1e9, realce: null, oculto: () => false, sombra: true };
    const pinta = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; cuadro(); }); };
    const ojo = () => { const { yaw, pitch, dist, centro: c } = est; return [c[0] + dist * Math.sin(yaw) * Math.cos(pitch), c[1] - dist * Math.cos(yaw) * Math.cos(pitch), c[2] + dist * Math.sin(pitch)]; };
    function camara() { const a = canvas.width / canvas.height, o = ojo(), up = Math.abs(est.pitch) > 1.54 ? [-Math.sin(est.yaw) * Math.sign(est.pitch), Math.cos(est.yaw) * Math.sign(est.pitch), 0] : [0, 0, 1], cerca = Math.max(20, est.dist * 0.03 - 0), n = est.dist < 4000 ? 40 : cerca; return { o, M: por(persp(est.fov, a, n, est.dist + 40000), mira(o, est.centro, up)) }; }
    const vis = () => piezas.filter((p) => !est.oculto(p)), des = (p) => p.explota.map((x) => x * est.explota);
    function luz() { const c = [0, 4000, 0], r = 12500 + 3500 * est.explota; return por(orto(r, 1, 60000), mira([0, 1, 2].map((i) => c[i] + L[i] * 30000), c, [0, 1, 0])); }
    function cuadro() {
      const d = Math.min(root.devicePixelRatio || 1, 2), W = Math.round(canvas.clientWidth * d), H = Math.round(canvas.clientHeight * d);
      if (!W || !H) return;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const l = vis(), S = luz(), { o, M } = camara(), u = main.u;
      gl.useProgram(main.p); gl.enable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0);
      // Mapa de sombra: solo piezas opacas.
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, tam, tam); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.uniformMatrix4fv(u.M, false, S); gl.uniform1f(u.corte, est.corte); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      if (est.sombra && !est.rx) for (const p of l) if (p.alfa === 1) { gl.uniform3fv(u.D, des(p)); gl.bindVertexArray(p.g.v); gl.drawArrays(gl.TRIANGLES, 0, p.g.n); }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.M, false, M); gl.uniformMatrix4fv(u.S, false, S); gl.uniform3fv(u.E, o); gl.uniform3fv(u.L, L); gl.uniform1i(u.T, 0); gl.uniform1i(u.modo, 0);
      const dib = (p, rx = 0) => { gl.uniform3fv(u.D, des(p)); gl.uniform3fv(u.C, p.rgb); gl.uniform1f(u.metal, p.metal); gl.uniform1f(u.rug, p.rugoso); gl.uniform1f(u.alfa, p.alfa); gl.uniform1f(u.emite, p.emite ?? 0); gl.uniform1f(u.rx, rx); gl.uniform1f(u.realce, est.realce === p.id ? 1 : 0); gl.bindVertexArray(p.g.v); gl.drawArrays(gl.TRIANGLES, 0, p.g.n); };
      const piel = (p) => est.rx && ["piel", "cupula", "nucleo", "interior", "tubo", "mandos"].includes(p.capa);
      gl.disable(gl.BLEND); for (const p of l) if (p.alfa === 1 && !piel(p)) dib(p);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (suelo && est.sombra && !est.rx && est.pitch > 0.02 && est.explota < 0.02) { gl.uniform1i(u.modo, 1); gl.uniform1f(u.corte, 1e9); gl.uniform3f(u.D, 0, 0, zSuelo); gl.bindVertexArray(suelo.v); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.uniform1i(u.modo, 0); gl.uniform1f(u.corte, est.corte); }
      for (const p of l) if (piel(p)) dib(p, 1);
      gl.enable(gl.CULL_FACE); for (const lado of [gl.FRONT, gl.BACK]) { gl.cullFace(lado); for (const p of l) if (p.alfa < 1 && !piel(p)) dib(p); } gl.disable(gl.CULL_FACE);
      gl.depthMask(true); gl.bindVertexArray(null);
    }
    function elige(x, y) {
      const W = canvas.width, H = canvas.height, t = gl.createTexture(), z = gl.createRenderbuffer(), f = gl.createFramebuffer(), l = vis();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.useProgram(ids.p); gl.uniformMatrix4fv(ids.u.M, false, camara().M); gl.uniform1f(ids.u.corte, est.corte);
      l.forEach((p, i) => { if (est.rx && p.capa === "piel") return; gl.uniform3fv(ids.u.D, des(p)); gl.uniform3f(ids.u.C, ((i + 1) & 255) / 255, (i + 1) >> 8, 0); gl.bindVertexArray(p.g.v); gl.drawArrays(gl.TRIANGLES, 0, p.g.n); });
      const b = new Uint8Array(4), r = canvas.getBoundingClientRect(), e = W / r.width; gl.readPixels((x - r.left) * e, H - (y - r.top) * e, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); gl.deleteRenderbuffer(z); gl.bindVertexArray(null);
      return l[b[0] + b[1] * 256 - 1] ?? null;
    }
    // Arrastre: girar. Dos dedos: acercar y desplazar. Rueda: acercar. Mayúsculas o botón derecho: desplazar.
    const dedos = new Map(); let movido = 0, previo = null;
    const mueve = (dx, dy) => { const o = ojo(), z = uni([0, 1, 2].map((i) => est.centro[i] - o[i])), x = uni(cruz(z, Math.abs(est.pitch) > 1.5 ? [Math.sin(est.yaw), Math.cos(est.yaw), 0.001] : [0, 0, 1])), y = cruz(x, z), k = (est.dist * Math.tan(est.fov / 2) * 2) / canvas.clientHeight; for (let i = 0; i < 3; i++) est.centro[i] += (-x[i] * dx + y[i] * dy) * k; };
    const zoom = (f) => { est.dist = Math.max(500, Math.min(70000, est.dist * f)); };
    canvas.addEventListener("pointerdown", (e) => { try { canvas.setPointerCapture(e.pointerId); } catch { /* puntero sintético */ } dedos.set(e.pointerId, [e.clientX, e.clientY]); movido = dedos.size > 1 ? 99 : 0; previo = null; });
    canvas.addEventListener("pointermove", (e) => {
      const a = dedos.get(e.pointerId); if (!a) return;
      const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); movido += Math.abs(dx) + Math.abs(dy);
      if (dedos.size === 1) { if (e.shiftKey || e.buttons === 2) mueve(dx, dy); else { est.yaw -= dx * 0.0065; est.pitch = Math.max(-1.55, Math.min(1.55, est.pitch + dy * 0.0065)); } }
      else { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (previo) { zoom(previo.d / d); mueve(c[0] - previo.c[0], c[1] - previo.c[1]); } previo = { d, c }; }
      pinta();
    });
    const suelta = (e) => { if (dedos.delete(e.pointerId) && e.type === "pointerup" && movido < 6) al(elige(e.clientX, e.clientY)); previo = null; };
    canvas.addEventListener("pointerup", suelta); canvas.addEventListener("pointercancel", suelta); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); zoom(Math.exp(Math.sign(e.deltaY) * 0.11)); pinta(); }, { passive: false });
    canvas.addEventListener("keydown", (e) => { const k = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (k) { est.yaw += k[0]; est.pitch = Math.max(-1.55, Math.min(1.55, est.pitch + k[1])); } else if (e.key === "+") zoom(0.88); else if (e.key === "-") zoom(1.14); else return; e.preventDefault(); pinta(); });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); al(null, "perdido"); });
    new ResizeObserver(pinta).observe(canvas);
    return {
      est, pinta, zoom: (f) => { zoom(f); pinta(); }, elige,
      pon(l, z) { for (const p of piezas) { gl.deleteVertexArray(p.g.v); p.g.b.forEach((b) => gl.deleteBuffer(b)); } piezas = l.map((p) => ({ ...p, f: null, rgb: hex(p.tono), g: vao(malla(p.f)) })); zSuelo = z; const r = 16000; suelo ??= vao({ pos: new Float32Array([-r, -r, 0, r, -r, 0, r, r + 8000, 0, -r, -r, 0, r, r + 8000, 0, -r, r + 8000, 0]), nor: new Float32Array(18), n: 6 }); pinta(); },
      // Encuadra una caja con la orientación actual.
      encuadra(lo, hi, holgura = 1.04) {
        const c = [0, 1, 2].map((i) => (lo[i] + hi[i]) / 2), a = canvas.clientWidth / Math.max(1, canvas.clientHeight); est.centro = [...c]; est.dist = 1;
        const o = ojo(), z = uni([0, 1, 2].map((i) => c[i] - o[i])), x = uni(cruz(z, Math.abs(est.pitch) > 1.54 ? [Math.sin(est.yaw) * -Math.sign(est.pitch), Math.cos(est.yaw) * Math.sign(est.pitch), 0] : [0, 0, 1])), y = cruz(x, z), t = Math.tan(est.fov / 2); let d = 0;
        for (let i = 0; i < 8; i++) { const p = [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]].map((v, j) => v - c[j]); d = Math.max(d, Math.abs(pun(p, x)) / (t * a) - pun(p, z), Math.abs(pun(p, y)) / t - pun(p, z)); }
        est.dist = d * holgura; pinta();
      },
      captura: () => { cuadro(); return new Promise((ok) => canvas.toBlob(ok, "image/png")); },
    };
  }
  root.Estudio3D = { estudio, malla };
})(window);
