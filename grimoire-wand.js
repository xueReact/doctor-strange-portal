// Real Studio-Sculpted 3D Arcane Staff / Magic Wand Rig (Loaded from assets/models/arcane_staff.glb!)
// Auto-orients the sculpted 1,879-vertex 3D staff head forward along -Z with spell-reactive jewel crown & subtle casting aura.
(function () {
  class GrimoireWandRig {
    constructor(glowTex) {
      this.group = new THREE.Group();
      this.wandPivot = new THREE.Group();
      this.group.add(this.wandPivot);

      // Local mount: maps +Y of vertical 3D staff GLB straight forward along -Z (aiming into the courtyard!)
      this.modelMount = new THREE.Group();
      this.modelMount.rotation.x = -Math.PI * 0.5;
      this.wandPivot.add(this.modelMount);

      // Spell-reactive materials for crown crystal & miniature orbiting runic halo
      this.crystalMat = new THREE.MeshStandardMaterial({
        color: 0x8ef2ff,
        roughness: 0.08,
        metalness: 0.25,
        emissive: 0x8ef2ff,
        emissiveIntensity: 1.6,
        transparent: true,
        opacity: 0.92,
      });
      this.haloMat = new THREE.MeshBasicMaterial({
        color: 0x8ef2ff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      // Crown Jewel + Orbiting Filigree Halo + Tip Anchor (auto-positioned to match loaded GLB crown!)
      this.crownGroup = new THREE.Group();
      this.crownGroup.position.set(0, 0.31, 0);
      this.modelMount.add(this.crownGroup);

      this.tipCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 0), this.crystalMat);
      this.tipCrystal.scale.set(0.85, 1.38, 0.85);
      this.crownGroup.add(this.tipCrystal);

      this.tipHalo = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.033, 36), this.haloMat);
      this.crownGroup.add(this.tipHalo);

      this.tipHalo2 = new THREE.Mesh(new THREE.RingGeometry(0.040, 0.043, 36), this.haloMat);
      this.tipHalo2.rotation.y = Math.PI * 0.5;
      this.crownGroup.add(this.tipHalo2);

      this.tipSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex || null,
          color: 0x8ef2ff,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.tipSprite.scale.set(0.10, 0.10, 1);
      this.crownGroup.add(this.tipSprite);

      this.tipAnchor = new THREE.Object3D();
      this.tipAnchor.position.set(0, 0.03, 0);
      this.crownGroup.add(this.tipAnchor);

      this.tipLight = new THREE.PointLight(0x8ef2ff, 0.55, 2.2);
      this.tipLight.position.set(0, 0.03, 0);
      this.crownGroup.add(this.tipLight);

      // Load real studio-sculpted 3D Arcane Staff GLB (1,879 verts!) with secondary Mage Staff fallback
      this._loadSculptedWandModel();

      // Aiming & Forward-Poke Lunge State
      this.aimNdc = { x: 0, y: 0 };
      this.smoothAim = { x: 0, y: 0 };
      this.pokeAmt = 0;
      this.basePos = new THREE.Vector3(0.32, -0.22, -0.52);
      this.wandPivot.position.copy(this.basePos);
      this._tmpColor = new THREE.Color(0x8ef2ff);
      this._targetColor = new THREE.Color(0x8ef2ff);
    }

    _loadSculptedWandModel() {
      const loader = window.PBRKit?.getGLTFLoader?.();
      if (!loader) return;

      const mountModel = (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);

        // Compute exact bounding box & detect which Y end is the wider ornate finial crown!
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxLen = Math.max(size.x, size.y, size.z, 0.001);

        // Check average radial spread in top 22% vs bottom 22% along Y to guarantee crown faces forward (+Y -> -Z)!
        let topRad = 0, topN = 0, botRad = 0, botN = 0;
        const ySpan = Math.max(size.y, 0.001);
        const vTmp = new THREE.Vector3();
        root.traverse((obj) => {
          if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
          const pos = obj.geometry.attributes.position;
          const step = Math.max(1, Math.floor(pos.count / 300));
          for (let i = 0; i < pos.count; i += step) {
            vTmp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            const yn = (vTmp.y - box.min.y) / ySpan;
            const r = Math.hypot(vTmp.x - center.x, vTmp.z - center.z);
            if (yn > 0.78) { topRad += r; topN++; }
            else if (yn < 0.22) { botRad += r; botN++; }
          }
        });
        const flipUpsideDown = (botN > 0 && topN > 0) && (botRad / botN > topRad / topN * 1.15);

        // Normalize total staff length to 0.64m so the sculpted ornate finial looks grand in first-person!
        const targetLen = 0.64;
        const sc = targetLen / maxLen;
        const wrapper = new THREE.Group();
        root.scale.setScalar(sc);
        root.position.set(
          -center.x * sc,
          -(box.min.y + size.y * 0.36) * sc, // Grip around lower 36%, ornate finial extends forward!
          -center.z * sc
        );
        wrapper.add(root);
        if (flipUpsideDown) {
          wrapper.rotation.z = Math.PI;
        }
        // Slight aesthetic roll so the ornate curved finial shows its best 3/4 silhouette!
        wrapper.rotation.y = 0.45;

        // Upgrade material PBR response for HDRI reflections & rich dark-bronze/carved-wood finish
        root.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.frustumCulled = false;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            if ('roughness' in m) m.roughness = 0.38;
            if ('metalness' in m) m.metalness = 0.32;
            if ('envMapIntensity' in m) m.envMapIntensity = 1.25;
            m.needsUpdate = true;
          });
        });

        this.modelMount.add(wrapper);

        // Measure final normalized crown tip Y so the glowing spell jewel floats cleanly right beyond the sculpted finial!
        wrapper.updateMatrixWorld(true);
        const finalBox = new THREE.Box3().setFromObject(wrapper);
        const crownY = Math.max(0.28, Math.min(0.48, (finalBox.max.y - wrapper.position.y) + 0.042));
        this.crownGroup.position.set(0, crownY, 0);
        this.loaded = true;
      };

      // Primary: 1,879-vertex Sculpted Arcane Staff! Fallback: 498-vertex Mage Staff
      loader.load(
        'assets/models/arcane_staff.glb',
        mountModel,
        undefined,
        () => {
          loader.load('assets/models/mage_staff.glb', mountModel);
        }
      );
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

      this._tmpColor.lerp(this._targetColor, Math.min(1, clampedDt * 8));
      this.crystalMat.color.copy(this._tmpColor);
      this.crystalMat.emissive.copy(this._tmpColor);
      this.haloMat.color.copy(this._tmpColor);
      this.tipSprite.material.color.copy(this._tmpColor);
      this.tipLight.color.copy(this._tmpColor);

      this.smoothAim.x += (this.aimNdc.x - this.smoothAim.x) * Math.min(1, clampedDt * 14);
      this.smoothAim.y += (this.aimNdc.y - this.smoothAim.y) * Math.min(1, clampedDt * 14);

      this.pokeAmt = Math.max(0, this.pokeAmt - clampedDt * 3.6);
      const lunge = Math.sin(this.pokeAmt * Math.PI);

      const idleX = Math.sin(elapsed * 1.8) * 0.005;
      const idleY = Math.cos(elapsed * 2.3) * 0.005;

      this.wandPivot.position.set(
        this.basePos.x + this.smoothAim.x * 0.14 + idleX,
        this.basePos.y + this.smoothAim.y * 0.10 + idleY + lunge * 0.028,
        this.basePos.z - lunge * 0.17
      );

      this.wandPivot.rotation.set(
        0.18 + this.smoothAim.y * 0.34 - lunge * 0.18,
        0.24 - this.smoothAim.x * 0.42,
        -0.14 - this.smoothAim.x * 0.12
      );

      // Animate glowing arcane gem & twin runic rings nestled inside the sculpted staff crown!
      this.tipCrystal.rotation.y = elapsed * 2.5 + lunge * 4.0;
      this.tipHalo.rotation.z = -elapsed * 2.8;
      this.tipHalo.rotation.x = Math.PI * 0.5 + Math.sin(elapsed * 2.0) * 0.38;
      this.tipHalo2.rotation.z = elapsed * 2.2;
      this.tipHalo2.rotation.x = Math.cos(elapsed * 1.9) * 0.5;
      const glowScale = 0.085 + Math.sin(elapsed * 4.8) * 0.012 + lunge * 0.11;
      this.tipSprite.scale.set(glowScale, glowScale, 1);
      this.crystalMat.emissiveIntensity = 1.45 + lunge * 2.4;
      this.tipLight.intensity = 0.45 + lunge * 1.9;
    }
  }

  window.GrimoireWandRig = GrimoireWandRig;
})();
