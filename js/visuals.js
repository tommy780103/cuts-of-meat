/* =========================================================================
 * 肉の部位図鑑 — ビジュアル（SVGアイコン ＆ 部位図イラスト＋位置ハイライト）
 *   window.ICON(name)        … UIライン アイコン
 *   window.CAT_ICON(cat)     … カテゴリ(動物)アイコン
 *   window.anatomy(cut, opt) … 動物イラスト＋部位の位置ハイライト（image/illustrations/*.webp）
 *   window.regionLabelOf(cut)
 * ========================================================================= */
(function () {
  'use strict';

  /* ---------- UI ラインアイコン ---------- */
  const ICONS = {
    book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    fire:'<path d="M12 2c1 6-4 6-4 11-1-1-2-2-2-4-6 9 2 13 6 13s9-3 8-10q-.4-2-2-4c0 2-1 3-2 4 1-5-2-8-4-10Z"/><path d="M10 21c-2-2 0-4 2-6 1 2 4 4 2 6"/>',
    save:'<path d="M5.3 4.5A1.5 1.5 0 0 1 6.8 3h10.4a1.5 1.5 0 0 1 1.5 1.5V21L12 16.6 5.3 21Z"/>',
    compare:'<path d="M3 6a1 1 0 0 1 1-1h5v14H4a1 1 0 0 1-1-1Zm18 0a1 1 0 0 0-1-1h-5v14h5a1 1 0 0 0 1-1Z"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.6M3 12h.6M3 19h.6"/>',
    sort:'<path d="M8 20V4L4 8m12-4v16l4-4"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    up:'<path d="m5 12 7-7 7 7m-7-7v15"/>',
    right:'<path d="m9 5 7 7-7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/>',
    pin:    '<path d="M12 21s-7-6-7-11a7 7 0 1114 0c0 5-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    texture:'<path d="M3 8c3-3 6-3 9 0s6 3 9 0"/><path d="M3 14c3-3 6-3 9 0s6 3 9 0"/>',
    pot:    '<path d="M5 10h14v4a5 5 0 01-5 5h-4a5 5 0 01-5-5Z"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="4" x2="9" y2="7"/><line x1="15" y1="4" x2="15" y2="7"/>',
    globe:  '<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    chart:  '<line x1="3" y1="21" x2="21" y2="21"/><rect x="5" y="11" width="3" height="9"/><rect x="10.5" y="6" width="3" height="14"/><rect x="16" y="14" width="3" height="6"/>',
    info:   '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none"/>',
    close:  '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
    plate:  '<path d="M6 3v5a2.5 2.5 0 005 0V3M8.5 11v10"/><path d="M16.5 3c-1.6 1-1.6 6 0 8v10"/>',
  };

  /* ---------- カテゴリ(動物)アイコン ---------- */
  const CAT_ICONS = {
    all: ICONS.grid,
    beef: '<path d="M7 6 3 5 1 2q0 4 2 5L1 8q1 4 5 2l1 6a5 4 0 0 0 10 0l1-6q4 2 5-2l-2-1q2-1 2-5l-2 3-4 1Q12 3 7 6Z"/><rect x="7" y="13" width="10" height="7" rx="3.5"/><path d="M9 10h.2M15 10h.2M10 16h.1M14 16h.1"/>',
    pork: '<path d="M4 11Q1 9 2 3q5 0 7 3 3-1 6 0 2-3 7-3 1 6-2 8c4 13-20 13-16 0Z"/><ellipse cx="12" cy="15" rx="5" ry="3.5"/><path d="M8 10h.2m7.6 0h.2M10 15v.4m4-.4v.4"/>',
    chicken: '<path d="M6 9q-5-3-2-5 1-1 3 0 2-5 5 0 4-2 4 3M2 20q3-3 3-8c0-8 13-9 14 0l3 2-5 1q2 5-2 5-3 0-3-3l-2 3Z"/><circle cx="14" cy="10.5" r=".7"/>',
    horumon:'<path d="M4 20c-3-2-2-7 1-7h11c4 0 4 5 0 5h-6q-2 0-2 3M4 10a4 4 0 0 1 2-7h9q5 0 5 5H8M20 11q4 5 0 9"/>',
    other:'<path d="M6 10C0 9 2 3 6 4c0-3 5-3 6-1 2-2 6-2 6 1 5-1 5 6 0 6q-2 0-3-1-3 2-6 0-1 1-3 1Zm0 0q0 11 6 11t6-11M6 11q-7 4-1 5m13-5q7 4 1 5M10 14h.1m3.9 0h.1M11 17h2l-1 1v2"/>',
  };

  function ICON(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }
  function CAT_ICON(cat, cls) {
    return '<svg class="ic cic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + (CAT_ICONS[cat] || CAT_ICONS.all) + '</svg>';
  }

  /* ---------- 部位 → 体の領域 ---------- */
  const REGION_MAP = {
    // 牛
    'beef-neck': 'neck', 'beef-shoulder': 'shoulder', 'beef-chuck-roll': 'chuckLoin',
    'beef-rib': 'rib', 'beef-sirloin': 'loin', 'beef-fillet': 'tenderloin',
    'beef-chateaubriand': 'tenderloin', 'beef-brisket': 'brisket', 'beef-shortplate': 'belly',
    'beef-tomosankaku': 'round', 'beef-uchimomo': 'round', 'beef-shintama': 'round',
    'beef-ranichi': 'rump', 'beef-sotomomo': 'round', 'beef-shank': 'shank',
    // ホルモン
    'horumon-harami': 'offal', 'horumon-sagari': 'offal', 'horumon-tan': 'head',
    'horumon-hatsu': 'offal', 'horumon-lever': 'offal', 'horumon-mino': 'offal',
    'horumon-hachinosu': 'offal', 'horumon-senmai': 'offal', 'horumon-giara': 'offal',
    'horumon-marucho': 'offal', 'horumon-shimacho': 'offal',
    // 豚
    'pork-kata': 'shoulder', 'pork-kata-loin': 'chuckLoin', 'pork-loin': 'loin',
    'pork-fillet': 'tenderloin', 'pork-belly': 'belly', 'pork-momo': 'round',
    'pork-toro': 'neck', 'pork-spareribs': 'belly',
    // 鶏
    'chicken-mune': 'breast', 'chicken-momo': 'thigh', 'chicken-sasami': 'tender',
    'chicken-tebasaki': 'wingTip', 'chicken-tebamoto': 'wingBase', 'chicken-seseri': 'neck',
    'chicken-sunagimo': 'offal', 'chicken-bonjiri': 'tail',
    // その他
    'other-lamb-chop': 'loin', 'other-lamb-shoulder': 'shoulder', 'other-horse-akami': 'round',
    'other-horse-tategami': 'neck', 'other-venison': 'loin', 'other-boar': 'belly',
  };

  /* ---------- 部位 → ハイライト座標（画像に対する％。x,y=中心 / w=幅％） ----------
   * 2026-10-17版の3:2キャンバス全体に対する位置。
   * 牛・豚・鶏は各イラスト専用、その他の動物は項目別に指定する。
   * ------------------------------------------------------------------------- */
  const QUAD_COORD = {
    head:       { x: 15, y: 40, w: 15 },
    neck:       { x: 24, y: 34, w: 14 },
    shoulder:   { x: 33, y: 47, w: 16 },
    chuckLoin:  { x: 35, y: 26, w: 16 },
    rib:        { x: 51, y: 28, w: 16 },
    loin:       { x: 66, y: 29, w: 17 },
    tenderloin: { x: 60, y: 49, w: 13 },
    rump:       { x: 81, y: 32, w: 15 },
    round:      { x: 82, y: 50, w: 17 },
    brisket:    { x: 30, y: 55, w: 14 },
    belly:      { x: 58, y: 56, w: 18 },
    shank:      { x: 34, y: 68, w: 11 },
    offal:      { x: 53, y: 52, w: 20 },
  };
  const PIG_COORD = {
    neck: { x: 24, y: 42, w: 15 },
    shoulder: { x: 35, y: 47, w: 16 },
    chuckLoin: { x: 38, y: 29, w: 16 },
    loin: { x: 63, y: 31, w: 18 },
    belly: { x: 57, y: 57, w: 18 },
    round: { x: 84, y: 48, w: 17 },
  };
  const BIRD_COORD = {
    breast: { x: 32, y: 54, w: 17 },
    tender: { x: 42, y: 62, w: 14 },
    thigh:  { x: 58, y: 70, w: 15 },
    wingTip: { x: 62, y: 54, w: 15 },
    wingBase: { x: 41, y: 44, w: 13 },
    neck:   { x: 27, y: 29, w: 11 },
    tail:   { x: 76, y: 45, w: 11 },
    offal:  { x: 50, y: 58, w: 17 },
  };

  /* ---------- 部位 → 動物画像 ---------- */
  const OTHER_IMG = {
    'other-lamb-chop': 'sheep', 'other-lamb-shoulder': 'sheep',
    'other-horse-akami': 'horse', 'other-horse-tategami': 'horse',
    'other-venison': 'deer', 'other-boar': 'wild-boar',
  };
  const IMG_ALT = {
    'beef-cattle': '牛', 'pig': '豚', 'chicken': '鶏',
    'sheep': '羊', 'horse': '馬', 'deer': '鹿', 'wild-boar': '猪',
  };

  function animalFor(cat) { return cat === 'chicken' ? 'bird' : 'quad'; }
  function regionOf(d) { return REGION_MAP[d.id] || (animalFor(d.cat) === 'bird' ? 'breast' : 'loin'); }
  function regionLabelOf(d) { return d.location; }

  // この外観イラストでは内部の各器官を描き分けられない。
  // 一律に腹部へ丸印を付けると位置を誤認するため、該当部位の印は省略する。
  const INTERNAL_PARTS = new Set([
    'beef-fillet', 'beef-chateaubriand', 'pork-fillet',
    'chicken-sasami', 'chicken-sunagimo',
  ]);
  function omitMarker(d) { return d.cat === 'horumon' || INTERNAL_PARTS.has(d.id); }
  function diagramNoteOf(d) {
    return omitMarker(d)
      ? '模式図：内部の部位のため丸印は省略しています。位置は文章で確認してください。'
      : '模式図：赤丸はおおよその位置で、部位の境界や正確な切り分けを示すものではありません。';
  }

  function imageFor(d) {
    if (d.cat === 'chicken') return 'chicken';
    if (d.cat === 'pork') return 'pig';
    if (d.cat === 'other') return OTHER_IMG[d.id] || 'sheep';
    return 'beef-cattle'; // 牛・ホルモン
  }
  function coordOf(d) {
    const map = d.cat === 'chicken' ? BIRD_COORD : d.cat === 'pork' ? PIG_COORD : QUAD_COORD;
    return map[regionOf(d)];
  }

  const MULTI_COORD = {
    'beef-shank': [{ x: 34, y: 68, w: 11 }, { x: 82, y: 67, w: 11 }],
    'other-horse-akami': [{ x: 81, y: 47, w: 16 }],
    'other-venison': [{ x: 59, y: 43, w: 15 }, { x: 77, y: 57, w: 15 }],
    'other-boar': [{ x: 64, y: 28, w: 16 }, { x: 59, y: 57, w: 18 }],
    'other-horse-tategami': [{ x: 25, y: 19, w: 12 }],
    'other-lamb-chop': [{ x: 58, y: 31, w: 19 }],
    'other-lamb-shoulder': [{ x: 34, y: 44, w: 17 }],
  };

  function marker(c) {
    if (!c) return '';
    const h = +(c.w * 1.5).toFixed(1); // 画像は3:2 → 円形にするため高さ％は幅の1.5倍
    return '<span class="anat-marker" style="left:' + c.x + '%;top:' + c.y +
      '%;width:' + c.w + '%;height:' + h + '%"></span>';
  }

  function anatomy(d, opt) {
    opt = opt || {};
    const img = imageFor(d);
    return '<div class="anat-fig' + (opt.compact ? ' compact' : '') + '">' +
      '<img class="anat-photo" src="image/illustrations/' + img + '.webp" width="900" height="600" ' +
      'alt="' + (IMG_ALT[img] || '') + 'の模式図（部位の境界は概略）" loading="lazy" draggable="false">' +
      (omitMarker(d) ? '' : (MULTI_COORD[d.id] || [coordOf(d)]).map(marker).join('')) +
      '</div>';
  }

  window.ICON = ICON;
  window.CAT_ICON = CAT_ICON;
  window.anatomy = anatomy;
  window.regionLabelOf = regionLabelOf;
  window.diagramNoteOf = diagramNoteOf;
})();
