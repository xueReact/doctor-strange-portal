// 《神明指尖 · 圣域试炼》 Complete 3-Wave + Boss Action-Magic Game Loop
// Features: Abyss Rift Portals, Sculpted Crystal Golems, Void Sovereign Boss,
// Genshin-style Elemental Reactions (融化 MELT / 超导 SUPERCONDUCT / 超载 OVERLOAD / 扩散 SWIRL),
// Telekinesis Boulder-Crush Synergy & Time-Rewind Shrine Healing!
(function () {
  const WAVE_DEFS = [
    {
      name: '第一波 · 深渊先遣',
      sub: '击碎侵袭神庙的深渊魔核',
      spawns: [
        { type: 'core', x: -16, z: -2, delay: 0.4 },
        { type: 'core', x: 16,  z: -6, delay: 1.4 },
        { type: 'core', x: -12, z: -24, delay: 2.6 },
        { type: 'core', x: 12,  z: -24, delay: 3.4 },
      ],
    },
    {
      name: '第二波 · 秘境重甲',
      sub: '利用 ❄️冰+🔥火融化 / ❄️冰+⚡雷超导 破防！',
      spawns: [
        { type: 'guardian', x: -18, z: -12, delay: 0.5 },
        { type: 'core',     x: 18,  z: -8,  delay: 1.5 },
        { type: 'guardian', x: 14,  z: -24, delay: 2.8 },
        { type: 'core',     x: -14, z: -26, delay: 3.6 },
        { type: 'core',     x: 0,   z: -6,  delay: 4.5 },
      ],
    },
    {
      name: '最终波 · 噬星魔神降临',
      sub: '击败深渊领主，守护左纳乌古代神庙！',
      spawns: [
        { type: 'boss', x: 0,   z: -16, delay: 0.6 },
        { type: 'core', x: -15, z: -14, delay: 3.2 },
        { type: 'core', x: 15,  z: -14, delay: 4.5 },
      ],
    },
  ];

  class AbyssTrialEngine {
    constructor(world, callbacks = {}) {
      this.world = world;
      this.cb = callbacks;

      this.active = false;
      this.waveIdx = 0;
      this.shrineHp = 100;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;
      this.reactionsCount = 0;
      this.defeatedCount = 0;
      this.totalWaveEnemies = 0;

      this.enemies = [];
      this.enemyMeshes = [];
      this.pendingTimers = [];
      this.shrinePos = new THREE.Vector3(0, 1.5, -29);
      this.bossRef = null;
      this.attackOrbs = [];
    }

    start() {
      this.stop(true);
      this.active = true;
      this.waveIdx = 0;
      this.shrineHp = 100;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;
      this.reactionsCount = 0;
      this.defeatedCount = 0;
      this._startWave(0);
      this._emitHud();
    }

    stop(silent = false) {
      this.active = false;
      this.pendingTimers.forEach((t) => clearTimeout(t));
      this.pendingTimers = [];
      this.enemies.forEach((e) => this.world.scene.remove(e.group));
      this.enemies = [];
      this.enemyMeshes = [];
      this.attackOrbs.forEach((o) => this.world.scene.remove(o.mesh));
      this.attackOrbs = [];
      this.bossRef = null;
      if (!silent) this._emitHud();
    }

    healShrine(amount = 22) {
      if (!this.active) return;
      this.shrineHp = Math.min(100, this.shrineHp + amount);
      this.world.combatText?.spawn(this.shrinePos, `💚 神庙修复 +${amount}%`, '#52ffba', true);
      this._emitHud();
    }

    _startWave(idx) {
      if (!this.active) return;
      this.waveIdx = idx;
      const def = WAVE_DEFS[idx];
      if (!def) {
        this._finishTrial(true);
        return;
      }
      this.totalWaveEnemies = def.spawns.length;
      this.cb.onWaveBanner?.(def.name, def.sub, idx === 2 ? '#ff62a8' : '#ffe078');
      if (idx === 2 && this.world.targetWeather?.id !== 'aurora') {
        this.world.setWeather('aurora');
      }

      def.spawns.forEach((sp) => {
        const timer = setTimeout(() => {
          if (this.active) this._spawnEnemy(sp.type, sp.x, sp.z);
        }, sp.delay * 1000);
        this.pendingTimers.push(timer);
      });
      this._emitHud();
    }

    _spawnEnemy(type, x, z) {
      const land = window.MagicLandscape;
      const gy = land ? land.getTerrainHeight(x, z) : 0;
      const isBoss = type === 'boss';
      const isGuard = type === 'guardian';

      const maxHp = isBoss ? 520 : isGuard ? 165 : 90;
      const baseH = isBoss ? 7.2 : isGuard ? 3.8 : 2.6;
      const radius = isBoss ? 3.4 : isGuard ? 1.85 : 1.3;
      const speed = isBoss ? 1.35 : isGuard ? 2.15 : 3.2;

      const group = new THREE.Group();
      group.position.set(x, gy + baseH, z);

      // Sculpted Multi-Ring Abyss Crystal Construct (zero external downloads, ultra-crisp PBR + emissive!)
      const coreCol = isBoss ? 0xff2878 : isGuard ? 0xff8424 : 0x9b48ff;
      const coreMat = new THREE.MeshStandardMaterial({
        color: isBoss ? 0x1b0824 : 0x181028,
        emissive: new THREE.Color(coreCol),
        emissiveIntensity: isBoss ? 1.65 : 1.15,
        roughness: 0.18,
        metalness: 0.72,
        flatShading: true,
      });

      const coreGeo = isBoss
        ? new THREE.IcosahedronGeometry(2.05, 1)
        : isGuard
        ? new THREE.OctahedronGeometry(1.25, 0)
        : new THREE.OctahedronGeometry(0.85, 0);
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.scale.set(1, isGuard ? 1.35 : 1.15, 1);
      group.add(core);

      // Orbiting Arcane Containment Rings
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xffe49a,
        emissive: new THREE.Color(coreCol),
        emissiveIntensity: 1.2,
        roughness: 0.25,
        metalness: 0.85,
      });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.92, isBoss ? 0.14 : 0.08, 10, 32), ringMat);
      group.add(ring1);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.18, isBoss ? 0.1 : 0.06, 8, 32), ringMat.clone());
      ring2.rotation.x = Math.PI * 0.45;
      group.add(ring2);

      // Floating Shoulder Shards for Guardians & Boss
      const shards = [];
      const shardCount = isBoss ? 6 : isGuard ? 4 : 0;
      for (let i = 0; i < shardCount; i++) {
        const sMesh = new THREE.Mesh(new THREE.ConeGeometry(isBoss ? 0.48 : 0.28, isBoss ? 1.8 : 1.1, 4), coreMat);
        const a = (i / shardCount) * Math.PI * 2;
        sMesh.position.set(Math.cos(a) * (radius * 1.25), 0, Math.sin(a) * (radius * 1.25));
        group.add(sMesh);
        shards.push({ mesh: sMesh, ang: a, rad: radius * 1.25 });
      }

      // Glowing Aura Halo Sprite
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.world.glowTexPurple,
          color: coreCol,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.setScalar(radius * 3.1);
      group.add(halo);

      this.world.scene.add(group);
      this.world.particles?.burst(group.position, 24, { color: coreCol, color2: 0xffffff, speed: 9, size: 1.3, tile: [4, 6] });

      const enemy = {
        id: Math.random().toString(36).slice(2),
        type,
        label: isBoss ? '噬星魔神 · 深渊领主' : isGuard ? '深渊重甲魔像' : '深渊魔核',
        group,
        core,
        coreMat,
        ring1,
        ring2,
        shards,
        halo,
        hp: maxHp,
        maxHp,
        radius,
        baseH,
        speed,
        aura: null,       // 'cryo' | 'pyro' | 'electro' | null
        auraTimer: 0,
        hitFlash: 0,
        attackCooldown: isBoss ? 3.2 : 2.2,
        alive: true,
        phase: Math.random() * Math.PI * 2,
      };

      group.traverse((o) => {
        if (o.isMesh) {
          o.userData.abyssEnemy = enemy;
          this.enemyMeshes.push(o);
        }
      });

      this.enemies.push(enemy);
      if (isBoss) this.bossRef = enemy;
      this._emitHud();
    }

    // Apply Elemental Damage + Genshin-Style Elemental Reactions to Enemies!
    damageEnemy(enemy, baseDmg, element = 'physical', hitPos = null) {
      if (!enemy || !enemy.alive || !this.active) return;

      let mult = 1.0;
      let reactionName = null;
      let reactionCol = '#ffe878';
      const pos = hitPos || enemy.group.position;

      // Check Genshin-Style Elemental Reactions!
      if (enemy.aura === 'cryo' && element === 'fire') {
        mult = 1.8;
        reactionName = '🔥 融化 MELT ×1.8';
        reactionCol = '#ff8838';
        enemy.aura = null;
        this.world.particles?.burst(pos, 26, { color: 0xff6a1a, color2: 0xd8f8ff, speed: 14, size: 1.8, tile: [1, 6, 7] });
      } else if (enemy.aura === 'cryo' && element === 'lightning') {
        mult = 1.6;
        reactionName = '⚡ 超导碎裂 ×1.6';
        reactionCol = '#68f2ff';
        enemy.aura = null;
        this.world.particles?.burst(pos, 28, { color: 0x52e4ff, color2: 0xffffff, speed: 16, size: 1.6, tile: [2, 3, 6] });
        // Superconduct chain shockwave damages nearby enemies!
        this.enemies.forEach((other) => {
          if (other !== enemy && other.alive && other.group.position.distanceTo(pos) < 12) {
            other.hp -= Math.round(baseDmg * 0.45);
            other.hitFlash = 1;
          }
        });
      } else if ((enemy.aura === 'pyro' && element === 'lightning') || (enemy.aura === 'electro' && element === 'fire')) {
        mult = 1.5;
        reactionName = '💥 超载爆炸 ×1.5';
        reactionCol = '#ff5488';
        enemy.aura = null;
        this.world.particles?.burst(pos, 30, { color: 0xff4268, color2: 0xffe466, speed: 18, size: 1.9, tile: [1, 4, 6] });
        this.world._spawnShockwave(pos, 0xff5288, 10, 0.48);
      } else if (enemy.aura && element === 'nature') {
        mult = 1.35;
        reactionName = '🌪 元素扩散 SWIRL';
        reactionCol = '#52ffba';
        const spreadAura = enemy.aura;
        this.enemies.forEach((other) => {
          if (other !== enemy && other.alive && other.group.position.distanceTo(pos) < 14) {
            other.aura = spreadAura;
            other.auraTimer = 6.5;
            other.hp -= Math.round(baseDmg * 0.4);
          }
        });
      } else if (element === 'ice') {
        enemy.aura = 'cryo';
        enemy.auraTimer = 8.0;
      } else if (element === 'fire') {
        enemy.aura = 'pyro';
        enemy.auraTimer = 7.0;
      } else if (element === 'lightning') {
        enemy.aura = 'electro';
        enemy.auraTimer = 6.5;
      }

      const finalDmg = Math.max(1, Math.round(baseDmg * mult));
      enemy.hp = Math.max(0, enemy.hp - finalDmg);
      enemy.hitFlash = 1.0;

      // Combo & Score
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboTimer = 4.5;
      this.score += finalDmg * (reactionName ? 3 : 2) + this.combo * 8;

      if (reactionName) {
        this.reactionsCount++;
        this.world.combatText?.spawn(pos, `${reactionName} -${finalDmg}`, reactionCol, true);
      } else {
        const dmgCol = element === 'ice' ? '#8ef4ff' : element === 'lightning' ? '#58e2ff' : element === 'cosmos' ? '#d47aff' : element === 'fire' ? '#ff8832' : '#ffe878';
        this.world.combatText?.spawn(pos, `-${finalDmg}`, dmgCol, finalDmg >= 110);
      }

      if (enemy.hp <= 0) {
        this._defeatEnemy(enemy);
      }
      this._emitHud();
    }

    damageArea(center, radius, baseDmg, element = 'physical') {
      if (!this.active) return;
      this.enemies.slice().forEach((e) => {
        if (!e.alive) return;
        const d = e.group.position.distanceTo(center);
        if (d <= radius + e.radius) {
          const falloff = Math.max(0.45, 1 - d / (radius + e.radius + 2));
          this.damageEnemy(e, Math.round(baseDmg * falloff), element, e.group.position);
        }
      });
    }

    _defeatEnemy(enemy) {
      enemy.alive = false;
      this.defeatedCount++;
      this.score += enemy.type === 'boss' ? 1500 : enemy.type === 'guardian' ? 420 : 180;
      this.world.particles?.burst(enemy.group.position, enemy.type === 'boss' ? 65 : 28, {
        color: enemy.type === 'boss' ? 0xff4288 : 0xffe478,
        color2: 0x52ffca,
        speed: enemy.type === 'boss' ? 22 : 13,
        size: enemy.type === 'boss' ? 2.4 : 1.5,
        tile: [4, 6, 12],
      });
      this.world._spawnShockwave(enemy.group.position, 0xffe078, enemy.type === 'boss' ? 24 : 10, 0.6);
      this.world.audio?.playShatter?.(false);
      this.world.scene.remove(enemy.group);

      // Remove meshes from raycast list
      this.enemyMeshes = this.enemyMeshes.filter((m) => m.userData?.abyssEnemy !== enemy);
      if (this.bossRef === enemy) this.bossRef = null;

      // Check if wave cleared!
      const remaining = this.enemies.filter((e) => e.alive).length;
      if (remaining === 0 && this.pendingTimers.length === 0) {
        // Wait briefly in case staggered spawns are still queued
      }
      // Track spawned vs total for current wave
      const waveDef = WAVE_DEFS[this.waveIdx];
      const allSpawned = this.enemies.length >= (waveDef?.spawns.length || 0);
      if (allSpawned && remaining === 0) {
        this.enemies = [];
        const nextIdx = this.waveIdx + 1;
        if (nextIdx >= WAVE_DEFS.length) {
          this._finishTrial(true);
        } else {
          this.cb.onWaveBanner?.(`✨ 第 ${this.waveIdx + 1} 波肃清！`, '下一波深渊魔物 3 秒后抵达（按 R 或风拳可修复神庙）', '#52ffba');
          const t = setTimeout(() => { if (this.active) this._startWave(nextIdx); }, 3200);
          this.pendingTimers.push(t);
        }
      }
      this._emitHud();
    }

    _finishTrial(victory) {
      this.active = false;
      this.pendingTimers.forEach((t) => clearTimeout(t));
      this.pendingTimers = [];
      const rank = !victory ? 'B' : this.score >= 4200 && this.shrineHp >= 75 ? 'SSS' : this.score >= 2800 ? 'S' : 'A';
      this.cb.onTrialComplete?.({
        victory,
        rank,
        score: this.score,
        maxCombo: this.maxCombo,
        reactions: this.reactionsCount,
        defeated: this.defeatedCount,
        shrineHp: Math.round(this.shrineHp),
      });
      this._emitHud();
    }

    _emitHud() {
      const aliveCount = this.enemies.filter((e) => e.alive).length;
      this.cb.onTrialHud?.({
        active: this.active,
        wave: this.waveIdx + 1,
        totalWaves: WAVE_DEFS.length,
        alive: aliveCount,
        shrineHp: Math.round(this.shrineHp),
        score: this.score,
        combo: this.combo,
        boss: this.bossRef && this.bossRef.alive
          ? { name: this.bossRef.label, hp: Math.round(this.bossRef.hp), maxHp: this.bossRef.maxHp }
          : null,
      });
    }

    update(dt, elapsed) {
      if (!this.active) return;

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
          this._emitHud();
        }
      }

      if (this.world.timeFrozen || this.world.timeScrubbing) return;

      const land = window.MagicLandscape;
      let hudDirty = false;

      // Update active Abyss Constructs
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.alive) continue;

        if (e.auraTimer > 0) {
          e.auraTimer -= dt;
          if (e.auraTimer <= 0) e.aura = null;
        }
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);

        // Animate spinning crystal rings & aura color
        const frozenSlow = e.aura === 'cryo' ? 0.35 : 1.0;
        e.core.rotation.y += dt * 1.4 * frozenSlow;
        e.ring1.rotation.z += dt * 2.1 * frozenSlow;
        e.ring1.rotation.x = Math.sin(elapsed * 1.6 + e.phase) * 0.4;
        e.ring2.rotation.y -= dt * 1.7 * frozenSlow;
        e.shards.forEach((s) => {
          s.ang += dt * 1.5 * frozenSlow;
          s.mesh.position.set(Math.cos(s.ang) * s.rad, Math.sin(elapsed * 2.5 + s.ang) * 0.5, Math.sin(s.ang) * s.rad);
          s.mesh.rotation.y = -s.ang;
        });

        // Visual aura feedback
        if (e.hitFlash > 0.05) {
          e.coreMat.emissive.setHex(0xffffff);
          e.coreMat.emissiveIntensity = 2.6;
        } else if (e.aura === 'cryo') {
          e.coreMat.emissive.setHex(0x62e8ff);
          e.coreMat.emissiveIntensity = 1.6;
        } else if (e.aura === 'pyro') {
          e.coreMat.emissive.setHex(0xff5214);
          e.coreMat.emissiveIntensity = 1.8;
        } else if (e.aura === 'electro') {
          e.coreMat.emissive.setHex(0x88d4ff);
          e.coreMat.emissiveIntensity = 1.7;
        } else {
          e.coreMat.emissive.setHex(e.type === 'boss' ? 0xff2878 : e.type === 'guardian' ? 0xff8424 : 0x9b48ff);
          e.coreMat.emissiveIntensity = e.type === 'boss' ? 1.65 : 1.15;
        }

        // Move toward Zonai Ancient Shrine (Boss hovers menacingly in front of Shrine & fires void orbs!)
        const toShrine = this.shrinePos.clone().sub(e.group.position);
        const horizDist = Math.hypot(toShrine.x, toShrine.z);
        const stopDist = e.type === 'boss' ? 12.5 : 4.2;
        if (horizDist > stopDist) {
          const step = e.speed * frozenSlow * dt;
          e.group.position.x += (toShrine.x / horizDist) * step;
          e.group.position.z += (toShrine.z / horizDist) * step;
        } else {
          // Attack the Shrine!
          e.attackCooldown -= dt * frozenSlow;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.type === 'boss' ? 3.0 : 2.6;
            const dmg = e.type === 'boss' ? 9 : e.type === 'guardian' ? 6 : 4;
            this.shrineHp = Math.max(0, this.shrineHp - dmg);
            this.world._spawnShockwave(this.shrinePos, 0xff3268, 7.5, 0.45);
            this.world.combatText?.spawn(this.shrinePos, `⚠️ 神庙受袭 -${dmg}%`, '#ff587a', false);
            hudDirty = true;
            if (this.shrineHp <= 0) {
              this._finishTrial(false);
              return;
            }
          }
        }
        const gy = land ? land.getTerrainHeight(e.group.position.x, e.group.position.z) : 0;
        e.group.position.y = gy + e.baseH + Math.sin(elapsed * 2.2 + e.phase) * 0.55;

        // Check if player threw a heavy Telekinesis pillar/boulder into this enemy -> CRUSH!
        for (let j = 0; j < this.world.entities.length; j++) {
          const ent = this.world.entities[j];
          if (ent.state !== 'dynamic' || ent.vel.lengthSq() < 36) continue;
          if (ent.group.position.distanceTo(e.group.position) < ent.radius + e.radius + 1.2) {
            const crushDmg = Math.min(165, Math.round(65 + ent.mass * 6));
            this.damageEnemy(e, crushDmg, 'cosmos', e.group.position);
            this.world.combatText?.spawn(e.group.position, `🪨 重力砸击 -${crushDmg}`, '#ffe272', true);
            ent.vel.multiplyScalar(0.35);
            break;
          }
        }
      }

      if (hudDirty) this._emitHud();
    }
  }

  window.AbyssTrialEngine = AbyssTrialEngine;
})();
