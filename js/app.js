/* 肉の部位図鑑。部位・栄養データは読み取り専用。 */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => document.querySelectorAll(selector);
  const { ICON: icon, MEAT_DATA: data, NUTRITION_DATA: NUTRITION } = window;
  const byId = new Map(data.map((d) => [d.id, d]));
  const cats = {
    all: 'すべて',
    beef: '牛肉',
    pork: '豚肉',
    chicken: '鶏肉',
    horumon: '牛ホルモン',
    other: 'その他',
  };
  const titles = { home: 'すべての部位', yakiniku: '焼肉ガイド', nutrition: '栄養一覧', saved: 'お気に入り' };
  const esc = (value) =>
    String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const search = $('#search');
  const sheet = $('#sheet');
  const body = $('#sheetBody');
  const state = { cat: 'all', mode: 'home', sort: 'default', view: 'grid' };
  let saved = new Set();
  try {
    saved = new Set(JSON.parse(localStorage.getItem('cuts.saved') || '[]').filter((id) => byId.has(id)));
    if (localStorage.getItem('cuts.view') === 'list') state.view = 'list';
  } catch {
    /* 保存制限があるブラウザでも利用可能 */
  }

  let timer;
  function notice(text) {
    const node = $('#message');
    (sheet.open ? sheet : document.body).append(node);
    node.textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => {
      node.textContent = '';
    }, 1900);
  }
  function store(key, value) {
    try {
      localStorage.setItem('cuts.' + key, value);
    } catch {
      notice('保存できないため、この画面でのみ有効です');
    }
  }

  // 4列×3段。元データが並べ替わっても画像と部位の対応を保つ。
  const frames = new Map(
    [
      'beef-neck',
      'beef-shoulder',
      'beef-chuck-roll',
      'beef-rib',
      'beef-sirloin',
      'beef-fillet',
      'beef-chateaubriand',
      'beef-brisket',
      'beef-shortplate',
      'beef-tomosankaku',
      'beef-uchimomo',
      'beef-shintama',
      'beef-ranichi',
      'beef-sotomomo',
      'beef-shank',
      'horumon-harami',
      'horumon-sagari',
      'horumon-tan',
      'horumon-hatsu',
      'horumon-lever',
      'horumon-mino',
      'horumon-hachinosu',
      'horumon-senmai',
      'horumon-giara',
      'horumon-marucho',
      'horumon-shimacho',
      'pork-kata',
      'pork-kata-loin',
      'pork-loin',
      'pork-fillet',
      'pork-belly',
      'pork-momo',
      'pork-toro',
      'pork-spareribs',
      'chicken-mune',
      'chicken-momo',
      'chicken-sasami',
      'chicken-tebasaki',
      'chicken-tebamoto',
      'chicken-seseri',
      'chicken-sunagimo',
      'chicken-bonjiri',
      'other-lamb-chop',
      'other-lamb-shoulder',
      'other-horse-akami',
      'other-horse-tategami',
      'other-venison',
      'other-boar',
    ].map((id, i) => [id, i]),
  );
  function art(d) {
    const i = frames.get(d.id);
    return `<span aria-hidden="true" class="cut" style="background-image:url(image/cuts-${1 + Math.floor(i / 12)}.webp);background-position:${((i % 4) * 100) / 3}% ${Math.floor((i % 12) / 4) * 50}%"></span>`;
  }
  const label = (d) => cats[d.cat] + ' ' + d.name;
  const badge = (d) => `<span class="kind ${d.cat}">${window.CAT_ICON(d.cat)}${cats[d.cat]}</span>`;
  const bookmark = (d) =>
    `<button class="save" data-save="${d.id}" aria-pressed="${saved.has(d.id)}" aria-label="${esc(label(d))}のお気に入り">${icon('save')}</button>`;

  // 表記ゆれをそろえ、部位名の一致を説明中の一致より上に置く。
  function normalize(value) {
    return value
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
      .replace(/唐揚げ?|から揚げ?/g, 'からあげ')
      .replace(/焼き肉/g, '焼肉')
      .replace(/肩/g, 'かた')
      .replace(/鶏|鷄/g, 'とり')
      .replace(/胸/g, 'むね')
      .replace(/腿/g, 'もも')
      .replace(/豚/g, 'ぶた')
      .replace(/牛/g, 'ぎゅう')
      .replace(/生姜/g, 'しょうが')
      .replace(/[　\s・()／/.-]/g, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
  const index = data.map((d) => {
    const prefixes = {
      beef: ['牛', 'うし', '牛肉'],
      pork: ['豚', '豚肉'],
      chicken: ['鶏', '鶏肉'],
      horumon: ['牛', '牛ホルモン', 'ホルモン'],
      other: ['その他'],
    }[d.cat];
    const names = [d.name.split('（')[0], d.kana];
    const keys = [...names, ...prefixes.flatMap((prefix) => names.map((name) => prefix + name))]
      .flatMap((name) => [name, name + '肉'])
      .map(normalize);
    const terms = [
      ...keys,
      ...prefixes,
      d.name,
      d.aliases,
      d.english,
      d.location,
      d.dishes,
      ...d.cooking,
    ].map(normalize);
    return { d, keys, terms, prefixes: prefixes.map(normalize).sort((a, b) => b.length - a.length) };
  });
  const searchIndex = new Map(index.map((item) => [item.d.id, item]));
  function queryWords() {
    return search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  }
  function matches({ terms, prefixes }, word) {
    // 「牛カルビ」のように、肉種と別名を続けて入力した場合にも対応する。
    if (terms.some((t) => t.includes(word))) return true;
    return prefixes.some(
      (prefix) => word.startsWith(prefix) && terms.some((t) => t.includes(word.slice(prefix.length))),
    );
  }
  // 先頭で異なる肉種を選べるようにする。人気の順位ではない。
  const featured = [
    'beef-sirloin',
    'pork-belly',
    'chicken-momo',
    'horumon-harami',
    'beef-rib',
    'pork-kata-loin',
    'chicken-mune',
    'horumon-tan',
    'beef-fillet',
    'pork-loin',
    'chicken-sasami',
    'other-lamb-chop',
  ];
  const rank = (d) => (featured.includes(d.id) ? featured.indexOf(d.id) : featured.length);
  const numericSort = () => ['protein', 'kcal', 'fat'].includes(state.sort);
  function filtered() {
    const words = queryWords();
    const hits = index.filter(
      (item) =>
        (state.cat === 'all' || item.d.cat === state.cat) &&
        (state.mode !== 'saved' || saved.has(item.d.id)) &&
        (state.mode !== 'yakiniku' || item.d.yakiniku) &&
        words.every((w) => matches(item, w)),
    );
    const best = (item) => words.some((w) => item.keys.includes(w));
    return hits
      .sort((a, b) => {
        if (state.sort === 'kana') return a.d.kana.localeCompare(b.d.kana, 'ja');
        if (numericSort()) {
          const na = NUTRITION[a.d.id],
            nb = NUTRITION[b.d.id];
          if (!na || !nb) return Number(!na) - Number(!nb);
          return (na[state.sort] - nb[state.sort]) * (state.sort === 'protein' ? -1 : 1);
        }
        return Number(best(b)) - Number(best(a)) || rank(a.d) - rank(b.d);
      })
      .map((item) => item.d);
  }

  function values(d) {
    const n = NUTRITION[d.id];
    if (!n) return '<span class="small">成分値の掲載なし</span>';
    return `<span class="values"><span>熱量<b>${n.kcal}<small> kcal</small></b></span>
      <span>たんぱく質<b>${n.protein}<small> g</small></b></span>
      <span>脂質<b>${n.fat}<small> g</small></b></span></span>
      <span class="small">${n.isRepresentative ? '<b>代表値</b> ' : ''}${esc(n.condition)}</span>`;
  }
  function card(d) {
    const words = queryWords();
    const category = searchIndex.get(d.id);
    const extra = words
      .filter((w) => !category.keys.some((k) => k.includes(w)))
      .map((w) => {
        const prefix = category.prefixes.find((p) => w.startsWith(p) && w.length > p.length);
        return prefix ? w.slice(prefix.length) : w;
      });
    const reason = [d.aliases, d.english, d.dishes, ...d.cooking].find((t) =>
      extra.some((w) => normalize(t).includes(w)),
    );
    let info = `<span class="location">${icon('pin')}${esc(d.location)}</span>
      ${reason ? `<span class="small match">${esc(reason)}</span>` : ''}
      <span class="tags">${d.cooking
        .slice(0, 2)
        .map((t) => `<span>${esc(t)}</span>`)
        .join('')}</span>`;
    if (state.mode === 'yakiniku')
      info = `<span class="alias">${esc(d.aliases === '—' ? d.location : d.aliases)}</span><span class="small">${esc(d.english)}</span>`;
    if (state.mode === 'nutrition' || numericSort()) info = values(d);
    return `<article class="card">
      <button data-open="${d.id}" aria-label="${esc(label(d))}の詳細">
        ${art(d)}<span class="copy">${badge(d)}
        <span class="name">${esc(d.name)}${icon('right')}</span>${info}</span>
      </button>${bookmark(d)}
    </article>`;
  }
  function render() {
    const result = filtered(),
      q = search.value.trim();
    $('h1').textContent = {
      home: '今日は、どのお肉？',
      yakiniku: '焼肉の部位を探す',
      nutrition: '栄養で選ぶ',
      saved: 'お気に入り',
    }[state.mode];
    $('#examples').hidden = state.mode !== 'home';
    document.body.dataset.mode = state.mode;
    $('#clear').hidden = !search.value;
    for (const key of ['mode', 'cat', 'view']) {
      all('[data-' + key + ']').forEach((b) => b.setAttribute('aria-pressed', b.dataset[key] === state[key]));
    }
    $('#heading').textContent = q
      ? '検索結果'
      : state.mode === 'home' && state.cat !== 'all'
        ? cats[state.cat] + 'の部位'
        : titles[state.mode];
    $('#count').textContent = result.length + '件';
    $('#sort').value = state.sort;
    $('#sortTitle').textContent = $('#sort').selectedOptions[0].textContent;
    $('#grid').className = state.view;
    let hint = '';
    if (state.mode === 'nutrition' || numericSort())
      hint = '可食部100gあたり。生・ゆで、皮や脂身の有無などの条件をご確認ください。';
    else if (state.mode === 'yakiniku') hint = '焼肉向きの部位を、別名や英語名と一緒に表示しています。';
    else if (state.mode === 'saved' && saved.size) hint = 'このブラウザで保存した部位です。';
    $('#conditions').innerHTML =
      (q ? `<button data-clear>「${esc(q)}」を解除 ${icon('close')}</button>` : '') +
      (hint ? `<span>${hint}</span>` : '');
    const noSaves = state.mode === 'saved' && !saved.size;
    $('#grid').innerHTML = result.length
      ? result.map(card).join('')
      : `<div class="empty">${icon(noSaves ? 'save' : 'search')}<h3>${noSaves ? 'お気に入りはまだありません' : '該当する部位がありません'}</h3>
       <p>${noSaves ? '部位の右上にあるしおりを押すと、ここに保存できます。' : '肉の種類やキーワードを変えてお試しください。'}</p>
       <button class="primary" data-reset>全ての部位を見る</button></div>`;
  }

  const sourceLink = (label, url) =>
    /^https:\/\//.test(url || '')
      ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`
      : esc(label);

  function nutritionDetail(d) {
    const n = NUTRITION[d.id];
    if (!n)
      return '<p class="nutrition-unavailable">この部位に直接対応する公的な成分値を確認できなかったため、推定値は掲載していません。</p>';
    return `<p class="nutrition-condition"><b>収載条件：</b>${esc(n.condition)}</p>
      <div class="nutri-detail">
        <div class="nutri-card"><div class="n-val">${n.kcal}</div><div class="n-unit">kcal</div><div class="n-lbl">エネルギー</div></div>
        <div class="nutri-card"><div class="n-val">${n.protein}</div><div class="n-unit">g</div><div class="n-lbl">たんぱく質</div></div>
        <div class="nutri-card"><div class="n-val">${n.fat}</div><div class="n-unit">g</div><div class="n-lbl">脂質</div></div>
      </div>
      <p class="nutrition-basis">${esc(n.foodName)}<br>食品番号：${esc(n.foodNumber)}</p>
      ${n.note ? `<p class="nutrition-basis">${esc(n.note)}</p>` : ''}
      <p class="nutrition-basis">${sourceLink('文部科学省 食品成分データベースで確認', n.sourceUrl)}</p>`;
  }

  function cookingSafety(d) {
    const horse = d.id.startsWith('other-horse');
    return `<div class="sec safety-section"><h3>${window.ICON('info')} 調理の注意</h3>
      <p>${horse ? '馬刺しは生食用として衛生管理された製品を使う料理です。加熱用の肉を生で食べず、製品の表示に従ってください。' : '生や加熱不足の肉・内臓には食中毒のリスクがあります。加熱の目安は中心温度75℃で1分以上、または同等の加熱です。'}</p>
      <p class="nutrition-basis">${sourceLink('厚生労働省：食肉の加熱と食中毒予防', 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000049964.html')}</p></div>`;
  }

  function detail(d) {
    $('#dialogTitle').textContent = label(d);
    const nutrition = `<section class="sec"><h3>${icon('chart')} 栄養（可食部100g）</h3>
      ${NUTRITION[d.id]?.isRepresentative ? '<b class="rep">近い区分・まとめた区分の代表値</b>' : ''}
      ${nutritionDetail(d)}</section>`;
    const names = `<section class="sec"><h3>${icon('globe')} 呼び名・英語表記</h3>
      <p>別名・関連する呼び名　${esc(d.aliases)}</p><p>英語表記　${esc(d.english)}</p>
      <p class="small">国や地域・店によって切り分けや呼び方が異なり、一対一で対応しない場合があります。</p></section>`;
    const cooking = `<section class="sec"><h3>${icon('pot')} おすすめの料理</h3>
      <p>${esc(d.dishes)}</p><div class="tags">${d.cooking.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      ${d.note ? `<p>${esc(d.note)}</p>` : ''}</section>`;
    const nutritionFirst = state.mode === 'nutrition' || numericSort();
    body.innerHTML = `<div class="detail">
        <div class="profile">${art(d)}<div>${badge(d)}<h2>${esc(d.name)}</h2>
          <div class="small">${esc(d.kana)}${d.yakiniku ? '　·　焼肉向き' : ''}</div></div></div>
        <div class="actions">${bookmark(d)}<button data-pair="${d.id}">${icon('compare')}他の部位と比較</button></div>
        <section class="sec"><h3>${icon('texture')} 食感・脂</h3><p>${esc(d.texture)}</p></section>
        ${nutritionFirst ? nutrition : ''}
        ${state.mode === 'yakiniku' ? names : ''}
        ${cooking}
        <section class="sec"><h3>${icon('pin')} 位置・見た目</h3>
          <div class="anatomy">${window.anatomy(d)}<div><b>${esc(d.location)}</b><p>${esc(d.look)}</p></div></div>
          <p class="small">${esc(window.diagramNoteOf(d))} 肉の絵は切り方の一例です。</p></section>
        ${state.mode === 'yakiniku' ? '' : names}
        ${nutritionFirst ? '' : nutrition}
        ${cookingSafety(d)}
        <details><summary>部位・調理の参考資料</summary>
        <ul>${d.references.map((r) => `<li>${sourceLink(r.label, r.url)}</li>`).join('')}</ul>
        <p class="small">照合日　2026年10月17日。食感や脂の量は個体・等級・切り方でも変わります。</p></details>
      </div>`;
  }

  function comparison(pair) {
    $('#dialogTitle').textContent = '部位を比較';
    const choices = pair
      .map(
        (d, side) => `<label>${side ? '右' : '左'}の部位
      <select data-side="${side}">${Object.keys(cats)
        .slice(1)
        .map(
          (cat) =>
            `<optgroup label="${cats[cat]}">${data
              .filter((o) => o.cat === cat)
              .map(
                (o) =>
                  `<option value="${o.id}" ${o === d ? 'selected' : ''} ${pair[1 - side] === o ? 'disabled' : ''}>${esc(label(o))}</option>`,
              )
              .join('')}</optgroup>`,
        )
        .join('')}</select></label>`,
      )
      .join('');
    const row = (heading, content) =>
      `<h3>${heading}</h3><div class="pair">${pair.map((d) => `<div>${content(d)}</div>`).join('')}</div>`;
    const amount = (d, key, unit) =>
      NUTRITION[d.id] ? `<strong>${NUTRITION[d.id][key]}</strong> ${unit}` : '未掲載';
    body.innerHTML = `<div class="comparison"><div class="pair pickers">${choices}</div>
      <div class="pair">${pair.map((d) => `<button data-open="${d.id}">${art(d)}${esc(label(d))}${icon('right')}</button>`).join('')}</div>
      ${row('食感・脂', (d) => esc(d.texture))}
      ${row('代表料理', (d) => esc(d.dishes))}
      ${row('位置', (d) => esc(d.location))}
      <p class="small">栄養は可食部100gあたり。条件の異なる数値は単純に比較できません。</p>
      ${row('収載条件', (d) => (NUTRITION[d.id] ? (NUTRITION[d.id].isRepresentative ? '<b class="rep">代表値</b> ' : '') + esc(NUTRITION[d.id].condition) : '対応する成分値なし'))}
      ${row('エネルギー', (d) => amount(d, 'kcal', 'kcal'))}
      ${row('たんぱく質', (d) => amount(d, 'protein', 'g'))}
      ${row('脂質', (d) => amount(d, 'fat', 'g'))}
      ${row('別名・関連する呼び名', (d) => esc(d.aliases))}
      ${row('英語表記の参考', (d) => esc(d.english))}
      <p class="small">部位名を押すと、調理の注意や出典を確認できます。</p></div>`;
  }

  // 一覧からの最初の遷移だけ履歴を増やし、「戻る」で一覧の同じ位置に戻す。
  function route() {
    const key = location.hash.slice(1);
    const [type, a, b] = key.split('/');
    if (byId.has(key)) detail(byId.get(key));
    else if (type === 'compare' && byId.has(a) && byId.has(b) && a !== b) {
      comparison([byId.get(a), byId.get(b)]);
    } else {
      sheet.close();
      return;
    }
    if (!sheet.open) sheet.showModal();
    body.scrollTop = 0;
    $('#close').focus({ preventScroll: true });
  }
  function openPage(key) {
    if (sheet.open) history.replaceState(history.state, '', '#' + key);
    else history.pushState({ fromCatalog: true }, '', '#' + key);
    route();
  }
  function dismiss() {
    if (history.state?.fromCatalog) history.back();
    else {
      history.replaceState(null, '', location.href.split('#')[0]);
      route();
    }
  }
  function compare(id) {
    const list = filtered();
    const a = byId.get(id) || list[0] || byId.get(featured[0]);
    const b = list.find((d) => d !== a) || byId.get(featured.find((x) => x !== a.id));
    openPage('compare/' + a.id + '/' + b.id);
  }
  body.addEventListener('change', (e) => {
    if (!e.target.matches('[data-side]')) return;
    const ids = [...all('[data-side]')].map((s) => s.value);
    const top = body.scrollTop;
    openPage('compare/' + ids.join('/'));
    body.scrollTop = top;
    $('[data-side="' + e.target.dataset.side + '"]').focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', route);
  sheet.addEventListener('cancel', (e) => {
    e.preventDefault();
    dismiss();
  });
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) {
      const r = sheet.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
    }
  });
  $('#close').onclick = dismiss;
  $('#compare').onclick = () => compare();

  function toggleSave(id) {
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    notice(saved.has(id) ? 'お気に入りに追加しました' : 'お気に入りから外しました');
    store('saved', JSON.stringify([...saved]));
    all('[data-save="' + id + '"]').forEach((b) => b.setAttribute('aria-pressed', saved.has(id)));
    if (state.mode === 'saved') {
      const buttons = [...all('#grid .save')];
      const index = buttons.indexOf(document.activeElement);
      render();
      if (index >= 0) {
        const next = all('#grid .save');
        (next[Math.min(index, next.length - 1)] || $('[data-reset]'))?.focus({ preventScroll: true });
      }
    }
  }
  function showResults() {
    search.blur();
    render();
    $('#cats').scrollIntoView({ block: 'start' });
  }
  function mode(value) {
    const savedSwitch = value === 'saved' || state.mode === 'saved';
    if (savedSwitch) {
      state.cat = 'all';
      search.value = '';
    }
    state.mode = value;
    state.sort = 'default';
    render();
    window.scrollTo(0, 0);
  }
  function clearQuery() {
    search.value = '';
    render();
    search.focus();
  }
  function setup() {
    all('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
    $('#cats').innerHTML = Object.entries(cats)
      .map(([cat, title]) => `<button data-cat="${cat}">${window.CAT_ICON(cat)}${title}</button>`)
      .join('');
    $('#examples').innerHTML = ['カルビ', '鶏むね', 'ステーキ', '煮込み']
      .map((t) => `<button data-example="${t}">${t}</button>`)
      .join('');
    document.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const k = button.dataset;
      if (k.open) openPage(k.open);
      if (k.pair) compare(k.pair);
      if (k.save) toggleSave(k.save);
      if (k.mode) mode(k.mode);
      if (k.view) {
        state.view = k.view;
        render();
        store('view', state.view);
      }
      if (k.cat) {
        state.cat = k.cat;
        render();
      }
      if (k.example) {
        state.cat = 'all';
        state.mode = 'home';
        search.value = k.example;
        showResults();
      }
      if ('reset' in k) {
        state.cat = 'all';
        search.value = '';
        mode('home');
      }
      if ('clear' in k) clearQuery();
    });
    $('#sort').onchange = (e) => {
      state.sort = e.target.value;
      render();
    };
    search.oninput = render;
    $('#find').onsubmit = (e) => {
      e.preventDefault();
      showResults();
    };
    $('#clear').onclick = clearQuery;
    $('#jump').onclick = () => {
      window.scrollTo(0, 0);
      search.focus();
    };
    $('#up').onclick = () => window.scrollTo(0, 0);
    window.addEventListener(
      'scroll',
      () => {
        $('#up').hidden = window.scrollY < 500;
      },
      { passive: true },
    );
    render();
    route();
  }
  setup();
})();
