/* =========================================================
   ZONE — fixed 3D stage
   The logo's target "O" as three glossy brand-colour rings,
   a twisting brand-stripe ribbon and floating rings.
   Driven by scroll: hero → story → immersive section.
   ========================================================= */
(function () {
  'use strict';
  if (!window.THREE) return;
  const canvas = document.getElementById('stage');
  if (!canvas) return;

  const BRAND = { orange: 0xf26a21, cream: 0xf2e9d8, blue: 0x2e6bd8, gray: 0x55585f };
  const isMobile = matchMedia('(max-width: 900px)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { canvas.style.display = 'none'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  /* ---------- Studio environment painted in brand colours ---------- */
  function makeEnv() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#f8eddb'); bg.addColorStop(.5, '#d7e2d6'); bg.addColorStop(1, '#93a590');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
    // soft boxes
    const box = (x, y, w, h, col, a) => {
      const gr = g.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) / 1.4);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - w, y - h, w * 3, h * 3); g.globalAlpha = 1;
    };
    box(120, 120, 200, 120, '#ffffff', 1);
    box(560, 90, 260, 90, '#fff4e4', .9);
    box(820, 250, 160, 160, '#f26a21', .9);
    box(320, 300, 220, 120, '#2e6bd8', .9);
    box(40, 330, 120, 120, '#f2e9d8', .6);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromEquirectangular(tex).texture;
    tex.dispose(); pm.dispose();
    return env;
  }
  scene.environment = makeEnv();

  scene.add(new THREE.AmbientLight(0xfff7e7, 0.42));
  const key = new THREE.DirectionalLight(0xffefd3, 1.65); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.PointLight(BRAND.orange, 2.2, 30); rim.position.set(-6, -2, 4); scene.add(rim);
  const rim2 = new THREE.PointLight(BRAND.blue, 2.4, 30); rim2.position.set(6, 3, -2); scene.add(rim2);

  const mat = (color, opts) => new THREE.MeshPhysicalMaterial(Object.assign({
    color, metalness: 0.35, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3
  }, opts || {}));

  /* ---------- Target "O": 3 rings + centre dot (logo proportions) ---------- */
  // Logo O: outer r≈238, ring bands at ~198/158 and inner ring ~76/35, dot ~35.
  const target = new THREE.Group();
  const ringDefs = [
    { r: 0.835, tube: 0.165, color: BRAND.orange },
    { r: 0.47, tube: 0.13, color: BRAND.cream },
    { r: 0.2, tube: 0.085, color: BRAND.blue, o: { metalness: 0.1, roughness: 0.3, envMapIntensity: 0.6 } },
  ];
  const rings = ringDefs.map((d, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(d.r, d.tube, 48, 160), mat(d.color, d.o || (i === 1 ? { metalness: 0.1, roughness: 0.28, envMapIntensity: 0.8 } : { metalness: 0.25, envMapIntensity: 1 })));
    m.userData.spin = (i % 2 ? -1 : 1) * (0.35 + i * 0.25);
    target.add(m);
    return m;
  });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 32), mat(BRAND.orange));
  target.add(dot);
  scene.add(target);

  /* ---------- Ribbon in brand stripe colours ---------- */
  function makeRibbon() {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push(new THREE.Vector3(
        (t - 0.5) * 16,
        Math.sin(t * Math.PI * 2.2) * 1.6,
        Math.cos(t * Math.PI * 1.6) * 2.2 - 2
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const seg = 420, width = 0.55;
    const pos = [], col = [], idx = [];
    const palette = [BRAND.orange, BRAND.cream, BRAND.blue, BRAND.gray].map(h => new THREE.Color(h));
    const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), nrm = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const p = curve.getPoint(t), tan = curve.getTangent(t);
      nrm.crossVectors(tan, up).normalize();
      const tw = t * Math.PI * 5;
      tmp.copy(up).multiplyScalar(Math.cos(tw)).addScaledVector(nrm, Math.sin(tw)).multiplyScalar(width);
      pos.push(p.x - tmp.x, p.y - tmp.y, p.z - tmp.z, p.x + tmp.x, p.y + tmp.y, p.z + tmp.z);
      // smooth blend through brand colours along the length
      const f = (t * 8) % 4, a = Math.floor(f), b = (a + 1) % 4, k = f - a;
      const c = palette[a].clone().lerp(palette[b], k);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      if (i < seg) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      vertexColors: true, side: THREE.DoubleSide, metalness: 0.1, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.55, transparent: true, opacity: 0.92
    }));
  }
  const ribbon = makeRibbon();
  scene.add(ribbon);

  /* ---------- Floating rings ---------- */
  const floaters = [];
  const fCols = [BRAND.orange, BRAND.blue, BRAND.cream, BRAND.blue, BRAND.orange, BRAND.blue, BRAND.cream];
  for (let i = 0; i < (isMobile ? 5 : 7); i++) {
    const s = 0.22 + Math.random() * 0.35;
    const m = new THREE.Mesh(new THREE.TorusGeometry(s, s * 0.28, 24, 80), mat(fCols[i]));
    const a = (i / 7) * Math.PI * 2;
    m.userData = { a, r: 3.6 + Math.random() * 1.8, y: (Math.random() - 0.5) * 3.4, z: -1 - Math.random() * 3, sp: 0.2 + Math.random() * 0.4 };
    floaters.push(m); scene.add(m);
  }

  // three r128 treats hex colours as linear: convert so brand colours render true
  scene.traverse(o => {
    if (o.material) { o.material.color && o.material.color.convertSRGBToLinear(); }
    const c = o.geometry && o.geometry.attributes.color;
    if (c) { const tmp = new THREE.Color(); for (let i = 0; i < c.count; i++) { tmp.setRGB(c.getX(i), c.getY(i), c.getZ(i)).convertSRGBToLinear(); c.setXYZ(i, tmp.r, tmp.g, tmp.b); } }
  });

  /* ---------- Layout helpers ---------- */
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // world units visible at z=0 for the current camera distance
  function viewSize(dist) {
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    return { w: h * camera.aspect, h };
  }
  // screen rect of the logo "O" → world position/scale on z=0
  const oEl = document.querySelector('.hero__logo .hw-o');
  function oAnchor() {
    if (!oEl) return { x: 0, y: 0, s: 1.6 };
    const r = oEl.getBoundingClientRect();
    const v = viewSize(12);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return {
      x: (cx / W - 0.5) * v.w,
      y: -(cy / H - 0.5) * v.h,
      s: (r.width / W) * v.w / 2 / 1.0 // ring outer radius 1.0 ≈ half the O's width
    };
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const sections = {
    hero: document.getElementById('hero'),
    story: document.getElementById('story'),
    immerse: document.getElementById('immerse'),
    grow: document.getElementById('grow'),
  };
  function progressOf(el) {
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    const total = Math.max(1, r.height - H);
    return clamp(-r.top / total, 0, 1);
  }

  /* ---------- Intro (called by the gate) ---------- */
  let intro = 0, introStart = -1;
  const api = window.ZScene = {
    playIntro() { introStart = performance.now(); },
    skipIntro() { intro = 1; introStart = -2; },
    ready: true,
  };

  /* ---------- Pointer parallax ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / W - 0.5; mouse.ty = e.clientY / H - 0.5; }, { passive: true });

  /* ---------- Loop ---------- */
  const clock = new THREE.Clock();
  let visible = true;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

    if (introStart > 0) intro = clamp((performance.now() - introStart) / 2200, 0, 1);
    const iE = ease(intro);

    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;

    const pH = clamp(scrollY / (H * 0.9), 0, 1);
    const pS = progressOf(sections.story);
    const pI = progressOf(sections.immerse);
    const growTop = sections.grow ? sections.grow.getBoundingClientRect().top : 1e9;

    // fade stage out as the grow chapter takes over
    const fade = clamp(growTop / H, 0, 1);
    const shouldShow = fade > 0.001;
    if (shouldShow !== visible) { visible = shouldShow; canvas.style.visibility = visible ? 'visible' : 'hidden'; }
    canvas.style.opacity = fade.toFixed(3);
    if (!visible) return;

    /* target position: locked in the logo O → free → centre stage */
    const a = oAnchor();
    const free = ease(clamp(pH * 1.3, 0, 1));
    const v = viewSize(12);
    const storyX = isMobile ? 0 : -v.w * 0.02, storyY = isMobile ? v.h * 0.12 : 0;
    let x = lerp(a.x, storyX + v.w * (isMobile ? 0 : 0.18), free);
    let y = lerp(a.y, storyY, free);
    let s = lerp(a.s, isMobile ? 1.5 : 2.1, free);
    // story: drift right, behind the packs (on phones: low, behind the packs)
    x = lerp(x, isMobile ? v.w * 0.12 : v.w * 0.05, ease(pS));
    y = lerp(y, isMobile ? -v.h * 0.22 : 0, ease(pS));
    s = lerp(s, isMobile ? 0.95 : 1.7, ease(pS));
    // immerse: spin to centre, camera pushes in
    x = lerp(x, 0, ease(clamp(pI * 1.6, 0, 1)));
    y = lerp(y, 0, ease(clamp(pI * 1.6, 0, 1)));
    s = lerp(s, isMobile ? 1.25 : 2.3, ease(pI));

    // intro: rings fly in from depth and lock
    target.position.set(x + mouse.x * 0.4 * free, y - mouse.y * 0.3 * free, lerp(-14, 0, iE));
    target.scale.setScalar(s * lerp(0.2, 1, iE));

    rings.forEach((m, i) => {
      const loose = Math.max(free, pI);
      const spinIntro = (1 - iE) * (6 + i * 3);
      m.rotation.x = spinIntro + loose * (Math.sin(t * m.userData.spin * 0.7 + i) * 1.2 + pI * (i + 1) * 1.4);
      m.rotation.y = spinIntro * 0.6 + loose * (t * m.userData.spin);
      m.position.z = loose * (i - 1) * 0.35 + pI * (i - 1) * 1.1;
    });
    dot.position.z = pI * 1.6;
    target.rotation.z = (1 - free) * 0 + free * t * 0.08;

    // camera push-in during the immersive section
    camera.position.z = lerp(12, 7, ease(pI));
    camera.position.x = mouse.x * 0.6; camera.position.y = -mouse.y * 0.4;
    camera.lookAt(0, 0, 0);

    // ribbon
    ribbon.rotation.x = 0.3 + pS * 1.4 + Math.sin(t * 0.3) * 0.08;
    ribbon.rotation.y = pH * 0.5 + pS * 0.8 + pI * 1.5;
    ribbon.position.y = lerp(-0.4, 0.6, pH) - pI * 1.5;
    ribbon.material.opacity = 0.92 * iE * (1 - pI * 0.6);
    ribbon.visible = iE > 0.01;

    // floaters drift out during immerse
    floaters.forEach((m, i) => {
      const d = m.userData, spread = 1 + pI * 1.6 + pH * 0.3;
      m.position.set(Math.cos(d.a + t * 0.05) * d.r * spread * (W / H > 1 ? 1 : 0.55), d.y * spread + Math.sin(t * d.sp + i) * 0.3, d.z + pI * 3);
      m.rotation.x = t * d.sp; m.rotation.y = t * d.sp * 0.7;
      m.scale.setScalar(iE);
    });

    renderer.render(scene, camera);
  }
  frame();
})();
