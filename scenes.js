// 6 AAA Art-Directed 3D Worlds for Doctor Strange Sling Ring Portal Game
// Powered by PBRKit procedural albedo/bump/roughness/emissive maps, atmospheric sky scattering,
// animated water/aurora/nebula shaders, volumetric god-rays, and PMREM HDR environment lighting!
(function () {
  function createAmbientParticles(opts) {
    const {
      count = 240,
      bounds = { x: 28, y: 15, z: 36 },
      offset = { x: 0, y: 7, z: -10 },
      color = 0xffcc66,
      size = 0.13,
      velY = 0.55,
      driftX = 0.3,
      seed = 42,
    } = opts;
    const rand = window.PBRKit.seededRandom(seed);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = offset.x + (rand() - 0.5) * bounds.x;
      pos[i * 3 + 1] = rand() * bounds.y;
      pos[i * 3 + 2] = offset.z + (rand() - 0.5) * bounds.z;
      phases[i] = rand() * Math.PI * 2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.userData = { bounds, offset, velY, driftX, phases, count };
    return points;
  }

  function stepAmbientParticles(points, dt, elapsed) {
    const { bounds, offset, velY, driftX, phases, count } = points.userData;
    const arr = points.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      arr[i3] += Math.sin(elapsed * 0.9 + phases[i]) * driftX * dt;
      arr[i3 + 1] += velY * dt;
      if (velY > 0 && arr[i3 + 1] > bounds.y) arr[i3 + 1] = 0.15;
      else if (velY < 0 && arr[i3 + 1] < 0) arr[i3 + 1] = bounds.y;
      if (arr[i3] > offset.x + bounds.x * 0.5) arr[i3] -= bounds.x;
      if (arr[i3] < offset.x - bounds.x * 0.5) arr[i3] += bounds.x;
    }
    points.geometry.attributes.position.needsUpdate = true;
  }

  function createMandalaFloorTexture() {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255, 190, 72, 0.72)';
    ctx.shadowColor = '#ff8c1a';
    ctx.shadowBlur = 12;
    [450, 425, 315, 210, 105].forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate((k * Math.PI) / 4);
      ctx.lineWidth = 3.5;
      ctx.strokeRect(-288, -288, 576, 576);
      ctx.restore();
    }
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ctx.lineWidth = i % 4 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 425, c + Math.sin(a) * 425);
      ctx.lineTo(c + Math.cos(a) * 450, c + Math.sin(a) * 450);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Helper: Build sculpted terrain with gentle center clearing so player & portal always sit cleanly on level ground
  function createSculptedTerrain(size, segs, heightFn, material) {
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Keep central arrival corridor flat so player walks smoothly
      const corridorDist = Math.max(0, Math.hypot(x * 1.15, (z + 4) * 0.52) - 5.5);
      const mask = Math.min(1, corridorDist / 8.0);
      const h = heightFn(x, z) * mask * mask;
      pos.setY(i, h);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  // =========================================================================
  // WORLD 1: 卡玛泰姬圣殿庭院 (Kamar-Taj Sanctum — AAA Himalayan Twilight)
  // =========================================================================
  function buildKamarTaj(renderer) {
    const kit = window.PBRKit;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x28181f, 0.018);

    const sunDir = new THREE.Vector3(0.32, 0.22, -0.92).normalize();
    const sky = kit.createAtmosphericSky({
      zenith: 0x10132b,
      horizon: 0x9c4534,
      ground: 0x1d1218,
      sunColor: 0xffb35c,
      sunDir,
      sunSize: 0.05,
      cloudColor: 0xffa878,
      cloudOpacity: 0.42,
      starsOpacity: 0.48,
    });
    scene.add(sky.mesh);
    if (renderer) scene.environment = kit.buildSceneEnvMap(renderer, 0x1c1e38, 0xb85838, 0x261518);

    scene.add(new THREE.HemisphereLight(0xffc387, 0x2d1e2b, 0.85));
    const sun = new THREE.DirectionalLight(0xffa452, 1.9);
    sun.position.copy(sunDir).multiplyScalar(42);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -26;
    sun.shadow.camera.right = sun.shadow.camera.top = 26;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    // Textured Rain-Damp Carved Flagstone Courtyard
    const stoneMaps = kit.createFlagstoneTextures(14, 14);
    const courtyardMat = new THREE.MeshStandardMaterial({
      map: stoneMaps.map,
      bumpMap: stoneMaps.bumpMap,
      bumpScale: 0.06,
      roughnessMap: stoneMaps.roughnessMap,
      roughness: 0.85,
      metalness: 0.12,
    });
    const courtyard = new THREE.Mesh(new THREE.CylinderGeometry(48, 48, 0.8, 48), courtyardMat);
    courtyard.position.y = -0.4;
    courtyard.receiveShadow = true;
    scene.add(courtyard);

    // Engraved Glowing Golden Mandala Courtyard Inlay
    const mandalaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 11.5),
      new THREE.MeshBasicMaterial({
        map: createMandalaFloorTexture(),
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mandalaMesh.rotation.x = -Math.PI / 2;
    mandalaMesh.position.set(0, 0.025, -4.2);
    scene.add(mandalaMesh);

    const crimsonLacquer = new THREE.MeshStandardMaterial({ color: 0x6e1a1b, roughness: 0.42, metalness: 0.14 });
    const darkCarvedStone = new THREE.MeshStandardMaterial({
      map: stoneMaps.map,
      bumpMap: stoneMaps.bumpMap,
      bumpScale: 0.05,
      color: 0x7a7178,
      roughness: 0.82,
    });
    const burnishedGold = new THREE.MeshStandardMaterial({ color: 0xe6ad45, roughness: 0.26, metalness: 0.86 });
    const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x262936, roughness: 0.55, metalness: 0.25 });

    // Ornate Colonnade + Flickering Bronze Fire Braziers
    const flames = [];
    const brazierLights = [];
    for (let side of [-1, 1]) {
      // Elevated colonnade walkway curb
      const curb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 24), darkCarvedStone);
      curb.position.set(side * 6.8, 0.21, -11);
      curb.receiveShadow = true;
      scene.add(curb);

      // Horizontal eaves beam linking pillars
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 22), crimsonLacquer);
      beam.position.set(side * 6.4, 5.75, -11);
      beam.castShadow = true;
      scene.add(beam);

      for (let i = 0; i < 4; i++) {
        const z = -1.8 - i * 5.6;
        const x = side * 6.4;

        const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.65, 1.35), darkCarvedStone);
        plinth.position.set(x, 0.72, z);
        plinth.castShadow = true;
        scene.add(plinth);

        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 4.9, 16), crimsonLacquer);
        col.position.set(x, 3.45, z);
        col.castShadow = true;
        scene.add(col);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.055, 10, 20), burnishedGold);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, 5.3, z);
        scene.add(ring);

        // Bronze Fire Brazier standing slightly inward
        if (i % 2 === 0) {
          const bx = x - side * 1.9;
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 1.15, 12), darkCarvedStone);
          stand.position.set(bx, 0.58, z);
          scene.add(stand);

          const bowl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.62, 0.34, 0.42, 14),
            burnishedGold
          );
          bowl.position.set(bx, 1.32, z);
          scene.add(bowl);

          const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.34, 0.85, 8),
            new THREE.MeshBasicMaterial({ color: 0xffb845, transparent: true, opacity: 0.92 })
          );
          flame.position.set(bx, 1.85, z);
          flame.userData = { baseY: 1.85, phase: i * 1.9 + side };
          scene.add(flame);
          flames.push(flame);

          if (i === 0) {
            const pLight = new THREE.PointLight(0xff8424, 2.2, 13);
            pLight.position.set(bx, 2.35, z);
            scene.add(pLight);
            brazierLights.push({ light: pLight, phase: side });
          }
        }
      }
    }

    // Grand Multi-Tiered Sanctum Temple Hall straight ahead (-Z)
    const sanctum = new THREE.Group();
    sanctum.position.set(0, 0, -24);

    // Tiered temple steps
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(12 - s * 0.9, 0.34, 4.6 - s * 0.7), darkCarvedStone);
      step.position.set(0, 0.17 + s * 0.34, 4.5 - s * 0.4);
      step.receiveShadow = true;
      sanctum.add(step);
    }

    const hallLower = new THREE.Mesh(new THREE.BoxGeometry(18, 7.6, 8.5), darkCarvedStone);
    hallLower.position.y = 4.2;
    hallLower.castShadow = true;
    hallLower.receiveShadow = true;
    sanctum.add(hallLower);

    // Ornate golden-framed sanctuary doorway
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 0.6), burnishedGold);
    doorFrame.position.set(0, 3.6, 4.25);
    sanctum.add(doorFrame);
    const doorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, 4.4),
      new THREE.MeshBasicMaterial({ color: 0xffa838 })
    );
    doorGlow.position.set(0, 3.5, 4.58);
    sanctum.add(doorGlow);

    // Tier 1 & Tier 2 Sweeping Himalayan Pagoda Roofs
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(14.5, 3.2, 4), slateRoofMat);
    roof1.rotation.y = Math.PI / 4;
    roof1.position.y = 9.4;
    roof1.castShadow = true;
    sanctum.add(roof1);

    const upperHall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.4, 6.2), crimsonLacquer);
    upperHall.position.y = 11.4;
    sanctum.add(upperHall);

    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(9.2, 3.0, 4), burnishedGold);
    roof2.rotation.y = Math.PI / 4;
    roof2.position.y = 15.0;
    sanctum.add(roof2);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.35, 3.2, 10), burnishedGold);
    spire.position.y = 17.6;
    sanctum.add(spire);

    // Iconic Sanctum Sanctorum Glowing Seal Window
    const sealOuter = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.14, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd269 })
    );
    sealOuter.position.set(0, 11.5, 3.25);
    sanctum.add(sealOuter);
    const sealInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xff9a28 })
    );
    sealInner.position.set(0, 11.5, 3.28);
    sanctum.add(sealInner);
    scene.add(sanctum);

    // Volumetric Golden Sunset God-Ray Shafts slanting across the courtyard!
    for (let i = 0; i < 3; i++) {
      const ray = kit.createGodRayShaft(0xffb86b, 1.8, 7.2, 30, 0.075);
      ray.position.set(-7 + i * 7, 11, -13 - i * 3);
      ray.rotation.z = -0.35;
      ray.rotation.x = 0.25;
      scene.add(ray);
    }

    // Distant Layered Snow-Capped Himalayan Peaks
    const mtnMat = new THREE.MeshStandardMaterial({ color: 0x2b2438, roughness: 0.92, flatShading: true });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xd9b8b4, roughness: 0.8, flatShading: true });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 64 + (i % 3) * 12;
      const h = 24 + (i % 4) * 9;
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(18, h, 6), mtnMat);
      mtn.position.set(Math.cos(a) * r, h * 0.42, Math.sin(a) * r);
      scene.add(mtn);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(7.2, h * 0.36, 6), snowCapMat);
      cap.position.set(Math.cos(a) * r, h * 0.74, Math.sin(a) * r);
      scene.add(cap);
    }

    // AAA Sanctuary Sky Halo Rings & Drifting Golden Incense Mist!
    const sanctumHalo = kit.createCelestialRingMesh(9.5, 11.4, '#ffcf68', '#ff6e00');
    sanctumHalo.position.set(0, 14.5, -18);
    sanctumHalo.rotation.x = Math.PI * 0.42;
    scene.add(sanctumHalo);

    const sanctumHalo2 = kit.createCelestialRingMesh(6.2, 7.2, '#ffe8a8', '#ff9918');
    sanctumHalo2.position.set(0, 14.5, -18);
    sanctumHalo2.rotation.x = Math.PI * 0.56;
    scene.add(sanctumHalo2);

    const ktMist = kit.createGroundMistLayer(0xffb866, 78, 0.22);
    scene.add(ktMist.mesh);

    // AAA Studio Upgrades: Lazy-loaded so player character & webcam get 100% priority on boot!
    const ktMixers = [];
    const ktBirds = [];
    let ktDragon = null;
    let ktHeavyLoaded = false;
    function loadHeavyAssets() {
      if (ktHeavyLoaded) return;
      ktHeavyLoaded = true;
      kit.applyRealHDRI(renderer, scene, 'assets/env/blouberg_sunrise_2_1k.hdr', { setBackground: true, hideMesh: sky.mesh, delayMs: 80 });
      const gltfLoaderKT = kit.getGLTFLoader();
      if (gltfLoaderKT) {
        // 3 Animated Soaring Birds (tiny 75 KB — load first!)
        gltfLoaderKT.load('assets/models/Flamingo.glb', (gltf) => {
          for (let i = 0; i < 3; i++) {
            const bird = i === 0 ? gltf.scene : gltf.scene.clone(true);
            bird.scale.setScalar(0.032);
            const mixer = new THREE.AnimationMixer(bird);
            if (gltf.animations && gltf.animations[0]) {
              const act = mixer.clipAction(gltf.animations[0]);
              act.time = i * 0.45;
              act.play();
            }
            bird.userData = { rad: 12 + i * 3.5, speed: 0.35 + i * 0.08, y: 11 + i * 2.2, phase: i * 2.1 };
            scene.add(bird);
            ktMixers.push(mixer);
            ktBirds.push(bird);
          }
        });
        // Sculpted Guardian Dragon floating in golden sanctum light (MeshStandardMaterial -> 0 stutter!)
        gltfLoaderKT.load('assets/models/DragonSculpt.glb', (gltf) => {
          const drg = gltf.scene;
          const jadeGoldMat = new THREE.MeshStandardMaterial({
            color: 0xffd268,
            emissive: new THREE.Color(0x6b3200),
            emissiveIntensity: 0.28,
            roughness: 0.22,
            metalness: 0.78,
            envMapIntensity: 1.6,
          });
          drg.traverse((o) => {
            if (o.isMesh) {
              o.material = jadeGoldMat;
              o.frustumCulled = false;
            }
          });
          drg.scale.setScalar(2.6);
          drg.position.set(0, 7.2, -18.5);
          scene.add(drg);
          ktDragon = drg;
        });
      }
    }

    const embers = createAmbientParticles({ count: 240, color: 0xffb347, size: 0.11, velY: 0.58, driftX: 0.32, seed: 11 });
    scene.add(embers);

    return {
      id: 'kamar-taj',
      name: '卡玛泰姬圣殿',
      subtitle: 'Kamar-Taj Sanctum · 喜马拉雅秘法圣地',
      icon: '☸',
      accent: '#ffaa2b',
      scene,
      loadHeavyAssets,
      update(dt, elapsed) {
        sky.uniforms.uTime.value = elapsed;
        ktMist.uniforms.uTime.value = elapsed;
        sanctumHalo.rotation.z = elapsed * 0.14;
        sanctumHalo2.rotation.z = -elapsed * 0.22;
        if (ktDragon) {
          ktDragon.rotation.y = elapsed * 0.26;
          ktDragon.position.y = 7.2 + Math.sin(elapsed * 1.4) * 0.45;
        }
        ktMixers.forEach((m) => m.update(dt));
        ktBirds.forEach((b) => {
          const a = elapsed * b.userData.speed + b.userData.phase;
          b.position.set(Math.cos(a) * b.userData.rad, b.userData.y + Math.sin(a * 2) * 0.6, Math.sin(a) * b.userData.rad - 12);
          b.rotation.y = -a;
        });
        mandalaMesh.rotation.z = elapsed * 0.1;
        sealOuter.rotation.z = -elapsed * 0.22;
        sealInner.rotation.z = elapsed * 0.38;
        flames.forEach((f) => {
          const s = 0.88 + Math.sin(elapsed * 14 + f.userData.phase) * 0.16;
          f.scale.set(0.95, s, 0.95);
        });
        brazierLights.forEach((b) => {
          b.light.intensity = 2.1 + Math.sin(elapsed * 16 + b.phase) * 0.35;
        });
        stepAmbientParticles(embers, dt, elapsed);
      },
    };
  }

  // =========================================================================
  // WORLD 2: 赛博霓虹都市 (Neo-Metropolis 2099 — AAA Wet Blade-Runner Rain City)
  // =========================================================================
  function buildCyberpunk(renderer) {
    const kit = window.PBRKit;
    const rand = kit.seededRandom(2099);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x09061a, 0.022);

    const moonDir = new THREE.Vector3(-0.35, 0.42, -0.84).normalize();
    const sky = kit.createAtmosphericSky({
      zenith: 0x040310,
      horizon: 0x2a0f45,
      ground: 0x060410,
      sunColor: 0xff3ca8,
      sunDir: moonDir,
      sunSize: 0.06,
      cloudColor: 0x451a6e,
      cloudOpacity: 0.55,
      starsOpacity: 0.4,
    });
    scene.add(sky.mesh);
    if (renderer) scene.environment = kit.buildSceneEnvMap(renderer, 0x0a1030, 0x7a1e88, 0x05283a);

    scene.add(new THREE.HemisphereLight(0x45e0ff, 0x2b083b, 0.95));
    const keyNeon = new THREE.DirectionalLight(0xff42b8, 1.55);
    keyNeon.position.set(-18, 28, -22);
    scene.add(keyNeon);
    // Keep exact same light count (1 Hemi + 1 Dir + 2 Point) across ALL 6 scenes so switching worlds causes ZERO shader recompilation!
    const cyanPt = new THREE.PointLight(0x00eeff, 2.2, 36);
    cyanPt.position.set(10, 10, -14);
    scene.add(cyanPt);
    const pinkPt = new THREE.PointLight(0xff2a9d, 2.0, 36);
    pinkPt.position.set(-10, 8, -24);
    scene.add(pinkPt);

    // Rain-Slicked Wet Asphalt Boulevard with Specular Puddles!
    const asphalt = kit.createWetAsphaltTextures(16, 16);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshStandardMaterial({
        map: asphalt.map,
        roughnessMap: asphalt.roughnessMap,
        roughness: 0.9,
        metalness: 0.55,
      })
    );
    road.rotation.x = -Math.PI / 2;
    scene.add(road);

    // Subtle illuminated cyber road lanes + glowing crosswalk strips
    const cyanLane = new THREE.MeshBasicMaterial({ color: 0x00f6ff });
    const pinkLane = new THREE.MeshBasicMaterial({ color: 0xff2a9d });
    for (let i = 0; i < 18; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 1.7), cyanLane);
      strip.position.set(0, 0.02, 10 - i * 3.6);
      scene.add(strip);
    }
    for (let side of [-1, 1]) {
      const curbGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 80), side < 0 ? cyanLane : pinkLane);
      curbGlow.position.set(side * 5.2, 0.04, -22);
      scene.add(curbGlow);
    }

    // Skyscraper Lit-Window Facade Materials (3 distinct color palettes!)
    const winTexA = kit.createSkyscraperWindowTextures(101, '#00f0ff');
    const winTexB = kit.createSkyscraperWindowTextures(202, '#ff3ca8');
    const winTexC = kit.createSkyscraperWindowTextures(303, '#ffb84d');
    const towerMats = [winTexA, winTexB, winTexC].map(
      (t) =>
        new THREE.MeshStandardMaterial({
          map: t.map,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: t.emissiveMap,
          emissiveIntensity: 0.95,
          roughness: 0.35,
          metalness: 0.65,
        })
    );
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x151828, roughness: 0.4, metalness: 0.8 });

    // Dense Layered AAA Cyber Skyline + Holographic Billboards + Rooftop Beacons
    const beacons = [];
    const holoSigns = [];
    const neonColors = ['#00f5ff', '#ff2a9d', '#ffb800', '#8f5cff'];

    for (let i = 0; i < 48; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const x = side * (7.2 + (row % 3) * 5.8 + rand() * 1.8);
      const z = 12 - row * 3.2 + (rand() - 0.5) * 2.0;
      const w = 3.2 + rand() * 3.6;
      const d = 3.2 + rand() * 3.6;
      const h = 14 + rand() * 32;

      const mat = towerMats[i % towerMats.length];
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      b.position.set(x, h / 2, z);
      scene.add(b);

      // Rooftop mechanical crown & spire antenna
      const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 1.4, d * 0.65), darkMetal);
      crown.position.set(x, h + 0.7, z);
      scene.add(crown);

      if (h > 26) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, 6, 6), darkMetal);
        spire.position.set(x, h + 4.4, z);
        scene.add(spire);
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff2442 })
        );
        beacon.position.set(x, h + 7.4, z);
        beacon.userData = { phase: rand() * Math.PI * 2 };
        scene.add(beacon);
        beacons.push(beacon);
      }

      // Floating Glowing Holographic Billboards overhanging the street!
      if (row % 3 === 0 && Math.abs(x) < 12) {
        const c1 = neonColors[i % neonColors.length];
        const c2 = neonColors[(i + 1) % neonColors.length];
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(3.8, 1.9),
          kit.createHoloBillboardMaterial(c1, c2, i)
        );
        sign.position.set(x - side * (w * 0.5 + 1.8), 6.5 + rand() * 8, z);
        sign.rotation.y = side * -0.45;
        sign.userData = { baseY: sign.position.y, phase: rand() * Math.PI * 2 };
        scene.add(sign);
        holoSigns.push(sign);
      }
    }

    // Elevated Cyber Sky-Bridge Arch spanning the avenue
    const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(16, 1.3, 2.4), darkMetal);
    skyBridge.position.set(0, 10.5, -20);
    scene.add(skyBridge);
    const bridgeStrip = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.16, 2.52), cyanLane);
    bridgeStrip.position.set(0, 10.0, -20);
    scene.add(bridgeStrip);

    // Iconic Center Mega-Arcology Citadel & Rotating Dual Hologram Core straight ahead
    const megaTower = new THREE.Mesh(new THREE.BoxGeometry(11, 52, 11), towerMats[0]);
    megaTower.position.set(0, 26, -50);
    scene.add(megaTower);

    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.22, 14, 64),
      new THREE.MeshBasicMaterial({ color: 0x00f7ff })
    );
    holoRing.position.set(0, 16, -40);
    scene.add(holoRing);

    const holoRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.14, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0xff2a9d })
    );
    holoRing2.position.set(0, 16, -40);
    scene.add(holoRing2);

    // Volumetric Neon Streetlight Haze Cones
    for (let z of [-6, -18, -30]) {
      const ray = kit.createGodRayShaft(z % 12 === 0 ? 0x00e5ff : 0xff2a9d, 0.6, 4.2, 16, 0.08);
      ray.position.set(z === -18 ? 4.8 : -4.8, 7.5, z);
      scene.add(ray);
    }

    // Flying Hovercar Traffic Streams
    const cars = [];
    for (let i = 0; i < 24; i++) {
      const goingAway = i % 2 === 0;
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.14, 2.8),
        new THREE.MeshBasicMaterial({ color: goingAway ? 0xff2a6d : 0x00f6ff })
      );
      car.position.set((rand() - 0.5) * 14, 3.8 + rand() * 16, -52 + rand() * 68);
      car.userData = { speed: (goingAway ? -1 : 1) * (12 + rand() * 16) };
      scene.add(car);
      cars.push(car);
    }

    // AAA Cyberpunk Elevated Monorail Skybridge + Giant Holographic Sky Halo + Wet Neon Fog!
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x161b2e, roughness: 0.35, metalness: 0.78 });
    const skybridge = new THREE.Mesh(new THREE.BoxGeometry(44, 0.9, 3.2), bridgeMat);
    skybridge.position.set(0, 10.5, -24);
    scene.add(skybridge);
    const bridgeRail = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.18, 3.4),
      new THREE.MeshBasicMaterial({ color: 0x00f6ff })
    );
    bridgeRail.position.set(0, 11.05, -24);
    scene.add(bridgeRail);

    const monoTrain = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 1.1, 1.3),
      new THREE.MeshBasicMaterial({ color: 0xff2a88 })
    );
    monoTrain.position.set(-22, 11.7, -24);
    scene.add(monoTrain);

    const cyberHalo = kit.createCelestialRingMesh(8.2, 9.8, '#00f6ff', '#ff2a88');
    cyberHalo.position.set(0, 19.5, -36);
    scene.add(cyberHalo);

    const cyberMist = kit.createGroundMistLayer(0x1488cc, 84, 0.24);
    scene.add(cyberMist.mesh);

    // Lazy-loaded when visiting or opening a portal to Cyberpunk!
    let tokyoMixer = null;
    let cpHeavyLoaded = false;
    function loadHeavyAssets() {
      if (cpHeavyLoaded) return;
      cpHeavyLoaded = true;
      kit.applyRealHDRI(renderer, scene, 'assets/env/pedestrian_overpass_1k.hdr', { setBackground: true, hideMesh: sky.mesh, delayMs: 80 });
      const gltfLoaderCP = kit.getGLTFLoader();
      if (gltfLoaderCP) {
        gltfLoaderCP.load('assets/models/LittlestTokyo.glb', (gltf) => {
          const tokyo = gltf.scene;
          tokyo.scale.setScalar(0.036);
          tokyo.position.set(0, 7.6, -17.5);
          tokyo.rotation.y = -Math.PI * 0.22;
          tokyo.traverse((o) => {
            if (o.isMesh && o.material && o.material.envMapIntensity !== undefined) {
              o.material.envMapIntensity = 1.25;
            }
          });
          scene.add(tokyo);
          if (gltf.animations && gltf.animations[0]) {
            tokyoMixer = new THREE.AnimationMixer(tokyo);
            tokyoMixer.clipAction(gltf.animations[0]).play();
          }
        });
      }
    }

    const neonRain = createAmbientParticles({ count: 340, color: 0x8beeff, size: 0.09, velY: -7.8, driftX: 0.12, seed: 22 });
    scene.add(neonRain);

    return {
      id: 'cyberpunk',
      name: '赛博霓虹都市',
      subtitle: 'Neo-Metropolis 2099 · 湿润雨夜浮空城',
      icon: '⚡',
      accent: '#00f5ff',
      scene,
      loadHeavyAssets,
      update(dt, elapsed) {
        sky.uniforms.uTime.value = elapsed;
        cyberMist.uniforms.uTime.value = elapsed;
        if (tokyoMixer) tokyoMixer.update(dt);
        cyberHalo.rotation.z = elapsed * 0.28;
        monoTrain.position.x = ((elapsed * 16 + 24) % 52) - 26;
        holoRing.rotation.z = elapsed * 0.5;
        holoRing.rotation.y = Math.sin(elapsed * 0.65) * 0.35;
        holoRing2.rotation.z = -elapsed * 0.82;
        holoRing2.rotation.x = Math.cos(elapsed * 0.55) * 0.42;
        beacons.forEach((b) => {
          b.visible = Math.sin(elapsed * 4.5 + b.userData.phase) > 0.1;
        });
        holoSigns.forEach((s) => {
          s.position.y = s.userData.baseY + Math.sin(elapsed * 1.8 + s.userData.phase) * 0.28;
        });
        cars.forEach((c) => {
          c.position.z += c.userData.speed * dt;
          if (c.position.z < -54) c.position.z = 16;
          if (c.position.z > 16) c.position.z = -54;
        });
        stepAmbientParticles(neonRain, dt, elapsed);
      },
    };
  }

  // =========================================================================
  // WORLD 3: 极光雪山冰原 (Aurora Frozen Peaks — AAA Nordic Glacial Valley)
  // =========================================================================
  function buildAuroraPeaks(renderer) {
    const kit = window.PBRKit;
    const rand = kit.seededRandom(303);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x091829, 0.015);

    const moonDir = new THREE.Vector3(0.45, 0.46, -0.76).normalize();
    const sky = kit.createAtmosphericSky({
      zenith: 0x020814,
      horizon: 0x11364f,
      ground: 0x06101c,
      sunColor: 0xc2f5ff,
      sunDir: moonDir,
      sunSize: 0.032,
      cloudColor: 0x1e5c6b,
      cloudOpacity: 0.25,
      starsOpacity: 0.95,
    });
    scene.add(sky.mesh);
    if (renderer) scene.environment = kit.buildSceneEnvMap(renderer, 0x07243b, 0x2cf2b0, 0x122638);

    scene.add(new THREE.HemisphereLight(0x8ffae0, 0x16293d, 0.85));
    const moonLight = new THREE.DirectionalLight(0xb8f3ff, 1.45);
    moonLight.position.copy(moonDir).multiplyScalar(42);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = moonLight.shadow.camera.bottom = -28;
    moonLight.shadow.camera.right = moonLight.shadow.camera.top = 28;
    scene.add(moonLight);

    // Sculpted Wind-Swept Snow Terrain with Sparkle Bump Map!
    const snowMaps = kit.createSnowTextures(18, 18);
    const snowMat = new THREE.MeshStandardMaterial({
      map: snowMaps.map,
      bumpMap: snowMaps.bumpMap,
      bumpScale: 0.08,
      roughness: 0.72,
      metalness: 0.06,
    });
    const terrain = createSculptedTerrain(
      140,
      64,
      (x, z) => Math.sin(x * 0.08) * Math.cos(z * 0.07) * 3.8 + Math.sin(x * 0.19 + z * 0.15) * 1.4,
      snowMat
    );
    scene.add(terrain);

    // Mirror-Reflective Glacial Lake Reflecting the Emerald Aurora!
    const lake = kit.createWaterSurface(26, 18, 0x0a2e42, 0x3ef7c4, moonDir);
    lake.mesh.position.set(0, 0.06, -17);
    scene.add(lake.mesh);

    // Multi-Curtain Volumetric Aurora Borealis Shaders (Emerald + Violet + Cyan!)
    const auroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.09 + uTime * 0.75) * 4.5 + cos(p.x * 0.21 - uTime * 0.5) * 1.8;
          p.y += cos(p.x * 0.07 - uTime * 0.45) * 1.6;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float curtain1 = pow(sin(vUv.x * 22.0 + uTime * 1.3) * 0.5 + 0.5, 2.0);
          float curtain2 = pow(sin(vUv.x * 13.0 - uTime * 0.9 + vUv.y * 2.5) * 0.5 + 0.5, 1.6);
          float vFade = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.22, 1.0, vUv.y));
          float sFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
          vec3 green = vec3(0.08, 0.98, 0.62);
          vec3 cyan  = vec3(0.14, 0.75, 1.00);
          vec3 violet = vec3(0.58, 0.24, 0.95);
          vec3 col = mix(green, cyan, smoothstep(0.15, 0.55, vUv.y));
          col = mix(col, violet, smoothstep(0.5, 0.92, vUv.y));
          float alpha = vFade * sFade * (0.28 + 0.65 * (curtain1 * 0.6 + curtain2 * 0.4));
          gl_FragColor = vec4(col, alpha * 0.85);
        }
      `,
    });
    const auroraSpecs = [
      { pos: [0, 24, -44], rotY: 0.05, w: 96, h: 22 },
      { pos: [-12, 30, -56], rotY: 0.24, w: 88, h: 18 },
      { pos: [14, 21, -36], rotY: -0.2, w: 72, h: 16 },
    ];
    auroraSpecs.forEach((s) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h, 56, 12), auroraMat);
      m.position.set(...s.pos);
      m.rotation.y = s.rotY;
      scene.add(m);
    });

    // Translucent Glowing Glacier Ice Arch framing the frozen lake (fast StandardMaterial = zero compile hitch!)
    const glacierMat = new THREE.MeshStandardMaterial({
      color: 0x7ef2ff,
      emissive: 0x0b4b63,
      emissiveIntensity: 0.5,
      roughness: 0.14,
      metalness: 0.25,
      flatShading: true,
    });
    const crystals = [];
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (5.2 + rand() * 11);
      const z = -4 - rand() * 28;
      const ch = 2.0 + rand() * 3.8;
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), glacierMat);
      c.scale.set(0.72, ch, 0.72);
      c.position.set(x, ch * 0.55, z);
      c.rotation.z = (rand() - 0.5) * 0.4;
      scene.add(c);
      crystals.push(c);
    }

    // Cozy Warm Glowing Nordic Cabin on the Lakeside (gorgeous warm/cool AAA color contrast!)
    const cabin = new THREE.Group();
    cabin.position.set(-10.5, 0.2, -16);
    cabin.rotation.y = 0.52;
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x4a2f22, roughness: 0.88 });
    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 3.6), timberMat);
    cabinBody.position.y = 1.4;
    cabinBody.castShadow = true;
    cabin.add(cabinBody);
    const cabinRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.0, 4), snowMat);
    cabinRoof.rotation.y = Math.PI / 4;
    cabinRoof.position.y = 3.7;
    cabin.add(cabinRoof);
    const winGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.9),
      new THREE.MeshBasicMaterial({ color: 0xffc668 })
    );
    winGlow.position.set(0, 1.5, 1.82);
    cabin.add(winGlow);
    const cabinLight = new THREE.PointLight(0xffa43b, 2.5, 16);
    cabinLight.position.set(0, 1.8, 2.6);
    cabin.add(cabinLight);
    scene.add(cabin);
    // Match universal light budget (2 PointLights per world -> 0ms shader recompile on portal traversal!)
    const auroraBounce = new THREE.PointLight(0x3cf5b5, 1.4, 34);
    auroraBounce.position.set(8, 9, -16);
    scene.add(auroraBounce);

    // Towering Faceted Alpine Mountain Range
    const graniteMat = new THREE.MeshStandardMaterial({ color: 0x2b4159, flatShading: true, roughness: 0.88 });
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2;
      const dist = 36 + rand() * 28;
      const h = 16 + rand() * 24;
      const r = 9 + rand() * 8;
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), graniteMat);
      m.position.set(Math.cos(angle) * dist, h * 0.44, Math.sin(angle) * dist - 10);
      m.rotation.y = rand() * Math.PI;
      scene.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.56, h * 0.52, 6), snowMat);
      cap.position.set(m.position.x, h * 0.72, m.position.z);
      cap.rotation.y = m.rotation.y;
      scene.add(cap);
    }

    // Layered Snow-Laden Nordic Pine Trees
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x164247, flatShading: true, roughness: 0.85 });
    for (let i = 0; i < 28; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (7 + rand() * 18);
      const z = 8 - rand() * 38;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.3, 6), timberMat);
      trunk.position.y = 0.65;
      tree.add(trunk);
      for (let tier = 0; tier < 3; tier++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(1.5 - tier * 0.32, 2.1, 7), tier === 2 ? snowMat : pineMat);
        c.position.y = 1.8 + tier * 1.15;
        c.castShadow = true;
        tree.add(c);
      }
      tree.position.set(x, 0, z);
      scene.add(tree);
    }

    // AAA Crystalline Ice Cathedral Arch & Drifting Polar Glacial Mist!
    const iceArchMat = new THREE.MeshStandardMaterial({
      color: 0xaef6ff,
      emissive: 0x16688a,
      emissiveIntensity: 0.42,
      roughness: 0.16,
      metalness: 0.18,
      flatShading: true,
    });
    const iceArch = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.35, 7, 22, Math.PI), iceArchMat);
    iceArch.position.set(0, 0.5, -24);
    scene.add(iceArch);

    const auroraMist = kit.createGroundMistLayer(0x52f2d2, 86, 0.20);
    scene.add(auroraMist.mesh);

    // Lazy-loaded when visiting or opening a portal to Aurora!
    let auHeavyLoaded = false;
    function loadHeavyAssets() {
      if (auHeavyLoaded) return;
      auHeavyLoaded = true;
      kit.applyRealHDRI(renderer, scene, 'assets/env/moonless_golf_1k.hdr', { setBackground: false, delayMs: 80 });
    }

    const snow = createAmbientParticles({ count: 340, color: 0xf0fbff, size: 0.13, velY: -1.15, driftX: 0.5, seed: 33 });
    scene.add(snow);

    return {
      id: 'aurora',
      name: '极光雪山冰原',
      subtitle: 'Aurora Frozen Peaks · 极地翡翠冰湖',
      icon: '❄',
      accent: '#3cf5b5',
      scene,
      loadHeavyAssets,
      update(dt, elapsed) {
        sky.uniforms.uTime.value = elapsed;
        auroraMist.uniforms.uTime.value = elapsed;
        lake.uniforms.uTime.value = elapsed;
        auroraMat.uniforms.uTime.value = elapsed;
        crystals.forEach((c, idx) => {
          c.rotation.y = elapsed * 0.25 + idx;
        });
        stepAmbientParticles(snow, dt, elapsed);
      },
    };
  }

  // =========================================================================
  // WORLD 4: 火星红岩峡谷 (Mars Crimson Canyon — AAA Sci-Fi Colony Outpost)
  // =========================================================================
  function buildMarsCanyon(renderer) {
    const kit = window.PBRKit;
    const rand = kit.seededRandom(404);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x632818, 0.017);

    const sunDir = new THREE.Vector3(-0.38, 0.28, -0.88).normalize();
    const sky = kit.createAtmosphericSky({
      zenith: 0x301210,
      horizon: 0xd96e3b,
      ground: 0x4f1f12,
      sunColor: 0xffd19e,
      sunDir,
      sunSize: 0.04,
      cloudColor: 0xe68854,
      cloudOpacity: 0.32,
      starsOpacity: 0.18,
    });
    scene.add(sky.mesh);
    if (renderer) scene.environment = kit.buildSceneEnvMap(renderer, 0x451a12, 0xe07a42, 0x5c2414);

    scene.add(new THREE.HemisphereLight(0xffbd87, 0x42180c, 0.9));
    const sun = new THREE.DirectionalLight(0xffc387, 1.95);
    sun.position.copy(sunDir).multiplyScalar(48);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -28;
    sun.shadow.camera.right = sun.shadow.camera.top = 28;
    scene.add(sun);

    // Sculpted Stratified Martian Canyon Valley Floor
    const marsMaps = kit.createMarsRockTextures(16, 16);
    const marsGroundMat = new THREE.MeshStandardMaterial({
      map: marsMaps.map,
      bumpMap: marsMaps.bumpMap,
      bumpScale: 0.14,
      roughness: 0.92,
      metalness: 0.04,
    });
    const terrain = createSculptedTerrain(
      150,
      64,
      (x, z) => Math.abs(Math.sin(x * 0.065) * Math.cos(z * 0.055)) * 4.5 + Math.sin(x * 0.22) * 0.8,
      marsGroundMat
    );
    scene.add(terrain);

    // Stratified Red-Rock Mesas & Towering Natural Canyon Arch framing the sky!
    const mesaMat = new THREE.MeshStandardMaterial({
      map: marsMaps.map,
      bumpMap: marsMaps.bumpMap,
      bumpScale: 0.18,
      roughness: 0.9,
      flatShading: true,
    });
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (8 + rand() * 26);
      const z = 10 - rand() * 52;
      const topR = 2.0 + rand() * 4.2;
      const botR = topR * (1.35 + rand() * 0.35);
      const h = 5 + rand() * 16;
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, h, 7), mesaMat);
      mesa.position.set(x, h / 2, z);
      mesa.rotation.y = rand() * Math.PI;
      mesa.castShadow = true;
      scene.add(mesa);
    }

    // Monumental Natural Martian Rock Arch behind the outpost
    const arch = new THREE.Mesh(new THREE.TorusGeometry(18, 2.6, 8, 20, Math.PI), mesaMat);
    arch.position.set(0, 1.5, -36);
    scene.add(arch);

    // Giant Cratered Phobos & Deimos Moons
    const moonMat = new THREE.MeshStandardMaterial({ color: 0xd9c2b0, roughness: 0.92, flatShading: true });
    const moon1 = new THREE.Mesh(new THREE.IcosahedronGeometry(3.8, 2), moonMat);
    moon1.position.set(18, 26, -56);
    scene.add(moon1);
    const moon2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), moonMat);
    moon2.position.set(27, 21, -48);
    scene.add(moon2);

    // AAA Sci-Fi Geodesic Martian Bio-Dome Outpost with Glowing Interior Hydroponic Garden!
    const baseGroup = new THREE.Group();
    baseGroup.position.set(0, 0, -18);

    const hullMat = new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.36, metalness: 0.55 });
    const darkTrim = new THREE.MeshStandardMaterial({ color: 0x2c333f, roughness: 0.45, metalness: 0.72 });
    const glassDomeMat = new THREE.MeshStandardMaterial({
      color: 0xaef0ff,
      emissive: 0x0b3545,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.38,
    });

    const foundation = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.4, 1.1, 20), hullMat);
    foundation.position.y = 0.55;
    foundation.castShadow = true;
    baseGroup.add(foundation);

    const glassDome = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      glassDomeMat
    );
    glassDome.position.y = 0.8;
    baseGroup.add(glassDome);

    // Geodesic steel wireframe ribs over glass dome
    const domeCage = new THREE.Mesh(
      new THREE.SphereGeometry(5.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshBasicMaterial({ color: 0xb8c4d4, wireframe: true, transparent: true, opacity: 0.45 })
    );
    domeCage.position.y = 0.8;
    baseGroup.add(domeCage);

    // Lush glowing green hydroponic trees INSIDE the bio-dome!
    const bioGreen = new THREE.MeshStandardMaterial({ color: 0x35c969, emissive: 0x0c421e, roughness: 0.65 });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + (k % 2) * 0.35, 1), bioGreen);
      plant.position.set(Math.cos(a) * 2.1, 2.2, Math.sin(a) * 2.1);
      baseGroup.add(plant);
    }
    const bioLight = new THREE.PointLight(0x88ffd6, 2.4, 16);
    bioLight.position.set(0, 3.8, 0);
    baseGroup.add(bioLight);
    const marsSunBounce = new THREE.PointLight(0xff8c48, 1.4, 32);
    marsSunBounce.position.set(-8, 6, 6);
    baseGroup.add(marsSunBounce);

    // Pressurized Airlock Tunnel facing player
    const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3.8, 12), hullMat);
    tunnel.rotation.x = Math.PI / 2;
    tunnel.position.set(0, 1.8, 6.4);
    baseGroup.add(tunnel);
    const doorStrip = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff })
    );
    doorStrip.position.set(0, 1.8, 8.35);
    baseGroup.add(doorStrip);

    // Solar Panel Array flanking the outpost
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x102854, roughness: 0.16, metalness: 0.85 });
    for (let s of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 2.4), solarMat);
      panel.position.set(s * 9.5, 1.8, 1.5);
      panel.rotation.x = 0.42;
      panel.castShadow = true;
      baseGroup.add(panel);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.8, 8), darkTrim);
      post.position.set(s * 9.5, 0.9, 1.5);
      baseGroup.add(post);
    }

    // Rotating Comms Radar
    const radarGroup = new THREE.Group();
    radarGroup.position.set(5.4, 2.6, 3.4);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.62, 16, 1, true), hullMat);
    dish.rotation.x = Math.PI * 0.35;
    radarGroup.add(dish);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: 0x4af0ff }));
    beacon.position.y = 0.5;
    radarGroup.add(beacon);
    baseGroup.add(radarGroup);
    scene.add(baseGroup);

    // Volumetric Dusty Martian Sunbeams
    for (let i = 0; i < 2; i++) {
      const ray = kit.createGodRayShaft(0xffb078, 2.4, 9.0, 34, 0.075);
      ray.position.set(-8 + i * 16, 12, -22);
      ray.rotation.z = 0.38;
      scene.add(ray);
    }

    // AAA Orbital Space-Elevator Tether Laser + Martian Dust Storm Mist!
    const elevatorBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.52, 95, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x62f2ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    elevatorBeam.position.set(0, 47, -18);
    scene.add(elevatorBeam);

    const marsMist = kit.createGroundMistLayer(0xe6723c, 88, 0.22);
    scene.add(marsMist.mesh);

    // Lazy-loaded when visiting or opening a portal to Mars!
    let marsHelmet = null;
    let marsHeavyLoaded = false;
    function loadHeavyAssets() {
      if (marsHeavyLoaded) return;
      marsHeavyLoaded = true;
      kit.applyRealHDRI(renderer, scene, 'assets/env/quarry_01_1k.hdr', { setBackground: true, hideMesh: sky.mesh, delayMs: 80 });
      const gltfLoaderMars = kit.getGLTFLoader();
      if (gltfLoaderMars) {
        gltfLoaderMars.load('assets/models/DamagedHelmet.glb', (gltf) => {
          const h = gltf.scene;
          h.scale.setScalar(2.4);
          h.position.set(0, 4.4, -10.5);
          scene.add(h);
          marsHelmet = h;
        });
      }
    }

    const dust = createAmbientParticles({ count: 280, color: 0xffa873, size: 0.12, velY: 0.18, driftX: 1.9, seed: 44 });
    scene.add(dust);

    return {
      id: 'mars',
      name: '火星红岩峡谷',
      subtitle: 'Mars Crimson Outpost · 红色生态前哨',
      icon: '🪐',
      accent: '#ff7043',
      scene,
      loadHeavyAssets,
      update(dt, elapsed) {
        sky.uniforms.uTime.value = elapsed;
        marsMist.uniforms.uTime.value = elapsed;
        if (marsHelmet) {
          marsHelmet.rotation.y = elapsed * 0.45;
          marsHelmet.position.y = 4.4 + Math.sin(elapsed * 1.8) * 0.32;
        }
        elevatorBeam.material.opacity = 0.36 + Math.sin(elapsed * 3.5) * 0.12;
        radarGroup.rotation.y = elapsed * 1.15;
        beacon.scale.setScalar(0.85 + Math.sin(elapsed * 4.5) * 0.22);
        moon1.rotation.y += dt * 0.1;
        stepAmbientParticles(dust, dt, elapsed);
      },
    };
  }

  // =========================================================================
  // WORLD 5: 悬浮星海遗迹 (Astral Mirror Dimension — AAA Cosmic Nebula Sanctum)
  // =========================================================================
  function buildAstralVoid(renderer) {
    const kit = window.PBRKit;
    const rand = kit.seededRandom(505);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0524, 0.013);

    const starSunDir = new THREE.Vector3(-0.32, 0.38, -0.86).normalize();
    const sky = kit.createAtmosphericSky({
      zenith: 0x03020d,
      horizon: 0x1c0d45,
      ground: 0x08041c,
      sunColor: 0x8ef5ff,
      sunDir: starSunDir,
      sunSize: 0.04,
      nebulaMode: 1.0,
      cloudOpacity: 0.8,
      starsOpacity: 1.0,
    });
    scene.add(sky.mesh);
    if (renderer) scene.environment = kit.buildSceneEnvMap(renderer, 0x1a0b48, 0x35d6ff, 0x260c4f);

    scene.add(new THREE.HemisphereLight(0x88d4ff, 0x3c1275, 0.95));
    const cosmicLight = new THREE.DirectionalLight(0xc99eff, 1.55);
    cosmicLight.position.set(16, 26, -18);
    scene.add(cosmicLight);
    const astralPt1 = new THREE.PointLight(0x52f7ff, 2.2, 34);
    astralPt1.position.set(0, 6, -22);
    scene.add(astralPt1);
    const astralPt2 = new THREE.PointLight(0xc28cff, 1.6, 28);
    astralPt2.position.set(-6, 4, -8);
    scene.add(astralPt2);

    // Carved Obsidian & Gold Stepped Astral Platform
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1b1638, roughness: 0.28, metalness: 0.72 });
    const astralGold = new THREE.MeshStandardMaterial({
      color: 0xffc857,
      emissive: 0x804208,
      roughness: 0.22,
      metalness: 0.9,
    });
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 5.4, 2.0, 12), obsidianMat);
    platform.position.set(0, -1.0, -2);
    scene.add(platform);
    const platformRim = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.14, 12, 48), astralGold);
    platformRim.rotation.x = Math.PI / 2;
    platformRim.position.set(0, 0.02, -2);
    scene.add(platformRim);

    // Translucent Luminous Energy Bridge stretching toward the Grand Astrolabe
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 26),
      new THREE.MeshStandardMaterial({
        color: 0x52f7ff,
        emissive: 0x15789e,
        emissiveIntensity: 0.85,
        roughness: 0.14,
        metalness: 0.25,
        transparent: true,
        opacity: 0.68,
      })
    );
    bridge.position.set(0, 0.02, -16);
    scene.add(bridge);

    // Hero Centerpiece: Giant Rotating Interlocking Golden Celestial Astrolabe & Core Crystal!
    const astrolabe = new THREE.Group();
    astrolabe.position.set(0, 6.2, -26);
    const aRing1 = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.22, 14, 64), astralGold);
    const aRing2 = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.18, 14, 56), astralGold);
    const aRing3 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 12, 48), astralGold);
    const coreStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.35, 1),
      new THREE.MeshBasicMaterial({ color: 0xaef9ff })
    );
    astrolabe.add(aRing1, aRing2, aRing3, coreStar);
    scene.add(astrolabe);

    // Massive Ringed Gas Giant with Atmospheric Glow
    const planetGroup = new THREE.Group();
    planetGroup.position.set(-18, 18, -58);
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(10.5, 32, 24),
      new THREE.MeshStandardMaterial({ color: 0x5234b8, emissive: 0x1c0a4a, roughness: 0.55 })
    );
    planetGroup.add(planet);
    const pRing = new THREE.Mesh(
      new THREE.RingGeometry(13.2, 21.0, 64),
      new THREE.MeshBasicMaterial({ color: 0xa0f8ff, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
    );
    pRing.rotation.x = Math.PI * 0.42;
    pRing.rotation.y = 0.28;
    planetGroup.add(pRing);
    scene.add(planetGroup);

    // Floating Tiered Obsidian Islands with Turquoise Crystal Obelisks
    const islands = [];
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x5cf7ff,
      emissive: 0x116f99,
      emissiveIntensity: 0.68,
      roughness: 0.14,
      metalness: 0.28,
      flatShading: true,
    });
    for (let i = 0; i < 18; i++) {
      const grp = new THREE.Group();
      const angle = (i / 18) * Math.PI * 2;
      const dist = 13 + rand() * 22;
      const baseY = -1 + (rand() - 0.35) * 12;
      grp.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist - 16);

      const rock = new THREE.Mesh(new THREE.ConeGeometry(2.4 + rand() * 2.5, 3.8 + rand() * 2.8, 7), obsidianMat);
      rock.rotation.x = Math.PI;
      grp.add(rock);

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95 + rand() * 0.65, 0), crystalMat);
      crystal.scale.set(0.58, 2.4, 0.58);
      crystal.position.y = 2.6;
      grp.add(crystal);

      grp.userData = { baseY, phase: rand() * Math.PI * 2, speed: 0.65 + rand() * 0.85 };
      scene.add(grp);
      islands.push(grp);
    }

    // AAA Cosmic Etched Astrolabe Halo & Nebula Floor Mist!
    const astralHalo = kit.createCelestialRingMesh(11.5, 13.8, '#c89eff', '#5a22ff');
    astralHalo.position.set(0, 9.5, -22);
    astralHalo.rotation.x = Math.PI * 0.35;
    scene.add(astralHalo);

    const astralMist = kit.createGroundMistLayer(0x884eff, 82, 0.22);
    scene.add(astralMist.mesh);

    // Lazy-loaded when visiting or opening a portal to Astral!
    let ionMixer = null;
    let ionCore = null;
    let astHeavyLoaded = false;
    function loadHeavyAssets() {
      if (astHeavyLoaded) return;
      astHeavyLoaded = true;
      kit.applyRealHDRI(renderer, scene, 'assets/env/royal_esplanade_1k.hdr', { setBackground: false, delayMs: 80 });
      const gltfLoaderAst = kit.getGLTFLoader();
      if (gltfLoaderAst) {
        gltfLoaderAst.load('assets/models/PrimaryIonDrive.glb', (gltf) => {
          const ion = gltf.scene;
          ion.scale.setScalar(2.8);
          ion.position.set(0, 6.2, -16);
          scene.add(ion);
          ionCore = ion;
          if (gltf.animations && gltf.animations[0]) {
            ionMixer = new THREE.AnimationMixer(ion);
            ionMixer.clipAction(gltf.animations[0]).play();
          }
        });
      }
    }

    const stardust = createAmbientParticles({ count: 340, color: 0xaef9ff, size: 0.13, velY: 0.38, driftX: 0.45, seed: 55 });
    scene.add(stardust);

    return {
      id: 'astral',
      name: '悬浮星海遗迹',
      subtitle: 'Astral Dimension · 镜像星穹星仪',
      icon: '✦',
      accent: '#b57aff',
      scene,
      loadHeavyAssets,
      update(dt, elapsed) {
        sky.uniforms.uTime.value = elapsed;
        astralMist.uniforms.uTime.value = elapsed;
        if (ionMixer) ionMixer.update(dt);
        if (ionCore) ionCore.rotation.y = elapsed * 0.35;
        astralHalo.rotation.z = elapsed * 0.18;
        aRing1.rotation.y = elapsed * 0.45;
        aRing1.rotation.x = elapsed * 0.22;
        aRing2.rotation.z = -elapsed * 0.65;
        aRing2.rotation.y = elapsed * 0.35;
        aRing3.rotation.x = -elapsed * 0.85;
        coreStar.rotation.y = elapsed * 1.1;
        coreStar.scale.setScalar(0.95 + Math.sin(elapsed * 3.5) * 0.08);
        planetGroup.rotation.y = elapsed * 0.05;
        islands.forEach((isl) => {
          isl.position.y = isl.userData.baseY + Math.sin(elapsed * isl.userData.speed + isl.userData.phase) * 0.72;
          isl.rotation.y += dt * 0.16;
        });
        stepAmbientParticles(stardust, dt, elapsed);
      },
    };
  }

  // =========================================================================
  // WORLD 6: 绯红竹林古桥 (Sakura & Bamboo Shrine — AAA Golden-Hour Kyoto)
  // =========================================================================
  function buildSakuraShrine(renderer) {
    const kit = window.PBRKit;
    const rand = kit.seededRandom(606);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x472838, 0.017);

    const sunDir = new THREE.Vector3(0.28, 0.2, -0.94).normalize();
    const sky = kit.createAtmosphericSky({
      zenith: 0x261d4a,
      horizon: 0xf2948a,
      ground: 0x2b1b26,
      sunColor: 0xffd2a6,
      sunDir,
      sunSize: 0.055,
      cloudColor: 0xffbfd0,
      cloudOpacity: 0.48,
      starsOpacity: 0.22,
    });
    scene.add(sky.mesh);
    if (renderer) scene.environment = kit.buildSceneEnvMap(renderer, 0x3b2654, 0xf5a49a, 0x2a3b2e);

    scene.add(new THREE.HemisphereLight(0xffd2d6, 0x2a4031, 0.95));
    const sun = new THREE.DirectionalLight(0xffc9a3, 1.85);
    sun.position.copy(sunDir).multiplyScalar(42);
    scene.add(sun);
    const lanternPt1 = new THREE.PointLight(0xffbe66, 2.0, 22);
    lanternPt1.position.set(-3.5, 2.6, -4);
    scene.add(lanternPt1);
    const lanternPt2 = new THREE.PointLight(0xffbe66, 2.0, 22);
    lanternPt2.position.set(3.5, 2.6, -18);
    scene.add(lanternPt2);

    // Mossy Garden Ground + Stone Stepping Path
    const stoneMaps = kit.createFlagstoneTextures(10, 10);
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 150),
      new THREE.MeshStandardMaterial({ color: 0x294732, roughness: 0.92 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    const pathMat = new THREE.MeshStandardMaterial({
      map: stoneMaps.map,
      bumpMap: stoneMaps.bumpMap,
      bumpScale: 0.05,
      roughness: 0.82,
    });
    const path = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 14), pathMat);
    path.position.set(0, 0.04, 1);
    path.receiveShadow = true;
    scene.add(path);

    // Animated Fresnel Reflective Shrine Pond + Floating Water Lanterns!
    const pond = kit.createWaterSurface(44, 14, 0x163842, 0xffb3aa, sunDir);
    pond.mesh.position.set(0, 0.08, -13);
    scene.add(pond.mesh);

    const waterLanterns = [];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const wl = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.48, 0.45),
        new THREE.MeshBasicMaterial({ color: 0xffd584 })
      );
      wl.position.set(side * (3.6 + rand() * 8), 0.28, -9 - rand() * 8);
      wl.userData = { baseY: 0.28, phase: rand() * Math.PI * 2 };
      scene.add(wl);
      waterLanterns.push(wl);
    }

    // Ornate Arched Vermilion Lacquer Wooden Bridge with Carved Handrails & Golden Finials
    const vermilion = new THREE.MeshStandardMaterial({ color: 0xd12626, roughness: 0.38, metalness: 0.14 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x5c2b1e, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0be52, roughness: 0.24, metalness: 0.88 });

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(0, 0, -13);
    const segCount = 12;
    for (let s = 0; s < segCount; s++) {
      const t = (s + 0.5) / segCount; // 0..1
      const z = (t - 0.5) * 14.5;
      const archY = Math.sin(t * Math.PI) * 1.15;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 1.3), darkWood);
      plank.position.set(0, 0.2 + archY, z);
      plank.receiveShadow = true;
      bridgeGroup.add(plank);

      if (s % 2 === 0) {
        for (let side of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.1, 8), vermilion);
          post.position.set(side * 1.65, 0.78 + archY, z);
          bridgeGroup.add(post);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldMat);
          cap.position.set(side * 1.65, 1.38 + archY, z);
          bridgeGroup.add(cap);
        }
      }
    }
    scene.add(bridgeGroup);

    // Grand Authentic Multi-Beam Curved-Eave Vermilion Torii Gate!
    const darkRoof = new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: 0.58, metalness: 0.2 });
    const torii = new THREE.Group();
    torii.position.set(0, 0, -21.5);
    for (let s of [-1, 1]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.9, 12), darkRoof);
      base.position.set(s * 2.8, 0.45, 0);
      torii.add(base);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 7.2, 14), vermilion);
      pillar.position.set(s * 2.8, 4.0, 0);
      pillar.castShadow = true;
      torii.add(pillar);
    }
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.48, 0.52), vermilion);
    nuki.position.y = 6.1;
    torii.add(nuki);
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.56, 0.85), darkRoof);
    kasagi.position.y = 7.25;
    kasagi.castShadow = true;
    torii.add(kasagi);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.25, 0.2), goldMat);
    plaque.position.set(0, 6.65, 0.25);
    torii.add(plaque);
    scene.add(torii);

    // Swaying Emerald Bamboo Grove
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x3b8c4b, roughness: 0.52 });
    const bamboos = [];
    for (let i = 0; i < 56; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (4.8 + rand() * 15);
      const z = 8 - rand() * 40;
      const h = 8 + rand() * 10;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 7), bambooMat);
      stalk.position.set(x, h / 2, z);
      stalk.userData = { phase: rand() * Math.PI * 2 };
      scene.add(stalk);
      bamboos.push(stalk);
    }

    // Lush Multi-Cluster Sakura Cherry Blossom Trees
    const blossomMat1 = new THREE.MeshStandardMaterial({ color: 0xffa6c9, roughness: 0.78, flatShading: true });
    const blossomMat2 = new THREE.MeshStandardMaterial({ color: 0xffcce0, roughness: 0.75, flatShading: true });
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (5.2 + rand() * 6.5);
      const z = -3 - i * 3.4;
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.6, 8), darkWood);
      trunk.position.y = 1.8;
      trunk.rotation.z = side * -0.1;
      trunk.castShadow = true;
      tree.add(trunk);

      // 4 overlapping sculpted blossom clouds per tree for rich organic silhouette!
      const puffs = [
        [0, 4.4, 0, 2.2],
        [-1.3, 3.9, 0.6, 1.55],
        [1.2, 4.1, -0.5, 1.65],
        [0.2, 5.2, 0.4, 1.4],
      ];
      puffs.forEach(([px, py, pz, pr], idx) => {
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), idx % 2 === 0 ? blossomMat1 : blossomMat2);
        crown.position.set(px, py, pz);
        crown.scale.y = 0.72;
        tree.add(crown);
      });
      scene.add(tree);
    }

    // Traditional Stone Lanterns (石灯笼) casting warm sunset glow
    for (let s of [-1, 1]) {
      for (let z of [-3.8, -21]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.7, 8), pathMat);
        post.position.set(s * 3.5, 0.85, z);
        scene.add(post);
        const fireBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.48, 0.46),
          new THREE.MeshBasicMaterial({ color: 0xffd685 })
        );
        fireBox.position.set(s * 3.5, 1.92, z);
        scene.add(fireBox);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.42, 4), pathMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(s * 3.5, 2.35, z);
        scene.add(roof);
      }
    }

    // Volumetric Golden-Hour Sunbeams filtering through the bamboo & sakura!
    for (let i = 0; i < 3; i++) {
      const ray = kit.createGodRayShaft(0xffc9b0, 1.6, 6.4, 28, 0.075);
      ray.position.set(-6 + i * 6, 11, -14 - i * 4);
      ray.rotation.z = -0.32;
      scene.add(ray);
    }

    // AAA Moonlit Sakura Pond Mist & Glowing Giant Full Moon!
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6.8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffe9d2, transparent: true, opacity: 0.92 })
    );
    moonDisc.position.set(16, 26, -68);
    scene.add(moonDisc);

    const sakuraMist = kit.createGroundMistLayer(0xffb8d2, 82, 0.20);
    scene.add(sakuraMist.mesh);

    // Lazy-loaded when visiting or opening a portal to Sakura!
    let skHeavyLoaded = false;
    function loadHeavyAssets() {
      if (skHeavyLoaded) return;
      skHeavyLoaded = true;
      kit.applyRealHDRI(renderer, scene, 'assets/env/venice_sunset_1k.hdr', { setBackground: true, hideMesh: sky.mesh, delayMs: 80 });
    }

    const petals = createAmbientParticles({ count: 360, color: 0xffb8d5, size: 0.15, velY: -0.78, driftX: 0.85, seed: 66 });
    scene.add(petals);

    return {
      id: 'sakura',
      name: '绯红竹林古桥',
      subtitle: 'Sakura Bamboo Shrine · 暮色落樱鸟居',
      icon: '🌸',
      accent: '#ff8fb8',
      scene,
      loadHeavyAssets,
      update(dt, elapsed) {
        sky.uniforms.uTime.value = elapsed;
        sakuraMist.uniforms.uTime.value = elapsed;
        pond.uniforms.uTime.value = elapsed;
        bamboos.forEach((b) => {
          b.rotation.z = Math.sin(elapsed * 1.15 + b.userData.phase) * 0.036;
        });
        waterLanterns.forEach((wl) => {
          wl.position.y = wl.userData.baseY + Math.sin(elapsed * 2.0 + wl.userData.phase) * 0.05;
          wl.rotation.y += dt * 0.25;
        });
        stepAmbientParticles(petals, dt, elapsed);
      },
    };
  }

  // =========================================================================
  // WORLD 7: 地球决战 · 雷德王降临 (Red King Kaiju Earth Showdown Arena!)
  // =========================================================================
  function buildRedKingArena(renderer) {
    const kit = window.PBRKit;
    const rand = kit.seededRandom(707);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x281014, 0.014);

    const sunDir = new THREE.Vector3(0.28, 0.24, -0.92).normalize();
    const sky = kit.createAtmosphericSky({
      zenith: 0x16070d,
      horizon: 0xd9481c,
      ground: 0x260c0a,
      sunColor: 0xffb35c,
      sunDir,
      sunSize: 0.045,
      cloudColor: 0xff6229,
      cloudOpacity: 0.42,
      starsOpacity: 0.14,
    });
    scene.add(sky.mesh);
    if (renderer) scene.environment = kit.buildSceneEnvMap(renderer, 0x240b10, 0xd95522, 0x2a100c);

    // Exact unified light budget (1 Hemi + 1 Dir + 2 PointLights -> 0ms shader recompile!)
    scene.add(new THREE.HemisphereLight(0xffb580, 0x261212, 0.92));
    const sun = new THREE.DirectionalLight(0xffb06b, 2.05);
    sun.position.copy(sunDir).multiplyScalar(48);
    scene.add(sun);

    const craterLight = new THREE.PointLight(0xff5218, 3.2, 34);
    craterLight.position.set(0, 4.5, -15.5);
    scene.add(craterLight);

    const backLight = new THREE.PointLight(0xffaa44, 2.0, 28);
    backLight.position.set(-8, 7, -4);
    scene.add(backLight);

    // AAA Scorched Magma-Cracked Urban Battleground Floor (glowing molten lava fissures!)
    const magmaMaps = kit.createMagmaCrackedFloorTextures(14, 14);
    const floorMat = new THREE.MeshStandardMaterial({
      map: magmaMaps.map,
      emissiveMap: magmaMaps.emissiveMap,
      emissive: new THREE.Color(0xff5214),
      emissiveIntensity: 0.95,
      bumpMap: magmaMaps.bumpMap,
      bumpScale: 0.14,
      roughness: 0.78,
      metalness: 0.16,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), floorMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Sweeping Military Anti-Kaiju Searchlight Beams cutting through the crimson sky!
    const searchlights = [];
    for (let i = 0; i < 4; i++) {
      const sl = kit.createGodRayShaft(i % 2 === 0 ? 0xffcf88 : 0xff6238, 0.7, 5.2, 48, 0.11);
      sl.position.set(-18 + i * 12, 20, -28);
      scene.add(sl);
      searchlights.push(sl);
    }

    const battleMist = kit.createGroundMistLayer(0xff5422, 88, 0.26);
    scene.add(battleMist.mesh);

    // Glowing Lava Impact Crater at (0, 0.04, -15.5) where Red King slams down!
    const craterRim = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.52, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0x2d2424, roughness: 0.95, flatShading: true })
    );
    craterRim.rotation.x = Math.PI / 2;
    craterRim.position.set(0, 0.18, -15.5);
    scene.add(craterRim);

    const craterCore = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 28),
      new THREE.MeshBasicMaterial({ color: 0xff4a14, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    craterCore.rotation.x = -Math.PI / 2;
    craterCore.position.set(0, 0.05, -15.5);
    scene.add(craterCore);

    // Ruined Urban Skyscrapers & Shattered Highway Pillars ringing the perimeter (open central boss arena!)
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x38363c, roughness: 0.88, metalness: 0.12 });
    const winMaps = kit.createSkyscraperWindowTextures(707, '#ff9238');
    const bldgMat = new THREE.MeshStandardMaterial({
      map: winMaps.map,
      emissiveMap: winMaps.emissiveMap,
      emissive: new THREE.Color(0xff9b42),
      emissiveIntensity: 0.45,
      roughness: 0.55,
      metalness: 0.28,
    });

    const beacons = [];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 24 + rand() * 20;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist - 10;
      const w = 3.2 + rand() * 4.5;
      const d = 3.2 + rand() * 4.5;
      const h = 8 + rand() * 26;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), i % 3 === 0 ? concreteMat : bldgMat);
      b.position.set(x, h * 0.5 - 0.5, z);
      b.rotation.z = (rand() - 0.5) * 0.14; // battle-damaged leaning towers!
      scene.add(b);

      if (i % 4 === 0) {
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff2218 })
        );
        beacon.position.set(x, h + 0.2, z);
        scene.add(beacon);
        beacons.push(beacon);
      }
    }

    // Scattered shattered rubble boulders around arena edges
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x453b36, roughness: 0.94, flatShading: true });
    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 + rand() * 1.15, 0), rockMat);
      rock.position.set(side * (7.5 + rand() * 11), 0.45, 2 - rand() * 28);
      rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      scene.add(rock);
    }

    // Lazy-loaded when entering Red King Earth Showdown!
    let rkHeavyLoaded = false;
    function loadHeavyAssets() {
      if (rkHeavyLoaded) return;
      rkHeavyLoaded = true;
      kit.applyRealHDRI(renderer, scene, 'assets/env/venice_sunset_1k.hdr', { setBackground: true, hideMesh: sky.mesh, delayMs: 80 });
    }

    const embers = createAmbientParticles({ count: 340, color: 0xff6e24, size: 0.14, velY: 1.35, driftX: 0.7, seed: 77 });
    scene.add(embers);

    return {
      id: 'redking_earth',
      name: '地球决战 · 雷德王降临',
      subtitle: 'Red King Earth Showdown · 击退骷髅怪兽',
      icon: '🦖',
      accent: '#ff481c',
      isBossArena: true,
      scene,
      loadHeavyAssets,
      update(dt, elapsed) {
        sky.uniforms.uTime.value = elapsed;
        battleMist.uniforms.uTime.value = elapsed;
        floorMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 3.2) * 0.25;
        searchlights.forEach((sl, idx) => {
          sl.rotation.z = Math.sin(elapsed * (0.45 + idx * 0.12) + idx * 1.5) * 0.42;
        });
        craterCore.material.opacity = 0.42 + Math.sin(elapsed * 4.5) * 0.16;
        craterLight.intensity = 2.8 + Math.sin(elapsed * 5.2) * 0.7;
        beacons.forEach((b, idx) => {
          b.visible = Math.sin(elapsed * 6.0 + idx) > 0;
        });
        stepAmbientParticles(embers, dt, elapsed);
      },
    };
  }

  window.WorldFactory = {
    createAllWorlds(renderer) {
      return [
        buildKamarTaj(renderer),
        buildCyberpunk(renderer),
        buildAuroraPeaks(renderer),
        buildMarsCanyon(renderer),
        buildAstralVoid(renderer),
        buildSakuraShrine(renderer),
        buildRedKingArena(renderer),
      ];
    },
  };
})();
