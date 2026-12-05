// Ultra-Detailed Sculpted First-Person 3D Arcane Magic Wand
// Crafted with organic carved ebony Lathe shaft, helical gold-filigree handle wrap,
// sculpted brass collars, 3-pronged golden tip cradle, levitating faceted crystal core & live arcane aura!
(function () {
  class GrimoireWandRig {
    constructor(glowTex) {
      this.group = new THREE.Group();
      this.wandPivot = new THREE.Group();
      this.group.add(this.wandPivot);

      // Base materials (studio PBR ebony wood + burnished gold + luminous crystal)
      const ebonyMat = new THREE.MeshStandardMaterial({
        color: 0x2c1b14,
        roughness: 0.34,
        metalness: 0.14,
      });
      const darkGripMat = new THREE.MeshStandardMaterial({
        color: 0x1a100c,
        roughness: 0.48,
        metalness: 0.18,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe6b952,
        roughness: 0.22,
        metalness: 0.92,
        emissive: 0x422606,
        emissiveIntensity: 0.25,
      });
      this.crystalMat = new THREE.MeshStandardMaterial({
        color: 0xff8838,
        roughness: 0.08,
        metalness: 0.35,
        emissive: 0xff7b28,
        emissiveIntensity: 1.5,
        transparent: true,
        opacity: 0.92,
      });
      this.haloMat = new THREE.MeshBasicMaterial({
        color: 0xffa644,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      // Local wand points forward along -Z (handle at z = +0.16, ornate crystal tip at z = -0.34)
      const wandBody = new THREE.Group();
      wandBody.rotation.x = -Math.PI * 0.5; // Map Lathe +Y axis straight along -Z!
      this.wandPivot.add(wandBody);

      // 1) Organic Sculpted Ebony Shaft (Elder-Wand style subtle nodes & ergonomic taper!)
      const profile = [
        new THREE.Vector2(0.001, -0.16),
        new THREE.Vector2(0.015, -0.155),
        new THREE.Vector2(0.018, -0.135), // Pommel bulb
        new THREE.Vector2(0.012, -0.112),
        new THREE.Vector2(0.015, -0.06),  // Ergonomic grip swell
        new THREE.Vector2(0.013,  0.00),
        new THREE.Vector2(0.0155, 0.025), // Guard collar ridge
        new THREE.Vector2(0.0115, 0.05),
        new THREE.Vector2(0.010,  0.12),
        new THREE.Vector2(0.0112, 0.145), // Carved middle node
        new THREE.Vector2(0.0085, 0.18),
        new THREE.Vector2(0.0070, 0.25),
        new THREE.Vector2(0.0082, 0.27),  // Upper filigree seat
        new THREE.Vector2(0.0052, 0.31),
        new THREE.Vector2(0.0030, 0.33),
      ];
      const shaft = new THREE.Mesh(new THREE.LatheGeometry(profile, 20), ebonyMat);
      wandBody.add(shaft);

      // 2) Leather/Dark Grip Wrap Sleeve + Helical Gold Filigree Spiral!
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0156, 0.0145, 0.105, 16), darkGripMat);
      grip.position.y = -0.058;
      wandBody.add(grip);

      const helixPts = [];
      for (let i = 0; i <= 48; i++) {
        const t = i / 48;
        const a = t * Math.PI * 6.0;
        const y = -0.11 + t * 0.125;
        const r = 0.0162 - t * 0.001;
        helixPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      const helix = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 64, 0.0016, 6, false),
        goldMat
      );
      wandBody.add(helix);

      // 3) Sculpted Gold Collar Rings & Pommel Jewel
      [-0.148, -0.112, 0.022, 0.145, 0.268].forEach((yy, idx) => {
        const rad = idx < 2 ? 0.016 : (idx === 2 ? 0.0165 : (idx === 3 ? 0.0122 : 0.0092));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.0022, 10, 24), goldMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = yy;
        wandBody.add(ring);
      });

      const pommelGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), this.crystalMat);
      pommelGem.position.y = -0.165;
      wandBody.add(pommelGem);

      // 4) Ornate 3-Pronged Golden Filigree Cradle Holding the Levitating Tip Crystal!
      for (let p = 0; p < 3; p++) {
        const a = (p / 3) * Math.PI * 2;
        const prongPts = [
          new THREE.Vector3(Math.cos(a) * 0.007, 0.272, Math.sin(a) * 0.007),
          new THREE.Vector3(Math.cos(a + 0.25) * 0.016, 0.312, Math.sin(a + 0.25) * 0.016),
          new THREE.Vector3(Math.cos(a + 0.45) * 0.011, 0.348, Math.sin(a + 0.45) * 0.011),
        ];
        const prong = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prongPts), 14, 0.0017, 6, false),
          goldMat
        );
        wandBody.add(prong);
      }

      // Levitating Faceted Arcane Crystal Core at the Tip!
      this.tipCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), this.crystalMat);
      this.tipCrystal.scale.set(0.85, 1.45, 0.85);
      this.tipCrystal.position.y = 0.342;
      wandBody.add(this.tipCrystal);

      // Orbiting Miniature Runic Ring around the Crystal Core
      this.tipHalo = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.027, 32), this.haloMat);
      this.tipHalo.position.y = 0.342;
      wandBody.add(this.tipHalo);

      // Soft Additive Tip Glow Sprite + Real Local Tip Light
      this.tipSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex || null,
          color: 0xff9238,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.tipSprite.scale.set(0.11, 0.11, 1);
      this.tipSprite.position.y = 0.345;
      wandBody.add(this.tipSprite);

      this.tipAnchor = new THREE.Object3D();
      this.tipAnchor.position.y = 0.35;
      wandBody.add(this.tipAnchor);

      this.tipLight = new THREE.PointLight(0xff8832, 0.85, 4.5);
      this.tipLight.position.y = 0.35;
      wandBody.add(this.tipLight);

      // Motion & Poke Animation State
      this.aimNdc = { x: 0, y: 0 };
      this.smoothAim = { x: 0, y: 0 };
      this.pokeAmt = 0;
      this.pokeVel = 0;
      this.basePos = new THREE.Vector3(0.30, -0.18, -0.50);
      this.wandPivot.position.copy(this.basePos);
      this._tmpColor = new THREE.Color(0xff7b28);
      this._targetColor = new THREE.Color(0xff7b28);
    }

    setSpellColor(colorHex) {
      this._targetColor.setHex(colorHex);
    }

    setAim(ndc) {
      if (!ndc) return;
      this.aimNdc.x = THREE.MathUtils.clamp(ndc.x, -1, 1);
      this.aimNdc.y = THREE.MathUtils.clamp(ndc.y, -1, 1);
    }

    triggerPoke() {
      this.pokeAmt = 1.0;
    }

    getTipWorldPosition(outVec) {
      this.wandPivot.updateMatrixWorld(true);
      return this.tipAnchor.getWorldPosition(outVec || new THREE.Vector3());
    }

    update(dt, elapsed) {
      const clampedDt = Math.min(dt, 0.05);

      // Smooth color morph when turning pages in the Grimoire!
      this._tmpColor.lerp(this._targetColor, Math.min(1, clampedDt * 8));
      this.crystalMat.color.copy(this._tmpColor);
      this.crystalMat.emissive.copy(this._tmpColor);
      this.haloMat.color.copy(this._tmpColor);
      this.tipSprite.material.color.copy(this._tmpColor);
      this.tipLight.color.copy(this._tmpColor);

      // Smooth wand aiming tracking right hand / pen / mouse
      this.smoothAim.x += (this.aimNdc.x - this.smoothAim.x) * Math.min(1, clampedDt * 14);
      this.smoothAim.y += (this.aimNdc.y - this.smoothAim.y) * Math.min(1, clampedDt * 14);

      // Crisp forward poke lunge decay
      this.pokeAmt = Math.max(0, this.pokeAmt - clampedDt * 3.8);
      const lunge = Math.sin(this.pokeAmt * Math.PI);

      const idleX = Math.sin(elapsed * 1.9) * 0.006;
      const idleY = Math.cos(elapsed * 2.4) * 0.006;

      this.wandPivot.position.set(
        this.basePos.x + this.smoothAim.x * 0.14 + idleX,
        this.basePos.y + this.smoothAim.y * 0.10 + idleY + lunge * 0.025,
        this.basePos.z - lunge * 0.16
      );

      // Aim wand tip naturally toward reticle!
      this.wandPivot.rotation.set(
        0.16 + this.smoothAim.y * 0.34 - lunge * 0.18,
        0.22 - this.smoothAim.x * 0.42,
        -0.12 - this.smoothAim.x * 0.12
      );

      // Animate tip crystal spin & energy pulse!
      this.tipCrystal.rotation.y = elapsed * 2.4 + lunge * 4.0;
      this.tipHalo.rotation.z = -elapsed * 3.0;
      this.tipHalo.rotation.x = Math.PI * 0.5 + Math.sin(elapsed * 2.2) * 0.35;
      const glowScale = 0.10 + Math.sin(elapsed * 5.0) * 0.015 + lunge * 0.12;
      this.tipSprite.scale.set(glowScale, glowScale, 1);
      this.crystalMat.emissiveIntensity = 1.4 + lunge * 2.4;
      this.tipLight.intensity = 0.75 + lunge * 2.2;
    }
  }

  window.GrimoireWandRig = GrimoireWandRig;
})();
