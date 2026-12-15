/* Home page: copy-email button and the hero planet (three.js r128, self-hosted). */
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const live = document.getElementById("live");
  document.getElementById("copy-email")?.addEventListener("click", async e => {
    const btn = e.currentTarget, text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); btn.textContent = "Copied"; if (live) live.textContent = "Email address copied"; }
    catch { btn.textContent = "Press and hold to copy"; }
    setTimeout(() => { btn.textContent = "Copy"; }, 2200);
  });
  // Hero 3D scene
  window.startScene = function () {
    const canvas = document.getElementById("scene");
    if (!canvas) return;
    if (!window.THREE) { document.getElementById("hero-fallback").hidden = false; canvas.remove(); return; }
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
    catch (e) { document.getElementById("hero-fallback").hidden = false; canvas.remove(); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, .1, 200);
    camera.position.set(0, 0, 14);

    // Lights
    scene.add(new THREE.AmbientLight(0x3a2d8a, .9));
    const key = new THREE.PointLight(0xfff1d6, 2.2, 60); key.position.set(-8, 6, 10); scene.add(key);
    const rim = new THREE.PointLight(0x3fe0c8, 1.6, 40); rim.position.set(8, -4, -4); scene.add(rim);
    const pinkL = new THREE.PointLight(0xff8fc8, 1.2, 40); pinkL.position.set(6, 6, 4); scene.add(pinkL);

    // Group that holds the system (positioned right on desktop)
    const sys = new THREE.Group(); scene.add(sys);

    // Planet with banded gradient texture
    const tex = (() => {
      const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, "#ffd36b"); grd.addColorStop(.3, "#ff9f4a"); grd.addColorStop(.55, "#e0567a"); grd.addColorStop(.8, "#7a3db8"); grd.addColorStop(1, "#2a1550");
      g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .08})`; const y = Math.random() * 256; g.fillRect(0, y, 512, 2 + Math.random() * 10); }
      const t = new THREE.CanvasTexture(c); return t;
    })();
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2.4, 64, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .1, emissive: 0x2a1040, emissiveIntensity: .4 }));
    sys.add(planet);

    // Glow
    const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); const r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, "rgba(255,181,71,.55)"); r.addColorStop(.5, "rgba(224,86,122,.18)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(11, 11, 1); sys.add(glow);

    // Ring
    const ringGeo = new THREE.RingGeometry(3.3, 4.9, 128);
    const ringTex = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 4; const g = c.getContext("2d"); const grd = g.createLinearGradient(0, 0, 256, 0); grd.addColorStop(0, "rgba(63,224,200,.0)"); grd.addColorStop(.15, "rgba(63,224,200,.6)"); grd.addColorStop(.5, "rgba(255,207,46,.45)"); grd.addColorStop(.8, "rgba(255,143,200,.5)"); grd.addColorStop(1, "rgba(255,143,200,0)"); g.fillStyle = grd; g.fillRect(0, 0, 256, 4); return new THREE.CanvasTexture(c); })();
    // map radial UVs
    const pos = ringGeo.attributes.position, uv = ringGeo.attributes.uv, v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v3.fromBufferAttribute(pos, i); uv.setXY(i, (v3.length() - 3.3) / 1.6, .5); }
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = Math.PI * .42; ring.rotation.y = -.25; sys.add(ring);

    // Orbiting moons (small -> bigger, echoing ScaleUp's growth)
    const moons = [
      { r: .22, d: 5.6, s: .55, c: 0x3fe0c8, tilt: .3 },
      { r: .34, d: 6.6, s: .38, c: 0xff8fc8, tilt: -.2 },
      { r: .5,  d: 7.8, s: .26, c: 0xffcf2e, tilt: .12 }
    ].map((m, i) => {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(m.r, 1), new THREE.MeshStandardMaterial({ color: m.c, roughness: .35, metalness: .2, emissive: m.c, emissiveIntensity: .25, flatShading: true }));
      const pivot = new THREE.Group(); pivot.rotation.x = m.tilt; pivot.add(mesh); sys.add(pivot);
      return { ...m, mesh, pivot, a: i * 2.1 };
    });

    // Floating crystals
    const crystals = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(.08 + Math.random() * .14), new THREE.MeshStandardMaterial({ color: [0x3fe0c8, 0xff8fc8, 0xffcf2e, 0xe8ecf7][i % 4], roughness: .3, flatShading: true }));
      const ang = Math.random() * Math.PI * 2, dist = 5 + Math.random() * 4;
      m.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist * .55, (Math.random() - .5) * 4);
      m.userData = { sp: .2 + Math.random() * .6, ph: Math.random() * 6 };
      sys.add(m); crystals.push(m);
    }

    // Stars
    const starGeo = new THREE.BufferGeometry(); const N = 1400, arr = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { arr[i * 3] = (Math.random() - .5) * 120; arr[i * 3 + 1] = (Math.random() - .5) * 70; arr[i * 3 + 2] = -10 - Math.random() * 60; }
    starGeo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe8ecf7, size: .12, transparent: true, opacity: .8, sizeAttenuation: true }));
    scene.add(stars);

    // Layout
    function layout() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      if (w > 860) { sys.position.set(5.4, 0, 0); sys.scale.setScalar(1); }
      else { sys.position.set(0, -3.2, 0); sys.scale.setScalar(.72); }
    }
    layout(); addEventListener("resize", layout);

    // Interaction: drag to spin + gentle mouse parallax
    let targetRX = 0, targetRY = 0, dragY = 0, dragging = false, lastX = 0, vel = 0, mx = 0, my = 0;
    canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointerup", () => { dragging = false; });
    canvas.addEventListener("pointermove", e => {
      if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * .006; dragY += vel; }
    });
    addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

        let visible = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);

    const clock = new THREE.Clock();
    function tick() {
      requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const t = clock.getElapsedTime();
      const speed = reduceMotion ? 0 : 1;
      if (!dragging) { vel *= .95; dragY += vel; }
      planet.rotation.y = t * .12 * speed + dragY;
      ring.rotation.z = t * .05 * speed;
      targetRX = my * .25; targetRY = mx * .35;
      sys.rotation.x += (targetRX - sys.rotation.x) * .05;
      sys.rotation.y += (targetRY + dragY * .15 - sys.rotation.y) * .05;
      moons.forEach(m => { const a = m.a + t * m.s * speed; m.mesh.position.set(Math.cos(a) * m.d, 0, Math.sin(a) * m.d); m.mesh.rotation.x = t * .8; m.mesh.rotation.y = t * .6; });
      crystals.forEach(c => { c.rotation.x = t * c.userData.sp; c.rotation.y = t * c.userData.sp * .8; c.position.y += Math.sin(t * c.userData.sp + c.userData.ph) * .002 * speed; });
      stars.rotation.y = t * .004 * speed;
      camera.position.x += (mx * .8 - camera.position.x) * .03; camera.position.y += (-my * .5 - camera.position.y) * .03; camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }
    tick();
  };
  if (document.readyState === "complete") window.startScene(); else addEventListener("load", () => window.startScene());
})();
