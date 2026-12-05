// Realistic 3D SkinnedMesh Bending Page-Turn Grimoire Book
// Core 30-segment Bone-Rigged Curved Paper Physics ported directly from open-source wass08/r3f-animated-book-slider-final (Wawa Sensei)
// Enhanced with 6 High-Res Illuminated Medieval Arcane Spell Spreads & Embossed Leather Binding!
(function () {
  const GRIMOIRE_SPELLS = [
    {
      id: 'fire',
      num: 'I',
      name: '炽焰烈阳',
      latin: 'IGNIS SOLARIS',
      colorHex: 0xff7b28,
      cssColor: '#ff8a3a',
      inkMain: '#8c2208',
      inkAccent: '#d46212',
      rune: '🜂',
      pageLeftTitle: '烈阳炎爆图录',
      pageRightTitle: '炽焰法阵 · 壹',
    },
    {
      id: 'lightning',
      num: 'II',
      name: '苍穹雷鸣',
      latin: 'FULMEN CAELI',
      colorHex: 0x4ed4ff,
      cssColor: '#56dcff',
      inkMain: '#0f4878',
      inkAccent: '#1b88c8',
      rune: '⚡',
      pageLeftTitle: '九霄落雷星象',
      pageRightTitle: '雷霆法阵 · 贰',
    },
    {
      id: 'ice',
      num: 'III',
      name: '凛冬冰华',
      latin: 'GLACIES AETERNA',
      colorHex: 0x86f0ff,
      cssColor: '#90f4ff',
      inkMain: '#18547a',
      inkAccent: '#2ca2d4',
      rune: '❄',
      pageLeftTitle: '六出寒晶秘纹',
      pageRightTitle: '霜华法阵 · 叁',
    },
    {
      id: 'cosmos',
      num: 'IV',
      name: '星界奇点',
      latin: 'SINGULARIS ASTRA',
      colorHex: 0xc278ff,
      cssColor: '#cc88ff',
      inkMain: '#421678',
      inkAccent: '#8638d8',
      rune: '✦',
      pageLeftTitle: '视界日蚀星轨',
      pageRightTitle: '虚空法阵 · 肆',
    },
    {
      id: 'wind',
      num: 'V',
      name: '翠风灵刃',
      latin: 'VENTUS LAMINA',
      colorHex: 0x4cf5b0,
      cssColor: '#56ffbc',
      inkMain: '#0e5e44',
      inkAccent: '#1ea878',
      rune: '🌀',
      pageLeftTitle: '回旋风轮星盘',
      pageRightTitle: '疾风法阵 · 伍',
    },
    {
      id: 'light',
      num: 'VI',
      name: '圣光星陨',
      latin: 'LUX CELESTIS',
      colorHex: 0xffe078,
      cssColor: '#ffe88c',
      inkMain: '#7a520a',
      inkAccent: '#c89218',
      rune: '☀',
      pageLeftTitle: '天穹星雨圣典',
      pageRightTitle: '圣光法阵 · 陆',
    },
  ];

  // Exact Wawa Sensei open-source SkinnedMesh Book physics constants!
  const EASING_FACTOR = 0.45;
  const EASING_FACTOR_FOLD = 0.28;
  const INSIDE_CURVE_STRENGTH = 0.19;
  const OUTSIDE_CURVE_STRENGTH = 0.055;
  const TURNING_CURVE_STRENGTH = 0.11;

  const PAGE_WIDTH = 1.24;
  const PAGE_HEIGHT = 1.66;
  const PAGE_DEPTH = 0.004;
  const PAGE_SEGMENTS = 30;
  const SEGMENT_WIDTH = PAGE_WIDTH / PAGE_SEGMENTS;

  function dampAngle(current, target, smoothTime, dt) {
    // Shortest-arc exponential angle damping matching maath/easing.dampAngle
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const t = 1 - Math.exp(-dt / Math.max(0.001, smoothTime * 0.28));
    return current + diff * t;
  }

  // Build shared 30-segment skin-weighted page geometry (direct port from Book_ref.jsx!)
  function createSkinnedPageGeometry() {
    const geo = new THREE.BoxGeometry(PAGE_WIDTH, PAGE_HEIGHT, PAGE_DEPTH, PAGE_SEGMENTS, 2);
    geo.translate(PAGE_WIDTH / 2, 0, 0);

    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    const skinIndexes = [];
    const skinWeights = [];

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const x = v.x;
      const skinIndex = Math.min(PAGE_SEGMENTS - 1, Math.max(0, Math.floor(x / SEGMENT_WIDTH)));
      const skinWeight = Math.min(1, Math.max(0, (x - skinIndex * SEGMENT_WIDTH) / SEGMENT_WIDTH));
      skinIndexes.push(skinIndex, skinIndex + 1, 0, 0);
      skinWeights.push(1 - skinWeight, skinWeight, 0, 0);
    }

    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndexes, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
    return geo;
  }

  // ==================== EXQUISITE ILLUMINATED GRIMOIRE PAGE ARTWORK GENERATOR ====================
  function paintParchmentBase(ctx, w, h, isLeftPage) {
    // Rich warm aged medieval vellum gradient
    const g = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.08, w * 0.5, h * 0.5, w * 0.78);
    g.addColorStop(0, '#f7ebd0');
    g.addColorStop(0.68, '#ead6ae');
    g.addColorStop(1, '#cfb382');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle organic parchment fibers & antique speckles
    for (let i = 0; i < 650; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120, 82, 36, 0.055)' : 'rgba(255, 248, 232, 0.08)';
      ctx.fillRect(px, py, 2 + Math.random() * 6, 1 + Math.random() * 2);
    }

    // Authentic Spine Gutter Shadow (inner edge darkens realistically toward the binding!)
    const spineGrad = isLeftPage
      ? ctx.createLinearGradient(w - 90, 0, w, 0)
      : ctx.createLinearGradient(0, 0, 90, 0);
    if (isLeftPage) {
      spineGrad.addColorStop(0, 'rgba(65, 38, 14, 0)');
      spineGrad.addColorStop(1, 'rgba(42, 22, 8, 0.46)');
    } else {
      spineGrad.addColorStop(0, 'rgba(42, 22, 8, 0.46)');
      spineGrad.addColorStop(1, 'rgba(65, 38, 14, 0)');
    }
    ctx.fillStyle = spineGrad;
    ctx.fillRect(isLeftPage ? w - 90 : 0, 0, 90, h);

    // Ornate Gilded Double Filigree Border + Corner Medallions
    ctx.strokeStyle = 'rgba(150, 102, 34, 0.75)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.strokeStyle = 'rgba(182, 130, 48, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    const corners = [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]];
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#d4a242';
      ctx.fill();
      ctx.strokeStyle = '#6c4214';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  function drawSpellIllustration(ctx, spell, cx, cy, rad) {
    ctx.save();
    ctx.translate(cx, cy);

    // Soft glowing illuminated backdrop aura
    const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, rad * 1.08);
    aura.addColorStop(0, spell.cssColor + '55');
    aura.addColorStop(0.65, spell.cssColor + '1c');
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 1.08, 0, Math.PI * 2);
    ctx.fill();

    // Outer arcane astrolabe rings & degree ticks
    ctx.strokeStyle = spell.inkMain;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r0 = i % 3 === 0 ? rad * 0.88 : rad * 0.93;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      ctx.stroke();
    }

    // Bespoke hand-drawn elemental artwork per spell!
    ctx.strokeStyle = spell.inkAccent;
    ctx.fillStyle = spell.inkMain;

    if (spell.id === 'fire') {
      // Solar Flame Phoenix Sunburst (16 blazing wavy flame tongues + solar orb)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-12, -rad * 0.34);
        ctx.quadraticCurveTo(18, -rad * 0.62, 0, -rad * 0.84);
        ctx.quadraticCurveTo(-16, -rad * 0.58, 12, -rad * 0.34);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(214, 78, 16, 0.72)' : 'rgba(242, 152, 36, 0.65)';
        ctx.fill();
        ctx.strokeStyle = spell.inkMain;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = '#e86814'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe284'; ctx.fill();
    } else if (spell.id === 'lightning') {
      // Celestial Storm Bolts & Twin Conductive Coils
      ctx.lineWidth = 3;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.save(); ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, -rad * 0.82);
        ctx.lineTo(18, -rad * 0.54);
        ctx.lineTo(-10, -rad * 0.36);
        ctx.lineTo(14, -rad * 0.14);
        ctx.lineTo(0, 0);
        ctx.strokeStyle = k % 2 === 0 ? '#0d5488' : '#2498d8';
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = '#48c8ff'; ctx.fill(); ctx.strokeStyle = spell.inkMain; ctx.stroke();
    } else if (spell.id === 'ice') {
      // Intricate 6-Fold Crystalline Snowflake Mandelbrot Engraving
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * Math.PI * 2);
        ctx.strokeStyle = spell.inkMain;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -rad * 0.82); ctx.stroke();
        [0.32, 0.54, 0.72].forEach((f, idx) => {
          const len = (3 - idx) * 18;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -rad * f); ctx.lineTo(-len, -rad * f - len * 0.7);
          ctx.moveTo(0, -rad * f); ctx.lineTo(len, -rad * f - len * 0.7);
          ctx.stroke();
        });
        ctx.restore();
      }
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * rad * 0.32, py = Math.sin(a) * rad * 0.32;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fillStyle = 'rgba(116, 224, 255, 0.55)'; ctx.fill(); ctx.stroke();
    } else if (spell.id === 'cosmos') {
      // Relativistic Eclipse & Nested Armillary Orbital Ellipses
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.rotate(i * 0.78);
        ctx.strokeStyle = i % 2 === 0 ? spell.inkMain : spell.inkAccent;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.82, rad * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      // Pitch-black singularity eclipse with gold-violet corona
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#a44eff'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.27, 0, Math.PI * 2);
      ctx.fillStyle = '#12081e'; ctx.fill();
      ctx.strokeStyle = '#ffd670'; ctx.lineWidth = 3.5; ctx.stroke();
    } else if (spell.id === 'wind') {
      // Golden-Emerald Logarithmic Hurricane Spiral & Wind Rose
      for (let s = 0; s < 3; s++) {
        ctx.save(); ctx.rotate((s / 3) * Math.PI * 2);
        ctx.beginPath();
        for (let k = 0; k < 64; k++) {
          const t = k / 63;
          const a = t * Math.PI * 2.4;
          const rr = t * rad * 0.82;
          if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.strokeStyle = s === 0 ? spell.inkMain : spell.inkAccent;
        ctx.lineWidth = 3.2; ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#36d69a'; ctx.fill(); ctx.stroke();
    } else {
      // Seraphic Starlight Sunburst & 8-Point Celestial Star
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
        const rr = i % 2 === 0 ? rad * 0.84 : rad * 0.28;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(235, 178, 42, 0.55)'; ctx.fill();
      ctx.strokeStyle = spell.inkMain; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#fff5cc'; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMagicCircleBlueprint(ctx, spell, cx, cy, rad) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = spell.inkMain;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.50, 0, Math.PI * 2); ctx.stroke();

    // Dual Sacred Geometric Triangles (Hexagram) + Square Overlay
    const drawPoly = (sides, r, rot, col) => {
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const a = rot + (i / sides) * Math.PI * 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    };
    drawPoly(3, rad * 0.84, -Math.PI * 0.5, spell.inkMain);
    drawPoly(3, rad * 0.84, Math.PI * 0.5, spell.inkAccent);
    drawPoly(6, rad * 0.50, 0, spell.inkMain);

    // Arcane Runes engraved between outer & middle rings!
    const runes = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ'];
    ctx.font = 'bold 26px serif';
    ctx.fillStyle = spell.inkMain;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    runes.forEach((rn, i) => {
      const a = (i / runes.length) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillText(rn, 0, -rad * 0.92);
      ctx.restore();
    });

    // Center Glowing Emblem
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = spell.cssColor + '55'; ctx.fill();
    ctx.strokeStyle = spell.inkMain; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.font = 'bold 46px "STKaiti", "KaiTi", serif';
    ctx.fillStyle = spell.inkMain;
    ctx.fillText(spell.name[0], 0, 2);
    ctx.restore();
  }

  function createSpellPageTexture(spell, isLeftPage) {
    const w = 768, h = 1024;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    paintParchmentBase(ctx, w, h, isLeftPage);

    // Page Roman numeral header
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(92, 56, 22, 0.78)';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`— CAPITULUM ${spell.num} —`, w * 0.5, 96);

    // Calligraphic Spell Title
    ctx.fillStyle = spell.inkMain;
    ctx.font = '900 54px "STKaiti", "KaiTi", "Noto Serif SC", serif';
    ctx.fillText(isLeftPage ? spell.name : spell.pageRightTitle, w * 0.5, 166);

    ctx.fillStyle = spell.inkAccent;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(spell.latin, w * 0.5, 206);

    // Decorative divider line
    ctx.strokeStyle = 'rgba(138, 92, 34, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(140, 228); ctx.lineTo(w - 140, 228); ctx.stroke();

    if (isLeftPage) {
      drawSpellIllustration(ctx, spell, w * 0.5, 515, 224);
      // Decorative ancient illuminated script lines (stylized visual ornament — NOT noisy tutorial text!)
      ctx.fillStyle = 'rgba(84, 52, 22, 0.75)';
      ctx.font = '600 28px "STKaiti", "KaiTi", serif';
      ctx.fillText(spell.pageLeftTitle, w * 0.5, 818);
      ctx.strokeStyle = 'rgba(110, 72, 32, 0.35)';
      ctx.lineWidth = 2;
      [856, 882, 908].forEach((yy, idx) => {
        const pad = 150 + idx * 36;
        ctx.beginPath(); ctx.moveTo(pad, yy); ctx.lineTo(w - pad, yy); ctx.stroke();
      });
    } else {
      drawMagicCircleBlueprint(ctx, spell, w * 0.5, 525, 232);
      ctx.fillStyle = 'rgba(84, 52, 22, 0.72)';
      ctx.font = 'italic 24px Georgia, serif';
      ctx.fillText(`✦  ${spell.latin}  ✦`, w * 0.5, 842);
      ctx.fillStyle = 'rgba(120, 78, 30, 0.6)';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText(`FOLIO ${spell.num}`, w * 0.5, 916);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function createLeatherCoverTexture(isFront) {
    const w = 768, h = 1024;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.8);
    g.addColorStop(0, '#361c18');
    g.addColorStop(0.7, '#221010');
    g.addColorStop(1, '#12080a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Embossed gold frame & brass corner brackets
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 8;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 64, w - 128, h - 128);

    if (isFront) {
      drawMagicCircleBlueprint(ctx, { name: '魔', cssColor: '#ffcb52', inkMain: '#e5b85c', inkAccent: '#b88228' }, w * 0.5, h * 0.46, 200);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe59c';
      ctx.font = '900 66px "STKaiti", "KaiTi", serif';
      ctx.fillText('魔导秘典', w * 0.5, 790);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // ==================== REALISTIC SKINNED 3D BOOK CLASS ====================
  class GrimoireBook3D {
    constructor() {
      this.group = new THREE.Group();
      this.bookPivot = new THREE.Group();
      this.bookPivot.rotation.y = -Math.PI * 0.5; // Matches Wawa Sensei Book orientation!
      this.group.add(this.bookPivot);

      this.spells = GRIMOIRE_SPELLS;
      this.spreadIndex = 0;      // 0..5 (corresponding to open pages 1..6!)
      this.targetPage = 1;       // Wawa Sensei page index (1 = Spread 1 open!)
      this.delayedPage = 1;
      this._stepTimer = null;

      const sharedPageGeo = createSkinnedPageGeometry();
      const edgeMatGold = new THREE.MeshStandardMaterial({ color: 0xd8b468, metalness: 0.45, roughness: 0.42 });
      const spineDark   = new THREE.MeshStandardMaterial({ color: 0x261410, roughness: 0.8 });
      const coverFront  = createLeatherCoverTexture(true);
      const coverBack   = createLeatherCoverTexture(false);

      // Build 7 physical double-sided sheets -> 6 lush double-page spell spreads!
      const sheetDefs = [];
      for (let i = 0; i <= GRIMOIRE_SPELLS.length; i++) {
        const frontTex = i === 0 ? coverFront : createSpellPageTexture(GRIMOIRE_SPELLS[i - 1], false);
        const backTex  = i === GRIMOIRE_SPELLS.length ? coverBack : createSpellPageTexture(GRIMOIRE_SPELLS[i], true);
        sheetDefs.push({ frontTex, backTex, isCover: i === 0 || i === GRIMOIRE_SPELLS.length });
      }

      this.sheets = [];
      sheetDefs.forEach((def, idx) => {
        const sheetGroup = new THREE.Group();
        const bones = [];
        for (let b = 0; b <= PAGE_SEGMENTS; b++) {
          const bone = new THREE.Bone();
          bone.position.x = b === 0 ? 0 : SEGMENT_WIDTH;
          if (b > 0) bones[b - 1].add(bone);
          bones.push(bone);
        }
        const skeleton = new THREE.Skeleton(bones);

        const frontMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: def.frontTex,
          roughness: def.isCover ? 0.58 : 0.72,
          metalness: def.isCover ? 0.18 : 0.04,
          emissive: new THREE.Color(0xffc060),
          emissiveIntensity: 0.0,
        });
        const backMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: def.backTex,
          roughness: def.isCover ? 0.58 : 0.72,
          metalness: def.isCover ? 0.18 : 0.04,
          emissive: new THREE.Color(0xffc060),
          emissiveIntensity: 0.0,
        });

        const mats = [edgeMatGold, spineDark, edgeMatGold, edgeMatGold, frontMat, backMat];
        const mesh = new THREE.SkinnedMesh(sharedPageGeo, mats);
        mesh.frustumCulled = false;
        mesh.add(skeleton.bones[0]);
        mesh.bind(skeleton);

        sheetGroup.add(mesh);
        this.bookPivot.add(sheetGroup);

        this.sheets.push({
          number: idx,
          group: sheetGroup,
          mesh,
          bones,
          frontMat,
          backMat,
          turnedAt: 0,
          lastOpened: idx < this.delayedPage,
        });
      });

      // Ornate Leather Spine Cradle beneath the open book
      const spineMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, PAGE_HEIGHT * 1.03, 14, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x2a1412, roughness: 0.65, metalness: 0.22 })
      );
      spineMesh.rotation.z = Math.PI * 0.5;
      spineMesh.rotation.y = Math.PI * 0.5;
      spineMesh.position.set(0, 0, -0.02);
      this.bookPivot.add(spineMesh);

      // Snap initial bone poses cleanly so Spread 1 is already gracefully open on frame 1!
      for (let step = 0; step < 30; step++) this.update(0.05, 0);
    }

    get currentSpell() {
      return this.spells[this.spreadIndex] || this.spells[0];
    }

    setSpread(idx) {
      const clamped = Math.max(0, Math.min(this.spells.length - 1, idx));
      if (clamped === this.spreadIndex) return false;
      this.spreadIndex = clamped;
      this.targetPage = clamped + 1;
      this._scheduleStep();
      return true;
    }

    nextSpread() {
      if (this.spreadIndex >= this.spells.length - 1) return false;
      return this.setSpread(this.spreadIndex + 1);
    }

    prevSpread() {
      if (this.spreadIndex <= 0) return false;
      return this.setSpread(this.spreadIndex - 1);
    }

    _scheduleStep() {
      clearTimeout(this._stepTimer);
      const advance = () => {
        if (this.delayedPage === this.targetPage) return;
        this.delayedPage += this.targetPage > this.delayedPage ? 1 : -1;
        if (this.delayedPage !== this.targetPage) {
          this._stepTimer = setTimeout(advance, 130);
        }
      };
      advance();
    }

    update(dt, elapsed) {
      const clampedDt = Math.min(dt, 0.05);
      const now = performance.now();
      const activeCol = new THREE.Color(this.currentSpell.colorHex);

      // Gentle levitation breathing of the floating Grimoire!
      this.bookPivot.position.y = Math.sin(elapsed * 1.8) * 0.018;

      for (let s = 0; s < this.sheets.length; s++) {
        const sh = this.sheets[s];
        const opened = this.delayedPage > sh.number;
        const isCurrentLeft  = sh.number === this.delayedPage - 1;
        const isCurrentRight = sh.number === this.delayedPage;

        // Subtle magical ink luminescence on the currently open spell spread!
        const wantEmis = (isCurrentLeft || isCurrentRight) ? (0.08 + 0.04 * Math.sin(elapsed * 3.5)) : 0.0;
        sh.frontMat.emissive.copy(activeCol);
        sh.backMat.emissive.copy(activeCol);
        sh.frontMat.emissiveIntensity += (wantEmis - sh.frontMat.emissiveIntensity) * 0.1;
        sh.backMat.emissiveIntensity  += (wantEmis - sh.backMat.emissiveIntensity) * 0.1;

        if (sh.lastOpened !== opened) {
          sh.turnedAt = now;
          sh.lastOpened = opened;
        }
        let turningTime = Math.min(480, now - sh.turnedAt) / 480;
        turningTime = Math.sin(turningTime * Math.PI);

        // Exact open-source Wawa Sensei 30-bone paper curl & fold equations!
        let targetRotation = opened ? -Math.PI / 2 : Math.PI / 2;
        targetRotation += THREE.MathUtils.degToRad(sh.number * 0.85);

        sh.mesh.position.z = -sh.number * PAGE_DEPTH + this.delayedPage * PAGE_DEPTH;

        const bones = sh.bones;
        for (let i = 0; i < bones.length; i++) {
          const target = i === 0 ? sh.group : bones[i];
          const insideCurveIntensity  = i < 8 ? Math.sin(i * 0.2 + 0.25) : 0;
          const outsideCurveIntensity = i >= 8 ? Math.cos(i * 0.3 + 0.09) : 0;
          const turningIntensity = Math.sin((i * Math.PI) / bones.length) * turningTime;

          const rotationAngle =
            INSIDE_CURVE_STRENGTH * insideCurveIntensity * targetRotation -
            OUTSIDE_CURVE_STRENGTH * outsideCurveIntensity * targetRotation +
            TURNING_CURVE_STRENGTH * turningIntensity * targetRotation;

          const foldRotationAngle = THREE.MathUtils.degToRad(Math.sign(targetRotation) * 2.4);
          target.rotation.y = dampAngle(target.rotation.y, rotationAngle, EASING_FACTOR, clampedDt);

          const foldIntensity = i > 8 ? Math.sin((i * Math.PI) / bones.length - 0.5) * turningTime : 0;
          target.rotation.x = dampAngle(target.rotation.x, foldRotationAngle * foldIntensity, EASING_FACTOR_FOLD, clampedDt);
        }
      }
    }
  }

  window.GRIMOIRE_SPELLS = GRIMOIRE_SPELLS;
  window.GrimoireBook3D = GrimoireBook3D;
})();
