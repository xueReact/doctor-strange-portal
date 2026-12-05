// Realistic 3D SkinnedMesh Bending Page-Turn Grimoire Book (ZERO Specular Glare + 10 Original Fantasy Spells!)
// Core 30-segment Bone-Rigged Curved Paper Physics ported from open-source wass08/r3f-animated-book-slider-final
(function () {
  const GRIMOIRE_SPELLS = [
    {
      id: 'patronus',
      num: 'I',
      name: '守护神咒',
      latin: 'EXPECTO PATRONUM',
      colorHex: 0x8ef2ff,
      cssColor: '#8ef2ff',
      inkMain: '#134c70',
      inkAccent: '#2b95c8',
      pageLeftTitle: '银雾圣鹿图鉴',
      pageRightTitle: '守护法阵 · 壹',
    },
    {
      id: 'phoenix',
      num: 'II',
      name: '凤凰涅槃',
      latin: 'PHOENIX ASCENSION',
      colorHex: 0xff8c2b,
      cssColor: '#ff9638',
      inkMain: '#8e2408',
      inkAccent: '#d66814',
      pageLeftTitle: '赤金凤翼秘卷',
      pageRightTitle: '涅槃法阵 · 贰',
    },
    {
      id: 'butterfly',
      num: 'III',
      name: '幻蝶星梦',
      latin: 'PAPILLON LUMINA',
      colorHex: 0x70c8ff,
      cssColor: '#76ceff',
      inkMain: '#28367c',
      inkAccent: '#5c66e0',
      pageLeftTitle: '星翼幻蝶图录',
      pageRightTitle: '梦境法阵 · 叁',
    },
    {
      id: 'swords',
      num: 'IV',
      name: '万剑归宗',
      latin: 'GLADIUS AETHER',
      colorHex: 0xffe072,
      cssColor: '#ffe27c',
      inkMain: '#6e4908',
      inkAccent: '#c48d18',
      pageLeftTitle: '御剑星河剑谱',
      pageRightTitle: '剑阵图录 · 肆',
    },
    {
      id: 'sakura',
      num: 'V',
      name: '樱舞千华',
      latin: 'SAKURA TEMPEST',
      colorHex: 0xff8ec8,
      cssColor: '#ff98ce',
      inkMain: '#8a1e52',
      inkAccent: '#d44c8a',
      pageLeftTitle: '绯樱流风绘卷',
      pageRightTitle: '花舞法阵 · 伍',
    },
    {
      id: 'prism',
      num: 'VI',
      name: '棱镜折光',
      latin: 'PRISMA REFRACTIO',
      colorHex: 0xffffff,
      cssColor: '#b8f4ff',
      inkMain: '#264468',
      inkAccent: '#c452b8',
      pageLeftTitle: '七彩分光圣镜',
      pageRightTitle: '折光法阵 · 陆',
    },
    {
      id: 'chains',
      num: 'VII',
      name: '暗影锁链',
      latin: 'UMBRA CATENA',
      colorHex: 0xd648ff,
      cssColor: '#dc5eff',
      inkMain: '#4e1068',
      inkAccent: '#a224b8',
      pageLeftTitle: '猩红缚魂铁索',
      pageRightTitle: '禁锢法阵 · 柒',
    },
    {
      id: 'leviosa',
      num: 'VIII',
      name: '羽加迪姆',
      latin: 'WINGARDIUM LEVIOSA',
      colorHex: 0xc298ff,
      cssColor: '#c8a2ff',
      inkMain: '#422478',
      inkAccent: '#865ad4',
      pageLeftTitle: '浮空羽翼咒文',
      pageRightTitle: '悬浮法阵 · 捌',
    },
    {
      id: 'dragon',
      num: 'IX',
      name: '龙息吐焰',
      latin: 'DRACONIS BREATH',
      colorHex: 0x42ffb2,
      cssColor: '#4effb8',
      inkMain: '#0e5842',
      inkAccent: '#1ca676',
      pageLeftTitle: '碧炎苍龙吐息',
      pageRightTitle: '龙炎法阵 · 玖',
    },
    {
      id: 'aurora',
      num: 'X',
      name: '星海极光',
      latin: 'ASTRALIS AURORA',
      colorHex: 0x58ffe0,
      cssColor: '#66ffe4',
      inkMain: '#124a5e',
      inkAccent: '#28a496',
      pageLeftTitle: '极夜星幕天象',
      pageRightTitle: '星穹法阵 · 拾',
    },
  ];

  // Exact open-source Wawa Sensei SkinnedMesh curved paper physics constants
  const EASING_FACTOR = 0.44;
  const EASING_FACTOR_FOLD = 0.28;
  const INSIDE_CURVE_STRENGTH = 0.19;
  const OUTSIDE_CURVE_STRENGTH = 0.055;
  const TURNING_CURVE_STRENGTH = 0.11;

  const PAGE_WIDTH = 1.24;
  const PAGE_HEIGHT = 1.66;
  const PAGE_DEPTH = 0.0034;
  const PAGE_SEGMENTS = 30;
  const SEGMENT_WIDTH = PAGE_WIDTH / PAGE_SEGMENTS;

  function dampAngle(current, target, smoothTime, dt) {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const t = 1 - Math.exp(-dt / Math.max(0.001, smoothTime * 0.28));
    return current + diff * t;
  }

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

  // ==================== ILLUMINATED MEDIEVAL PARCHMENT PAGE ARTWORK ====================
  function paintParchmentBase(ctx, w, h, isLeftPage) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.08, w * 0.5, h * 0.5, w * 0.78);
    g.addColorStop(0, '#f5e8cb');
    g.addColorStop(0.68, '#e6d2a8');
    g.addColorStop(1, '#c8ac7a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle organic vellum paper fibers
    for (let i = 0; i < 650; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(116, 78, 34, 0.05)' : 'rgba(255, 248, 232, 0.07)';
      ctx.fillRect(px, py, 2 + Math.random() * 6, 1 + Math.random() * 2);
    }

    // Authentic spine crease shadow
    const spineGrad = isLeftPage
      ? ctx.createLinearGradient(w - 92, 0, w, 0)
      : ctx.createLinearGradient(0, 0, 92, 0);
    if (isLeftPage) {
      spineGrad.addColorStop(0, 'rgba(55, 32, 12, 0)');
      spineGrad.addColorStop(1, 'rgba(38, 18, 6, 0.48)');
    } else {
      spineGrad.addColorStop(0, 'rgba(38, 18, 6, 0.48)');
      spineGrad.addColorStop(1, 'rgba(55, 32, 12, 0)');
    }
    ctx.fillStyle = spineGrad;
    ctx.fillRect(isLeftPage ? w - 92 : 0, 0, 92, h);

    // Ornate Gilded Double Filigree Frame + Corner Medallions
    ctx.strokeStyle = 'rgba(146, 98, 32, 0.78)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.strokeStyle = 'rgba(182, 130, 48, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]].forEach(([cx, cy]) => {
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

    // Outer astrolabe ring & compass ticks
    ctx.strokeStyle = spell.inkMain;
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r0 = i % 3 === 0 ? rad * 0.88 : rad * 0.93;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      ctx.stroke();
    }

    ctx.strokeStyle = spell.inkMain;
    ctx.fillStyle = spell.inkAccent;

    if (spell.id === 'patronus') {
      // Ethereal Silver Stag Antlers + Protective Halo Crest
      ctx.strokeStyle = '#1d6f9e';
      ctx.lineWidth = 4.2;
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * 16, 48);
        ctx.quadraticCurveTo(side * 58, -12, side * 124, -108);
        ctx.stroke();
        [[-10, 0.35], [-44, 0.62], [-78, 0.85]].forEach(([yOff, t]) => {
          const bx = side * (16 + t * 108);
          const by = 48 - t * 156;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx - side * 26, by - 44);
          ctx.stroke();
        });
      });
      // Stag head silhouette
      ctx.beginPath();
      ctx.moveTo(0, 128);
      ctx.lineTo(-34, 42);
      ctx.lineTo(0, 12);
      ctx.lineTo(34, 42);
      ctx.closePath();
      ctx.fillStyle = 'rgba(84, 206, 240, 0.55)';
      ctx.fill();
      ctx.strokeStyle = spell.inkMain;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (spell.id === 'phoenix') {
      // Spread-Winged Golden-Crimson Fire Phoenix!
      [-1, 1].forEach((s) => {
        for (let f = 0; f < 5; f++) {
          ctx.beginPath();
          ctx.moveTo(0, 10 - f * 8);
          ctx.quadraticCurveTo(s * (75 + f * 18), -75 + f * 24, s * (168 - f * 12), -36 + f * 34);
          ctx.quadraticCurveTo(s * (92 + f * 8), 18 + f * 18, 0, 32 + f * 8);
          ctx.fillStyle = f % 2 === 0 ? 'rgba(220, 74, 16, 0.62)' : 'rgba(244, 160, 32, 0.56)';
          ctx.fill();
          ctx.strokeStyle = spell.inkMain;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
      // Tail plumage & phoenix head
      ctx.beginPath();
      ctx.moveTo(0, -108); ctx.lineTo(22, -26); ctx.lineTo(0, 148); ctx.lineTo(-22, -26); ctx.closePath();
      ctx.fillStyle = '#e8821c'; ctx.fill(); ctx.stroke();
    } else if (spell.id === 'butterfly') {
      // Symmetrical Illuminated Star-Wing Butterfly
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.bezierCurveTo(s * 92, -162, s * 195, -52, s * 116, 26);
        ctx.bezierCurveTo(s * 68, 42, s * 28, 12, 0, 12);
        ctx.fillStyle = 'rgba(82, 166, 244, 0.55)';
        ctx.fill(); ctx.lineWidth = 3; ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.bezierCurveTo(s * 88, 22, s * 136, 134, s * 42, 136);
        ctx.bezierCurveTo(s * 14, 128, s * 10, 68, 0, 48);
        ctx.fillStyle = 'rgba(136, 98, 236, 0.52)';
        ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = spell.inkMain;
      ctx.fillRect(-5, -56, 10, 126);
    } else if (spell.id === 'swords') {
      // Halo of 8 Radiating Flying Celestial Greatswords!
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(0, -rad * 0.84);
        ctx.lineTo(10, -rad * 0.34);
        ctx.lineTo(0, -rad * 0.28);
        ctx.lineTo(-10, -rad * 0.34);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(222, 168, 38, 0.72)' : 'rgba(116, 194, 220, 0.65)';
        ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
        // Crossguard
        ctx.beginPath();
        ctx.moveTo(-22, -rad * 0.34); ctx.lineTo(22, -rad * 0.34);
        ctx.lineWidth = 4; ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c84b'; ctx.fill(); ctx.stroke();
    } else if (spell.id === 'sakura') {
      // 5-Petal Blossoming Sakura Crest + Swirling Petal Arc
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i / 5) * Math.PI * 2 - Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.bezierCurveTo(-56, -72, -46, -152, -10, -162);
        ctx.lineTo(0, -138);
        ctx.lineTo(10, -162);
        ctx.bezierCurveTo(46, -152, 56, -72, 0, -14);
        ctx.fillStyle = 'rgba(232, 104, 164, 0.55)';
        ctx.fill(); ctx.lineWidth = 2.6; ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#f8d26a'; ctx.fill(); ctx.stroke();
    } else if (spell.id === 'prism') {
      // Optical Crystal Prism Refracting 7 Rainbow Rays!
      const rainbow = ['#e23838', '#f08624', '#e8c824', '#30b858', '#2c9ee0', '#4852c8', '#983cd4'];
      rainbow.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(22, -12 + i * 4);
        ctx.lineTo(rad * 0.84, -96 + i * 32);
        ctx.stroke();
      });
      // Incoming white-gold ray
      ctx.strokeStyle = '#6c5218';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-rad * 0.84, 24); ctx.lineTo(-24, 4); ctx.stroke();
      // Crystal triangle prism
      ctx.beginPath();
      ctx.moveTo(0, -96); ctx.lineTo(86, 68); ctx.lineTo(-86, 68); ctx.closePath();
      ctx.fillStyle = 'rgba(210, 242, 255, 0.72)'; ctx.fill();
      ctx.strokeStyle = spell.inkMain; ctx.lineWidth = 3.5; ctx.stroke();
    } else if (spell.id === 'chains') {
      // Interlocking Arcane Runic Chains Crossing a Violet Seal
      [-0.65, 0.65].forEach((rot) => {
        ctx.save();
        ctx.rotate(rot);
        for (let k = -3; k <= 3; k++) {
          ctx.strokeStyle = k % 2 === 0 ? spell.inkMain : spell.inkAccent;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(k * 42, 0, 28, 14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(182, 48, 224, 0.65)'; ctx.fill();
      ctx.strokeStyle = '#380a4c'; ctx.lineWidth = 3; ctx.stroke();
    } else if (spell.id === 'leviosa') {
      // Floating Enchanted Quills / Feather & Levitation Spiral Waves
      for (let r = 0; r < 3; r++) {
        ctx.strokeStyle = r % 2 === 0 ? spell.inkMain : spell.inkAccent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 62 - r * 44, 128 - r * 24, 26 - r * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.save();
      ctx.rotate(-0.42);
      ctx.beginPath();
      ctx.moveTo(0, 118);
      ctx.quadraticCurveTo(-54, 16, 0, -138);
      ctx.quadraticCurveTo(54, 16, 0, 118);
      ctx.fillStyle = 'rgba(176, 134, 248, 0.6)';
      ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 134); ctx.lineTo(0, -132); ctx.stroke();
      ctx.restore();
    } else if (spell.id === 'dragon') {
      // Coiled Jade-Flame Dragon Crest & Spiralling Fire Rings
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#14845e' : '#d69018';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 44 + i * 32, i * 0.9, i * 0.9 + Math.PI * 1.45);
        ctx.stroke();
      }
      // Dragon head glyph
      ctx.beginPath();
      ctx.moveTo(0, -84); ctx.lineTo(54, 18); ctx.lineTo(0, 74); ctx.lineTo(-54, 18); ctx.closePath();
      ctx.fillStyle = 'rgba(46, 206, 146, 0.62)'; ctx.fill();
      ctx.strokeStyle = spell.inkMain; ctx.lineWidth = 3; ctx.stroke();
    } else {
      // Aurora Borealis Ribbons & Crescent Moon + Shooting Stars
      for (let wv = 0; wv < 4; wv++) {
        ctx.beginPath();
        for (let x = -150; x <= 150; x += 12) {
          const y = -68 + wv * 42 + Math.sin(x * 0.032 + wv) * 28;
          if (x === -150) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wv % 2 === 0 ? '#1ca68e' : '#5868d8';
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fillStyle = '#e8f8ff'; ctx.fill(); ctx.strokeStyle = spell.inkMain; ctx.lineWidth = 3; ctx.stroke();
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

    const runes = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ'];
    ctx.font = 'bold 26px serif';
    ctx.fillStyle = spell.inkMain;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    runes.forEach((rn, i) => {
      ctx.save();
      ctx.rotate((i / runes.length) * Math.PI * 2);
      ctx.fillText(rn, 0, -rad * 0.92);
      ctx.restore();
    });

    ctx.beginPath(); ctx.arc(0, 0, rad * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = spell.cssColor + '44'; ctx.fill();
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

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(92, 56, 22, 0.78)';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`— CAPITULUM ${spell.num} —`, w * 0.5, 96);

    ctx.fillStyle = spell.inkMain;
    ctx.font = '900 54px "STKaiti", "KaiTi", "Noto Serif SC", serif';
    ctx.fillText(isLeftPage ? spell.name : spell.pageRightTitle, w * 0.5, 166);

    ctx.fillStyle = spell.inkAccent;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(spell.latin, w * 0.5, 206);

    ctx.strokeStyle = 'rgba(138, 92, 34, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(140, 228); ctx.lineTo(w - 140, 228); ctx.stroke();

    if (isLeftPage) {
      drawSpellIllustration(ctx, spell, w * 0.5, 515, 224);
      ctx.fillStyle = 'rgba(84, 52, 22, 0.78)';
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
      ctx.fillStyle = 'rgba(120, 78, 30, 0.62)';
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
      this.bookPivot.rotation.y = -Math.PI * 0.5;
      this.group.add(this.bookPivot);

      this.spells = GRIMOIRE_SPELLS;
      this.spreadIndex = 0; // 0..9 -> 10 unique double-page spells!
      this.targetPage = 1;
      this.delayedPage = 1;
      this._stepTimer = null;

      const sharedPageGeo = createSkinnedPageGeometry();
      const edgeMatGold = new THREE.MeshStandardMaterial({ color: 0xc8a45a, metalness: 0.35, roughness: 0.55 });
      const spineDark   = new THREE.MeshStandardMaterial({ color: 0x24120e, roughness: 0.92, metalness: 0.0 });
      const coverFront  = createLeatherCoverTexture(true);
      const coverBack   = createLeatherCoverTexture(false);

      // 11 double-sided sheets -> 10 richly illustrated spell spreads!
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

        // TRUE MATTE ANTIQUE VELLUM: roughness 0.98, metalness 0.0, envMapIntensity 0.08 -> ZERO white glare dot on paper!
        const frontMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: def.frontTex,
          roughness: def.isCover ? 0.72 : 0.98,
          metalness: def.isCover ? 0.10 : 0.0,
          envMapIntensity: def.isCover ? 0.35 : 0.08,
          emissive: new THREE.Color(0x000000),
          emissiveIntensity: 0.0,
        });
        const backMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: def.backTex,
          roughness: def.isCover ? 0.72 : 0.98,
          metalness: def.isCover ? 0.10 : 0.0,
          envMapIntensity: def.isCover ? 0.35 : 0.08,
          emissive: new THREE.Color(0x000000),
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

      // Ornate Leather Spine Cradle tucked cleanly behind vertical spine crease
      const spineMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, PAGE_HEIGHT * 1.02, 12),
        new THREE.MeshStandardMaterial({ color: 0x26120e, roughness: 0.86, metalness: 0.08 })
      );
      spineMesh.position.set(0, 0, -0.068);
      this.bookPivot.add(spineMesh);

      // Snap initial bone poses so Spread 1 is gracefully open on frame 1!
      for (let step = 0; step < 32; step++) this.update(0.05, 0);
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
          this._stepTimer = setTimeout(advance, 120);
        }
      };
      advance();
    }

    update(dt, elapsed) {
      const clampedDt = Math.min(dt, 0.05);
      const now = performance.now();

      // Gentle levitation breathing of the floating Grimoire
      this.bookPivot.position.y = Math.sin(elapsed * 1.7) * 0.014;

      for (let s = 0; s < this.sheets.length; s++) {
        const sh = this.sheets[s];
        const opened = this.delayedPage > sh.number;

        if (sh.lastOpened !== opened) {
          sh.turnedAt = now;
          sh.lastOpened = opened;
        }
        let turningTime = Math.min(480, now - sh.turnedAt) / 480;
        turningTime = Math.sin(turningTime * Math.PI);

        let targetRotation = opened ? -Math.PI / 2 : Math.PI / 2;
        targetRotation += THREE.MathUtils.degToRad(sh.number * 0.55);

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
