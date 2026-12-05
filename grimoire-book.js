// Realistic 3D SkinnedMesh Bending Page-Turn Grimoire Book (ZERO Specular Glare + 10 Signature AAA Spells!)
// Core 30-segment Bone-Rigged Curved Paper Physics ported from open-source wass08/r3f-animated-book-slider-final
(function () {
  // Ordered strictly from Entry-Tier Apprentice Magic (I) up to Forbidden God-Tier Ultimate (X)
  const GRIMOIRE_SPELLS = [
    {
      id: 'slash',
      num: 'I',
      name: '苍穹剑舞',
      latin: 'CAELUM SLASH',
      colorHex: 0x4ee8ff,
      cssColor: '#56ebff',
      inkMain: '#0e4c72',
      inkAccent: '#229ad6',
      pageLeftTitle: '弦月剑气三连斩',
      pageRightTitle: '剑舞法阵 · 壹',
    },
    {
      id: 'sakura',
      num: 'II',
      name: '绯樱梦域',
      latin: 'SAKURA VORTEX',
      colorHex: 0xff8ec8,
      cssColor: '#ff9ad0',
      inkMain: '#8a1e52',
      inkAccent: '#d44c8a',
      pageLeftTitle: '千华绯樱风漩卷',
      pageRightTitle: '樱梦法阵 · 贰',
    },
    {
      id: 'emerald',
      num: 'III',
      name: '龙卷星璇',
      latin: 'EMERALD NOVA VORTEX',
      colorHex: 0x42ffb2,
      cssColor: '#52ffba',
      inkMain: '#0e5842',
      inkAccent: '#1ca676',
      pageLeftTitle: '双螺旋翡翠星璇',
      pageRightTitle: '星璇法阵 · 叁',
    },
    {
      id: 'glacial',
      num: 'IV',
      name: '霜月冰狱',
      latin: 'GLACIAL CATHEDRAL',
      colorHex: 0x7ef2ff,
      cssColor: '#8cf4ff',
      inkMain: '#145676',
      inkAccent: '#28a6cc',
      pageLeftTitle: '极寒晶塔冰封录',
      pageRightTitle: '霜月法阵 · 肆',
    },
    {
      id: 'thunder',
      num: 'V',
      name: '雷神裁决',
      latin: 'MJOLNIR TEMPEST',
      colorHex: 0x5cc4ff,
      cssColor: '#6ad0ff',
      inkMain: '#123e7a',
      inkAccent: '#2c82de',
      pageLeftTitle: '九霄雷柱天罚图',
      pageRightTitle: '雷罚法阵 · 伍',
    },
    {
      id: 'hyperbeam',
      num: 'VI',
      name: '圣耀天枪',
      latin: 'SOLAR HYPERBEAM',
      colorHex: 0xffd864,
      cssColor: '#ffe078',
      inkMain: '#784e08',
      inkAccent: '#cc9218',
      pageLeftTitle: '六阵合束圣光炮',
      pageRightTitle: '圣耀法阵 · 陆',
    },
    {
      id: 'phoenix',
      num: 'VII',
      name: '凤凰涅槃',
      latin: 'PHOENIX ASCENSION',
      colorHex: 0xff8c2b,
      cssColor: '#ff9638',
      inkMain: '#8e2408',
      inkAccent: '#d66814',
      pageLeftTitle: '赤金凤翼秘卷',
      pageRightTitle: '涅槃法阵 · 柒',
    },
    {
      id: 'swords',
      num: 'VIII',
      name: '万剑星河',
      latin: 'ASTRAL SWORD DOMAIN',
      colorHex: 0xffe274,
      cssColor: '#ffe888',
      inkMain: '#6e4908',
      inkAccent: '#c48d18',
      pageLeftTitle: '王之财宝圣剑阵',
      pageRightTitle: '剑域法阵 · 捌',
    },
    {
      id: 'aurora',
      num: 'IX',
      name: '极光星陨',
      latin: 'ASTRALIS AURORA',
      colorHex: 0x58ffe0,
      cssColor: '#66ffe4',
      inkMain: '#124a5e',
      inkAccent: '#28a496',
      pageLeftTitle: '天幕极光圣矢雨',
      pageRightTitle: '极光法阵 · 玖',
    },
    {
      id: 'abyss',
      num: 'X',
      name: '深渊魔眼',
      latin: 'ABYSSAL SINGULARITY',
      colorHex: 0xc848ff,
      cssColor: '#d260ff',
      inkMain: '#4c0f6e',
      inkAccent: '#a822c8',
      pageLeftTitle: '虚空凝视坍缩录',
      pageRightTitle: '深渊法阵 · 拾',
    },
  ];

  // Tuned SkinnedMesh curved paper physics (turning sheet ALWAYS arches forward +X above both stacks!)
  const EASING_FACTOR = 0.32;
  const EASING_FACTOR_FOLD = 0.24;
  const INSIDE_CURVE_STRENGTH = 0.19;
  const OUTSIDE_CURVE_STRENGTH = 0.055;
  const TURNING_CURVE_STRENGTH = 0.048;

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

  function paintParchmentBase(ctx, w, h, isLeftPage) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.08, w * 0.5, h * 0.5, w * 0.78);
    g.addColorStop(0, '#f5e8cb');
    g.addColorStop(0.68, '#e6d2a8');
    g.addColorStop(1, '#c8ac7a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 620; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(116, 78, 34, 0.05)' : 'rgba(255, 248, 232, 0.07)';
      ctx.fillRect(px, py, 2 + Math.random() * 6, 1 + Math.random() * 2);
    }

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

    if (spell.id === 'slash') {
      // Triple Crossing Crescent Sword-Slash Arcs
      [-0.55, 0.55, 0].forEach((rot, idx) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.arc(0, 22, rad * (0.72 - idx * 0.08), Math.PI * 1.15, Math.PI * 1.85);
        ctx.arc(0, 44, rad * (0.62 - idx * 0.08), Math.PI * 1.82, Math.PI * 1.18, true);
        ctx.closePath();
        ctx.fillStyle = idx === 2 ? 'rgba(235, 184, 52, 0.65)' : 'rgba(54, 194, 240, 0.58)';
        ctx.fill(); ctx.lineWidth = 2.6; ctx.stroke();
        ctx.restore();
      });
    } else if (spell.id === 'phoenix') {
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
      ctx.beginPath();
      ctx.moveTo(0, -108); ctx.lineTo(22, -26); ctx.lineTo(0, 148); ctx.lineTo(-22, -26); ctx.closePath();
      ctx.fillStyle = '#e8821c'; ctx.fill(); ctx.stroke();
    } else if (spell.id === 'hyperbeam') {
      // Triple Concentric Holy Cannon Rings + Piercing Solar Lance
      [-76, 0, 76].forEach((yy, idx) => {
        ctx.strokeStyle = idx === 1 ? spell.inkMain : spell.inkAccent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, yy, 130 - Math.abs(yy) * 0.5, 32, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(0, -rad * 0.84); ctx.lineTo(22, 0); ctx.lineTo(0, rad * 0.84); ctx.lineTo(-22, 0); ctx.closePath();
      ctx.fillStyle = 'rgba(244, 194, 58, 0.72)'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    } else if (spell.id === 'abyss') {
      // Abyssal Staring Void Eye + Swirling Rift Arcs
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(i * 1.05);
        ctx.strokeStyle = i % 2 === 0 ? spell.inkMain : spell.inkAccent;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.82, rad * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(-120, 0);
      ctx.quadraticCurveTo(0, -92, 120, 0);
      ctx.quadraticCurveTo(0, 92, -120, 0);
      ctx.fillStyle = 'rgba(156, 36, 212, 0.55)'; ctx.fill(); ctx.lineWidth = 3.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fillStyle = '#180624'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 32, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ff54b8'; ctx.fill();
    } else if (spell.id === 'thunder') {
      // Forked Sky Thunderbolts Converging on Seal
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 65, -rad * 0.82);
        ctx.lineTo(k * 35 + 18, -30);
        ctx.lineTo(k * 20 - 16, 12);
        ctx.lineTo(k * 10, rad * 0.78);
        ctx.strokeStyle = k === 0 ? '#124a94' : '#2c8ae0';
        ctx.lineWidth = k === 0 ? 5.5 : 3.2;
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, rad * 0.55, 36, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(92, 198, 255, 0.55)'; ctx.fill(); ctx.stroke();
    } else if (spell.id === 'glacial') {
      // Sculpted Glacial Spire Cluster & Hexagonal Snowflake
      for (let i = -2; i <= 2; i++) {
        const h = i === 0 ? 156 : (112 - Math.abs(i) * 18);
        const w2 = i === 0 ? 28 : 18;
        ctx.beginPath();
        ctx.moveTo(i * 44, -h * 0.65);
        ctx.lineTo(i * 44 + w2, 72);
        ctx.lineTo(i * 44 - w2, 72);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 212, 245, 0.62)' : 'rgba(42, 152, 210, 0.55)';
        ctx.fill(); ctx.lineWidth = 2.4; ctx.stroke();
      }
    } else if (spell.id === 'swords') {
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
        ctx.beginPath();
        ctx.moveTo(-22, -rad * 0.34); ctx.lineTo(22, -rad * 0.34);
        ctx.lineWidth = 4; ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c84b'; ctx.fill(); ctx.stroke();
    } else if (spell.id === 'sakura') {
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
    } else if (spell.id === 'emerald') {
      for (let s = 0; s < 3; s++) {
        ctx.save(); ctx.rotate((s / 3) * Math.PI * 2);
        ctx.beginPath();
        for (let k = 0; k < 64; k++) {
          const t = k / 63;
          const a = t * Math.PI * 2.6;
          const rr = t * rad * 0.82;
          if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.strokeStyle = s === 0 ? spell.inkMain : spell.inkAccent;
        ctx.lineWidth = 3.5; ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(46, 206, 146, 0.65)'; ctx.fill(); ctx.stroke();
    } else {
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

  class GrimoireBook3D {
    constructor() {
      this.group = new THREE.Group();
      this.bookPivot = new THREE.Group();
      this.bookPivot.rotation.y = -Math.PI * 0.5;
      this.group.add(this.bookPivot);

      this.spells = GRIMOIRE_SPELLS;
      this.spreadIndex = 0;
      this.targetPage = 1;
      this.delayedPage = 1;
      this._stepTimer = null;

      const sharedPageGeo = createSkinnedPageGeometry();
      const edgeMatGold = new THREE.MeshStandardMaterial({ color: 0xc8a45a, metalness: 0.35, roughness: 0.55 });
      const spineDark   = new THREE.MeshStandardMaterial({ color: 0x24120e, roughness: 0.92, metalness: 0.0 });
      const coverFront  = createLeatherCoverTexture(true);
      const coverBack   = createLeatherCoverTexture(false);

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

      const spineMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, PAGE_HEIGHT * 1.02, 12),
        new THREE.MeshStandardMaterial({ color: 0x26120e, roughness: 0.86, metalness: 0.08 })
      );
      spineMesh.position.set(-0.068, 0, 0);
      this.bookPivot.add(spineMesh);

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

      this.bookPivot.position.y = Math.sin(elapsed * 1.7) * 0.014;

      for (let s = 0; s < this.sheets.length; s++) {
        const sh = this.sheets[s];
        const opened = this.delayedPage > sh.number;

        if (sh.lastOpened !== opened) {
          sh.turnedAt = now;
          sh.lastOpened = opened;
        }
        let turningTime = Math.min(420, now - sh.turnedAt) / 420;
        turningTime = Math.sin(turningTime * Math.PI);

        let targetRotation = opened ? -Math.PI / 2 : Math.PI / 2;
        // True physical book stack ordering in bookPivot space (+X faces viewer, +Z is left, -Z is right):
        // Top open left page (delayedPage-1) and top open right page (delayedPage) sit at stackDepth = 0 (closest to viewer).
        const stackDepth = opened ? Math.max(0, (this.delayedPage - 1) - sh.number) : Math.max(0, sh.number - this.delayedPage);
        // Subtle natural page-stack fan angle so deeper pages tuck slightly behind (-X)
        targetRotation += THREE.MathUtils.degToRad((opened ? -1 : 1) * stackDepth * 0.28);

        // Stack strictly along bookPivot X (-X = deeper behind top pages, +X = lift turning page cleanly IN FRONT of both stacks)
        const targetX = -stackDepth * PAGE_DEPTH * 2.4 + turningTime * PAGE_DEPTH * 8.0;
        sh.group.position.x += (targetX - sh.group.position.x) * Math.min(1, clampedDt * 24);
        sh.group.position.z = 0;
        sh.mesh.position.z = 0;
        sh.mesh.renderOrder = turningTime > 0.02 ? 30 : Math.max(1, 20 - stackDepth);

        const bones = sh.bones;
        for (let i = 0; i < bones.length; i++) {
          const target = i === 0 ? sh.group : bones[i];
          const insideCurveIntensity  = i < 8 ? Math.sin(i * 0.2 + 0.25) : 0;
          const outsideCurveIntensity = i >= 8 ? Math.cos(i * 0.3 + 0.09) : 0;
          const turningIntensity = Math.sin((i * Math.PI) / bones.length) * turningTime;

          // CRITICAL SIGN: SUBTRACT turning curve so turning sheet ALWAYS arches FORWARD (+X toward reader)
          // instead of bending past ±90° behind the resting page stack!
          const rotationAngle =
            INSIDE_CURVE_STRENGTH * insideCurveIntensity * targetRotation -
            OUTSIDE_CURVE_STRENGTH * outsideCurveIntensity * targetRotation -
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
