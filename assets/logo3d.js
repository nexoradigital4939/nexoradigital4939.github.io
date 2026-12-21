/* Nexora Digital — 3D emblem v2 (Three.js r160 UMD).
   Chrome-silver slanted N lit from below by electric blue, a glossy orbit ring,
   bevelled glass-like pixel cubes, and a 3D network of glowing lines and nodes.
   Falls back to the PNG logo when WebGL is unavailable. */
(function () {
  var host = document.querySelector('.art');
  if (!host || !window.THREE) return;
  var T = window.THREE;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  if (!renderer.getContext()) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  var cv = renderer.domElement;
  cv.className = 'gl';
  cv.setAttribute('aria-hidden', 'true');

  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(30, 1, 0.1, 60);
  cam.position.set(0, 0.05, 7);

  /* ---------- studio environment for real reflections ---------- */
  (function () {
    var env = new T.Scene();
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#dfe9ff'); gr.addColorStop(0.42, '#3a5fa8'); gr.addColorStop(0.55, '#0b1a44'); gr.addColorStop(1, '#0a5cff');
    x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.fillRect(60, 30, 120, 26); x.fillRect(330, 40, 90, 18);
    x.fillStyle = 'rgba(22,185,233,0.9)'; x.fillRect(0, 214, 512, 18);
    var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    var sky = new T.Mesh(new T.SphereGeometry(10, 48, 24), new T.MeshBasicMaterial({ map: tex, side: T.BackSide }));
    env.add(sky);
    var pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    pm.dispose();
  })();

  /* ---------- lights ---------- */
  var key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 4, 5); scene.add(key);
  var under = new T.PointLight(0x1f8bff, 9, 4.5, 1.6); under.position.set(0.05, -1.25, 1.1); scene.add(under);
  var under2 = new T.PointLight(0x16b9e9, 4, 3.5, 1.6); under2.position.set(-0.6, -1.0, 0.6); scene.add(under2);
  var rim = new T.PointLight(0x16b9e9, 30, 10); rim.position.set(-2.8, 2, -2); scene.add(rim);

  var emblem = new T.Group();
  scene.add(emblem);

  /* ---------- the N: crisp bevel, silver top fading to electric blue at the base ---------- */
  var P = [[-0.62,-0.6],[-0.36,-0.6],[-0.22,0.06],[0.22,-0.6],[0.50,-0.6],[0.76,0.62],[0.50,0.62],[0.36,-0.02],[-0.06,0.62],[-0.34,0.62]];
  var sh = new T.Shape();
  P.forEach(function (p, i) { i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]); });
  sh.closePath();
  var ng = new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 6, curveSegments: 1 });
  ng.center();
  ng.computeBoundingBox();
  var bb = ng.boundingBox;
  var nMat = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.0 });
  /* per-pixel gradient on the letter: pure white on top, electric blue at the base */
  nMat.onBeforeCompile = function (sh) {
    sh.uniforms.yLo = { value: bb.min.y }; sh.uniforms.yHi = { value: bb.max.y };
    sh.vertexShader = 'varying float vLy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLy = position.y;');
    sh.fragmentShader = 'uniform float yLo; uniform float yHi; varying float vLy;\n' + sh.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n float kk = clamp((vLy - yLo) / (yHi - yLo), 0.0, 1.0);\n float mm = smoothstep(0.22, 0.6, kk);\n diffuseColor.rgb *= mix(vec3(0.02, 0.33, 1.0), vec3(1.0), mm);'
    ).replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.0, 0.22, 0.85) * (1.0 - smoothstep(0.0, 0.4, kk)) * 0.9;'
    ).replace(
      '#include <opaque_fragment>',
      'outgoingLight *= vec3(mix(0.03, 1.0, smoothstep(0.4, 0.66, kk)), mix(0.36, 1.0, smoothstep(0.3, 0.64, kk)), 1.0);\n#include <opaque_fragment>'
    );
  };
  var topLight = new T.PointLight(0xffffff, 14, 4, 1.8); topLight.position.set(-0.3, 1.4, 1.6); scene.add(topLight);
  var N = new T.Mesh(ng, nMat);
  N.scale.setScalar(1.25);
  emblem.add(N);

  /* glow sprites (additive) */
  function glowTex(stops) {
    var g = document.createElement('canvas'); g.width = g.height = 256;
    var gx = g.getContext('2d'), gr = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
    var t = new T.CanvasTexture(g); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function sprite(tex, sx, sy, x, y, z, op) {
    var s = new T.Sprite(new T.SpriteMaterial({ map: tex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op }));
    s.scale.set(sx, sy, 1); s.position.set(x, y, z); return s;
  }
  var blueHot = glowTex([[0, 'rgba(70,165,255,1)'], [0.22, 'rgba(22,119,255,0.8)'], [0.55, 'rgba(22,119,255,0.22)'], [1, 'rgba(22,119,255,0)']]);
  var soft = glowTex([[0, 'rgba(22,119,255,0.45)'], [0.5, 'rgba(22,185,233,0.12)'], [1, 'rgba(22,119,255,0)']]);
  scene.add(sprite(soft, 5.2, 5.2, 0, 0, -1.6, 1));
  var baseGlow = sprite(blueHot, 2.8, 0.7, 0.0, -0.86, 0.15, 0.85);   /* the bright blue light under the N */
  emblem.add(baseGlow);
  var baseGlow2 = sprite(blueHot, 1.2, 0.3, 0.02, -0.84, 0.2, 0.9);
  emblem.add(baseGlow2);

  /* ---------- orbit ring: glossy electric blue ---------- */
  var ringPivot = new T.Group();
  ringPivot.rotation.set(-0.98, 0.2, 0.3);
  ringPivot.position.set(-0.05, -0.12, 0);
  var ringMat = new T.MeshPhysicalMaterial({ color: 0x1677ff, metalness: 0.55, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x0a4fd6, emissiveIntensity: 0.45, envMapIntensity: 1.2 });
  /* elliptical orbit path in the ring plane */
  var ARC = Math.PI * 1.55, RX = 1.34, RY = 1.22;
  var orbit = new T.Curve();
  orbit.getPoint = function (u, out) { var a = u * ARC; return (out || new T.Vector3()).set(Math.cos(a) * RX, Math.sin(a) * RY, 0); };
  /* flat swoosh band with an integrated arrowhead: one continuous outline, extruded with a crisp bevel */
  var arrowShape = new T.Shape(), SEG = 200, outer = [], inner = [];
  function frameAt(u) {
    var c = orbit.getPoint(u), t = orbit.getTangent(u).normalize();
    return { c: c, t: t, n: new T.Vector3(-t.y, t.x, 0) };
  }
  function halfW(u) { return 0.064 * Math.pow(Math.min(1, u / 0.9), 1.25); }   /* fine tail -> full band */
  for (var i = 0; i <= SEG; i++) {
    var u = i / SEG, f = frameAt(u), w = halfW(u);
    outer.push(f.c.clone().addScaledVector(f.n, w));
    inner.push(f.c.clone().addScaledVector(f.n, -w));
  }
  var end = frameAt(1), HW = 0.15, HL = 0.36, NECK = 0.03;
  var baseC = end.c.clone().addScaledVector(end.t, -NECK);
  arrowShape.moveTo(outer[0].x, outer[0].y);
  outer.forEach(function (p) { arrowShape.lineTo(p.x, p.y); });
  var o1 = baseC.clone().addScaledVector(end.n, HW), tipP = end.c.clone().addScaledVector(end.t, HL), i1 = baseC.clone().addScaledVector(end.n, -HW);
  arrowShape.lineTo(o1.x, o1.y);
  arrowShape.lineTo(tipP.x, tipP.y);
  arrowShape.lineTo(i1.x, i1.y);
  for (i = SEG; i >= 0; i--) arrowShape.lineTo(inner[i].x, inner[i].y);
  arrowShape.closePath();
  var bandGeo = new T.ExtrudeGeometry(arrowShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.008, bevelSegments: 4, curveSegments: 1 });
  bandGeo.translate(0, 0, -0.025);
  var swoosh = new T.Mesh(bandGeo, ringMat);
  var ring = new T.Group();
  ring.add(swoosh);
  ring.rotation.z = 2.2;
  ringPivot.add(ring);
  emblem.add(ringPivot);

  /* ---------- pixel cubes: bevelled, glassy, with lit edges ---------- */
  function roundedBox(s, r) {
    var shape = new T.Shape(), h = s / 2 - r;
    shape.moveTo(-h, -s / 2); shape.lineTo(h, -s / 2); shape.quadraticCurveTo(s / 2, -s / 2, s / 2, -h);
    shape.lineTo(s / 2, h); shape.quadraticCurveTo(s / 2, s / 2, h, s / 2); shape.lineTo(-h, s / 2);
    shape.quadraticCurveTo(-s / 2, s / 2, -s / 2, h); shape.lineTo(-s / 2, -h); shape.quadraticCurveTo(-s / 2, -s / 2, -h, -s / 2);
    var g = new T.ExtrudeGeometry(shape, { depth: s - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: 3, curveSegments: 3 });
    g.center(); return g;
  }
  var cubeA = new T.MeshPhysicalMaterial({ color: 0x1677ff, metalness: 0.2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x0b55e0, emissiveIntensity: 0.55, envMapIntensity: 1.3 });
  var cubeB = new T.MeshPhysicalMaterial({ color: 0x16b9e9, metalness: 0.2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x0e8fd0, emissiveIntensity: 0.45, envMapIntensity: 1.3 });
  var edgeMat = new T.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.55 });
  var cubes = [];
  [[0.98, 0.96, 0.17, 0], [1.22, 1.15, 0.15, 1], [1.0, 0.72, 0.13, 1], [1.24, 0.9, 0.15, 0], [1.46, 1.33, 0.11, 0]].forEach(function (c, i) {
    var g = roundedBox(c[2], c[2] * 0.14);
    var m = new T.Mesh(g, c[3] ? cubeB : cubeA);
    m.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(c[2] * 1.01, c[2] * 1.01, c[2] * 1.01)), edgeMat));
    m.position.set(c[0], c[1], 0.08);
    m.userData.y = c[1]; m.userData.p = i * 1.37;
    emblem.add(m); cubes.push(m);
  });

  /* ---------- 3D network: thin glowing tubes, nodes, and travelling pulses ---------- */
  var net = new T.Group();
  scene.add(net);
  var lineMat = new T.MeshBasicMaterial({ color: 0x2a8dff, transparent: true, opacity: 0.55 });
  var nodeMat = new T.MeshBasicMaterial({ color: 0x9fe4ff });
  var nodeTex = glowTex([[0, 'rgba(180,235,255,1)'], [0.25, 'rgba(22,185,233,0.6)'], [1, 'rgba(22,185,233,0)']]);
  var paths = [
    [[-2.0, 1.45, -0.6], [-1.5, 1.1, -0.3], [-1.75, 0.35, -0.5]],
    [[2.0, 1.4, -0.7], [1.6, 0.95, -0.4], [1.85, 0.2, -0.6]],
    [[-1.95, -1.4, -0.5], [-1.35, -1.05, -0.2]],
    [[1.95, -1.35, -0.5], [1.4, -0.98, -0.3]],
    [[-0.35, 1.85, -1.0], [0.45, 1.6, -0.8]]
  ];
  var pulses = [];
  paths.forEach(function (pp, idx) {
    var pts = pp.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); });
    var curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0);
    net.add(new T.Mesh(new T.TubeGeometry(curve, 24 * pts.length, 0.009, 6, false), lineMat));
    pts.forEach(function (v) {
      var n = new T.Mesh(new T.SphereGeometry(0.035, 16, 12), nodeMat); n.position.copy(v); net.add(n);
      net.add(sprite(nodeTex, 0.32, 0.32, v.x, v.y, v.z, 0.9));
    });
    var pulse = sprite(nodeTex, 0.22, 0.22, 0, 0, 0, 1);
    pulse.userData = { c: curve, o: idx * 0.23 };
    net.add(pulse); pulses.push(pulse);
  });

  emblem.rotation.set(0.08, -0.25, 0);

  function size() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w * 1.12, h * 1.12, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  var ro = new ResizeObserver(size); ro.observe(host);

  var tx = 0, ty = 0, cx = 0, cy = 0;
  function aim(x, y) {
    var r = host.getBoundingClientRect();
    tx = ((x - r.left) / r.width - 0.5) * 0.9;
    ty = ((y - r.top) / r.height - 0.5) * 0.6;
  }
  window.addEventListener('pointermove', function (e) { aim(e.clientX, e.clientY); }, { passive: true });
  host.addEventListener('touchmove', function (e) { if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });

  var visible = true, running = false;
  var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) loop(); });
  io.observe(host);

  var t0 = performance.now();
  function frame(now) {
    var t = Math.max(0, (now - t0) / 1000);
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    emblem.rotation.y = -0.25 + Math.sin(t * 0.45) * 0.42 + cx;
    emblem.rotation.x = 0.08 + Math.sin(t * 0.3) * 0.06 + cy;
    emblem.position.y = Math.sin(t * 0.8) * 0.05;
    net.rotation.y = cx * 0.35; net.rotation.x = cy * 0.25;
    ring.rotation.z = 2.2 + t * 0.35;
    var pulseK = 0.85 + Math.sin(t * 2.1) * 0.15;
    baseGlow.material.opacity = 0.85 * pulseK; under.intensity = 9 * pulseK;
    cubes.forEach(function (c) { c.position.y = c.userData.y + Math.sin(t * 1.4 + c.userData.p) * 0.045; c.rotation.x = c.rotation.y = t * 0.5 + c.userData.p; });
    pulses.forEach(function (p) { var u = (t * 0.25 + p.userData.o) % 1; p.position.copy(p.userData.c.getPointAt(u < 0 ? u + 1 : u)); });
    renderer.render(scene, cam);
  }
  function loop() {
    if (running || reduce) return;
    running = true;
    (function step(now) {
      if (!visible) { running = false; return; }
      frame(now); requestAnimationFrame(step);
    })(performance.now());
  }

  size();
  host.appendChild(cv);
  frame(t0 + 2600);
  host.classList.add('has3d');
  loop();
})();
