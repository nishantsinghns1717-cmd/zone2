/* =========================================================
   ZONE — grow chapter
   Seed → seedling → vegetative → flowering → harvest,
   bud close-up, amber flash, then a glowing DNA helix.
   Everything is generated in code (no image/video files).
   ========================================================= */
(function () {
  'use strict';
  if (!window.THREE) return;
  const section = document.getElementById('grow');
  const canvas = document.getElementById('growCv');
  if (!section || !canvas) return;

  const mobile = matchMedia('(max-width: 900px)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0xf6f3e8, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe9eee1, 0.045);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 120);

  scene.add(new THREE.HemisphereLight(0xfff4de, 0x9b9678, 0.72));
  const sun = new THREE.DirectionalLight(0xffe2b8, 1.5); sun.position.set(4, 9, 5); scene.add(sun);
  const warm = new THREE.PointLight(0xf26a21, 1.6, 18); warm.position.set(-3, 2, 3); scene.add(warm);
  const cool = new THREE.PointLight(0x5b8ff0, 1.2, 18); cool.position.set(3, 4, -3); scene.add(cool);

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const range = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

  /* ---------- Soft sprite for bokeh / sparkles ---------- */
  function dotTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  const SOFT = dotTex();

  /* ---------- Plant world ---------- */
  const plantWorld = new THREE.Group(); scene.add(plantWorld);

  // bokeh field (out-of-focus grow lights)
  (function () {
    const n = mobile ? 120 : 260, pos = [], col = [];
    const palette = [[1, .75, .35], [.55, .8, .35], [1, .55, .2], [.95, .9, .75]];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 18;
      pos.push(Math.cos(a) * r, Math.random() * 14 - 2, Math.sin(a) * r);
      const c = palette[(Math.random() * palette.length) | 0]; col.push(...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    plantWorld.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, map: SOFT, vertexColors: true, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  })();

  // soil mound
  const soilGeo = new THREE.CircleGeometry(3.2, 64);
  const sp = soilGeo.attributes.position;
  const soilPts = [];
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), d = Math.hypot(x, y);
    sp.setZ(i, Math.max(0, 0.35 - d * 0.11) + Math.sin(x * 7.3 + y * 3.1) * Math.cos(y * 5.7 - x * 2.3) * 0.025);
  }
  soilGeo.computeVertexNormals();
  const soil = new THREE.Mesh(soilGeo, new THREE.MeshStandardMaterial({ color: 0x67543e, roughness: 1 }));
  soil.rotation.x = -Math.PI / 2; plantWorld.add(soil);
  // soil crumbs
  (function () {
    const n = 700, pos = [];
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 3; pos.push(Math.cos(a) * r, Math.max(0, .36 - r * .11) + Math.random() * .03, Math.sin(a) * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    plantWorld.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8a795b, size: .05 })));
  })();

  // seed
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 24), new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: .5, emissive: 0xf26a21, emissiveIntensity: .25 }));
  seed.scale.set(1, .72, .82); seed.position.set(0, .4, 0); plantWorld.add(seed);
  const seedGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: 0xffa25a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  seedGlow.scale.setScalar(1.4); seedGlow.position.copy(seed.position); plantWorld.add(seedGlow);

  /* plant */
  const plant = new THREE.Group(); plant.position.y = .36; plantWorld.add(plant);
  const NODES = 9, SPACING = 0.55, HEIGHT = NODES * SPACING + 0.4;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a2c, roughness: .55, side: THREE.DoubleSide, emissive: 0x0b2208, emissiveIntensity: .4 });
  const leafMatDark = leafMat.clone(); leafMatDark.color.set(0x24631f);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5f9a45, roughness: .6 });

  // stem: a tapered cylinder scaled in y as it grows
  const stemGeo = new THREE.CylinderGeometry(0.035, 0.085, 1, 12, 1); stemGeo.translate(0, .5, 0);
  const stem = new THREE.Mesh(stemGeo, stemMat); plant.add(stem);

  // serrated leaflet shape
  function leafletGeo(len, w) {
    const s = new THREE.Shape(); s.moveTo(0, 0);
    const teeth = 14, right = [], left = [];
    for (let i = 1; i <= teeth; i++) {
      const t = i / teeth, ww = Math.sin(Math.PI * Math.pow(t, .8)) * w * (1 - t * .25);
      const jag = (i % 2 ? 1 : .82);
      right.push([ww * jag, t * len]); left.push([-ww * jag, t * len]);
    }
    right.forEach(p => s.lineTo(p[0], p[1]));
    s.lineTo(0, len * 1.04);
    left.reverse().forEach(p => s.lineTo(p[0], p[1]));
    s.lineTo(0, 0);
    const g = new THREE.ShapeGeometry(s, 2);
    // slight fold along the midrib
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .35 - Math.pow(p.getY(i) / len, 2) * .12 * len);
    g.computeVertexNormals();
    return g;
  }
  // 7-finger fan leaf
  function fanLeaf(size, mat) {
    const g = new THREE.Group();
    const fingers = [[0, 1], [.38, .86], [-.38, .86], [.78, .66], [-.78, .66], [1.15, .42], [-1.15, .42]];
    fingers.forEach(([ang, l]) => {
      const m = new THREE.Mesh(leafletGeo(size * l, size * .13), mat);
      m.rotation.z = -ang; g.add(m);
      m.userData.ang = ang;
    });
    const petiole = new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, size * .55, 6), stemMat);
    petiole.position.y = -size * .27; g.add(petiole);
    return g;
  }

  const nodes = [];
  for (let i = 0; i < NODES; i++) {
    const node = new THREE.Group(); node.position.y = (i + 1) * SPACING;
    node.rotation.y = i * Math.PI / 2 + i * .2;
    const size = (i < 2 ? .45 : 1.0 + Math.sin((i / NODES) * Math.PI) * .45) * (mobile ? 1 : 1);
    const leaves = [];
    [1, -1].forEach(side => {
      const holder = new THREE.Group(); holder.rotation.y = side > 0 ? 0 : Math.PI;
      const arm = new THREE.Group(); arm.position.x = .05;
      const leaf = fanLeaf(size, i % 2 ? leafMat : leafMatDark);
      leaf.position.set(size * .55, 0, 0);
      leaf.rotation.z = -Math.PI / 2.4;       // point outward
      leaf.rotation.x = -.5;                  // tilt up toward light
      arm.add(leaf); holder.add(arm); node.add(holder);
      leaves.push({ arm, leaf });
    });
    node.userData = { leaves, at: (i + 1) * SPACING / HEIGHT };
    plant.add(node); nodes.push(node);
  }

  // buds: clusters on the top and upper nodes
  const budMat = new THREE.MeshStandardMaterial({ color: 0x5f9a4a, roughness: .45, emissive: 0x1d3a10, emissiveIntensity: .35 });
  const pistilMat = new THREE.MeshStandardMaterial({ color: 0xf26a21, roughness: .4, emissive: 0x8a2c05, emissiveIntensity: .7 });
  const buds = [];
  function makeBud(scale) {
    const g = new THREE.Group();
    const n = 18;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.11 * (1 - t * .45), 1), budMat);
      m.position.set(Math.cos(i * 2.4) * .07 * (1 - t), t * .55, Math.sin(i * 2.4) * .07 * (1 - t));
      m.scale.set(1, 1.35, 1); g.add(m);
    }
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(.004, .006, .12, 4), pistilMat);
      const t = Math.random(), a = Math.random() * 6.28;
      m.position.set(Math.cos(a) * .12 * (1 - t * .5), t * .55, Math.sin(a) * .12 * (1 - t * .5));
      m.lookAt(m.position.x * 4, m.position.y + .2, m.position.z * 4); m.rotateX(Math.PI / 2);
      g.add(m);
    }
    // frost (trichome sparkle)
    const pos = [];
    for (let i = 0; i < 160; i++) { const t = Math.random(), a = Math.random() * 6.28, r = .1 * (1 - t * .5) + Math.random() * .03; pos.push(Math.cos(a) * r, t * .58, Math.sin(a) * r); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const frost = new THREE.Points(fg, new THREE.PointsMaterial({ size: .045, map: SOFT, color: 0xfff6e6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(frost); g.userData.frost = frost;
    g.scale.setScalar(0.001); g.userData.max = scale;
    return g;
  }
  const top = makeBud(1.6); top.position.y = HEIGHT - .25; plant.add(top); buds.push(top);
  nodes.slice(4).forEach((n, i) => {
    [1, -1].forEach(side => {
      const b = makeBud(.75 + i * .08);
      b.position.set(side * .22, .05, 0); n.add(b); buds.push(b);
    });
  });

  /* ---------- DNA world ---------- */
  const dnaWorld = new THREE.Group(); dnaWorld.visible = false; scene.add(dnaWorld);
  (function () {
    const turns = 6, perTurn = 26, len = 14, R = 1.15;
    const sMat = (c, e) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 1.1, roughness: .3 });
    const a = sMat(0xf26a21, 0xb84a10), b = sMat(0x5b8ff0, 0x2e6bd8), r = new THREE.MeshStandardMaterial({ color: 0x78947a, emissive: 0x425e41, emissiveIntensity: .6 });
    const sg = new THREE.SphereGeometry(.12, 16, 12);
    const glowPts = [];
    for (let i = 0; i < turns * perTurn; i++) {
      const t = i / (turns * perTurn), ang = t * turns * Math.PI * 2, y = (t - .5) * len;
      const p1 = new THREE.Vector3(Math.cos(ang) * R, y, Math.sin(ang) * R);
      const p2 = new THREE.Vector3(Math.cos(ang + Math.PI) * R, y, Math.sin(ang + Math.PI) * R);
      const m1 = new THREE.Mesh(sg, a); m1.position.copy(p1); dnaWorld.add(m1);
      const m2 = new THREE.Mesh(sg, b); m2.position.copy(p2); dnaWorld.add(m2);
      glowPts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      if (i % 2 === 0) {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, R * 2, 6), r);
        rung.position.set(0, y, 0); rung.rotation.z = Math.PI / 2; rung.rotation.y = -ang; dnaWorld.add(rung);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(glowPts, 3));
    dnaWorld.add(new THREE.Points(g, new THREE.PointsMaterial({ size: .9, map: SOFT, color: 0xff9a55, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending })));
    // drifting dust
    const dust = [];
    for (let i = 0; i < 400; i++) dust.push((Math.random() - .5) * 16, (Math.random() - .5) * 16, (Math.random() - .5) * 10 - 3);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    dnaWorld.add(new THREE.Points(dg, new THREE.PointsMaterial({ size: .08, map: SOFT, color: 0x6b8e71, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })));
  })();

  // three r128 treats hex colours as linear: convert so colours render true
  const seen = new Set();
  scene.traverse(o => {
    const m = o.material; if (!m || seen.has(m)) return; seen.add(m);
    if (m.color) m.color.convertSRGBToLinear();
    if (m.emissive) m.emissive.convertSRGBToLinear();
    const c = o.geometry && o.geometry.attributes.color;
    if (c) { const tmp = new THREE.Color(); for (let i = 0; i < c.count; i++) { tmp.setRGB(c.getX(i), c.getY(i), c.getZ(i)).convertSRGBToLinear(); c.setXYZ(i, tmp.r, tmp.g, tmp.b); } }
  });
  renderer.setClearColor(0xf6f3e8, 0);
  scene.fog.color.convertSRGBToLinear();

  /* ---------- DOM bits ---------- */
  const caps = [...section.querySelectorAll('.gcap')].map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b }));
  const weekEl = document.getElementById('week'), stageEl = document.getElementById('stageName');
  const barEl = document.getElementById('growBar'), flash = section.querySelector('.grow__flash');
  const hud = section.querySelector('.grow__hud');
  const stageName = w => w === 0 ? 'Seed' : w <= 2 ? 'Seedling' : w <= 6 ? 'Vegetative' : w <= 11 ? 'Flowering' : 'Harvest';

  /* ---------- Sizing / visibility ---------- */
  let W = 1, H = 1, inView = false;
  function resize() { W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  new IntersectionObserver(es => { inView = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(section);

  let lastWeek = -1;
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    if (!inView) return;
    const r = section.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - H), 0, 1);

    /* captions */
    caps.forEach(c => {
      const fadeIn = range(p, c.a, c.a + .04), fadeOut = 1 - range(p, c.b - .04, c.b);
      const o = Math.min(fadeIn, fadeOut);
      c.el.style.opacity = o.toFixed(3);
      c.el.classList.toggle('is-on', o > .5);
      if (c.el.classList.contains('gcap--outline')) c.el.style.letterSpacing = lerp(.3, 0, ease(range(p, c.a, c.b))) + 'em';
    });

    /* growth timeline */
    const grow = ease(range(p, .12, .5));
    const bud = ease(range(p, .4, .62));
    const week = Math.round(range(p, .1, .66) * 12);
    if (week !== lastWeek) { weekEl.textContent = String(week).padStart(2, '0'); stageEl.textContent = stageName(week); lastWeek = week; }
    barEl.style.width = (range(p, .1, .66) * 100).toFixed(1) + '%';
    hud.style.opacity = (1 - range(p, .66, .7)).toFixed(2);

    const isDNA = p > .71;
    plantWorld.visible = !isDNA; dnaWorld.visible = isDNA;
    flash.style.opacity = (Math.max(0, 1 - Math.abs(p - .71) / .025)).toFixed(3);

    if (!isDNA) {
      // seed glow fades as the sprout breaks through
      seed.visible = grow < .25;
      seedGlow.material.opacity = (1 - range(p, .1, .2)) * (.6 + Math.sin(t * 2) * .2);
      seed.rotation.y = t * .4;

      stem.scale.set(lerp(.4, 1, grow), Math.max(.001, grow * HEIGHT), lerp(.4, 1, grow));
      nodes.forEach((n, i) => {
        const k = ease(clamp((grow - n.userData.at + .06) / .16, 0, 1));
        n.visible = k > 0.001;
        n.scale.setScalar(Math.max(.001, k));
        n.userData.leaves.forEach(({ arm, leaf }, j) => {
          arm.rotation.z = lerp(1.2, 0, k) + Math.sin(t * 1.1 + i + j) * .03;  // unfold
          leaf.children.forEach(f => { if (f.userData.ang !== undefined) f.rotation.z = -f.userData.ang * lerp(.1, 1, k); });
        });
      });
      buds.forEach((b, i) => {
        const k = clamp(bud * 1.15 - i * .015, 0, 1);
        b.scale.setScalar(Math.max(.001, b.userData.max * k));
        b.userData.frost.material.opacity = .4 + Math.sin(t * 3 + i) * .3;
      });
      plant.rotation.y = Math.sin(t * .2) * .08;

      // camera: low on the seed → rises & circles with the plant → pushes into the top bud
      const plantTop = .36 + Math.max(.6, grow * HEIGHT);
      const orbit = p * 4.2 + .6;
      let dist = lerp(2.4, 8.5, ease(range(p, .1, .45))) * (mobile ? 1.25 : 1);
      let camY = lerp(.9, plantTop * .62 + .6, ease(range(p, .1, .45)));
      let lookY = lerp(.42, plantTop * .55, ease(range(p, .1, .45)));
      const close = ease(range(p, .5, .68));
      const budPos = new THREE.Vector3(0, .36 + HEIGHT - .25 + .45, 0);
      dist = lerp(dist, 1.35, close); camY = lerp(camY, budPos.y + .25, close); lookY = lerp(lookY, budPos.y, close);
      camera.position.set(Math.cos(orbit) * dist, camY, Math.sin(orbit) * dist);
      camera.lookAt(0, lookY, 0);
      if (!mobile && range(p, .15, .5) > 0 && range(p, .15, .5) < 1) {
        // keep the plant right of the left-hand caption
        camera.setViewOffset(W, H, -W * .16 * Math.sin(Math.PI * range(p, .15, .5)), 0, W, H);
      } else camera.clearViewOffset();
    } else {
      camera.clearViewOffset();
      const k = range(p, .71, 1);
      dnaWorld.rotation.y = t * .35 + k * 3;
      dnaWorld.rotation.z = .5;
      dnaWorld.position.x = mobile ? 0 : -2.2;
      dnaWorld.position.y = mobile ? 2 : 0;
      camera.position.set(0, lerp(-3, 3, k), lerp(7, 9, k));
      camera.lookAt(dnaWorld.position.x * .6, dnaWorld.position.y * .5, 0);
    }
    renderer.render(scene, camera);
  }
  frame();
})();
