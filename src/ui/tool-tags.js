/* Hive Tool · Tag finder: every L3 tag, country fit category and rubric flag, searchable. */
(function (root) {
  'use strict';
  const HT = root.HiveTool, U = HT.util, UI = HT.ui;

  HT.tool({
    id: 'tags', title: 'Tag finder', short: 'Tag finder', sub: 'Tags, categories, flags', icon: 'tags', group: 'look', cols: null,
    render(host, app) {
      const P = app.P, S = app.state;
      S.tf = S.tf || { q: '', mode: 'tags', l1: 0 };
      const st = S.tf;
      host.innerHTML = `${app.head(this, `Describe what went wrong in your own words (“it said it saved the draft but didn't”, “answered in English”, “too slow”) and get the exact tag, ready to copy. Press <kbd>/</kbd> anywhere to come here.`)}
        <div class="tf-search">${UI.icon('search', 18)}<input id="tf-q" class="in" type="search" autocomplete="off" spellcheck="false" aria-label="Search" value="${UI.esc(st.q)}"></div>
        <div class="row" style="margin-top:12px">
          <div class="seg sm scroll" role="group" aria-label="What to search">${[['tags', 'L3 tags'], ['cats', 'Country fit categories'], ['flags', 'Rubric flags']].map(([m, l]) => `<button type="button" data-mode="${m}" aria-pressed="${st.mode === m}">${l}</button>`).join('')}</div>
          <div class="seg sm scroll" role="group" aria-label="L1 dimension" id="tf-l1"${st.mode === 'tags' ? '' : ' hidden'}><button type="button" data-l1="0" aria-pressed="${!st.l1}">All</button>${P.taxonomy.map((l1) => `<button type="button" data-l1="${l1.n}" aria-pressed="${st.l1 === l1.n}" title="${UI.esc(l1.name)}">${l1.n}. ${UI.esc(l1.name.split(/[ ,&]/)[0])}</button>`).join('')}</div>
        </div>
        <p class="hint" id="tf-count" aria-live="polite" style="margin:10px 0 0"></p>
        <div id="tf-res"></div>`;
      const q = host.querySelector('#tf-q'), res = host.querySelector('#tf-res'), count = host.querySelector('#tf-count');
      q.placeholder = st.mode === 'tags' ? 'Describe the problem, or type a tag name…' : st.mode === 'cats' ? 'Search the 8 categories and [Other]…' : 'Search the flags…';

      const tagCard = (t, query) => {
        const hint = UI.hint(P, t.tag);
        return `<article class="tcard"><div class="tcard-h"><b>${UI.mark('[' + t.tag + ']', query)}</b><button class="btn sm" type="button" data-copy-tag="[${UI.esc(t.tag)}]" title="Copy [${UI.esc(t.tag)}]">${UI.icon('copy', 15)} Copy</button></div>
          <p class="tp-path">${UI.esc(t.l1.n + '. ' + t.l1.name)} › <b>${UI.esc(t.l2.name)}</b> <span class="muted">(Column 3)</span></p>
          <p>${UI.mark(t.desc, query)}</p>${hint ? `<div class="hint-box">${UI.rich(hint)}</div>` : ''}
          <div class="acts"><button class="btn sm" type="button" data-add-l2="${UI.esc(t.l2.name)}" data-add-tag="${UI.esc(t.tag)}">${UI.icon('plus', 15)} Add to ${UI.esc(app.ent())}'s issues</button><button class="btn sm ghost" type="button" data-copy-tag="${UI.esc(t.l2.name)}">Copy the L2</button></div></article>`;
      };

      function paint() {
        const query = st.q.trim();
        if (st.mode === 'tags') {
          let list;
          if (query) list = UI.searchTags(P, query).map((x) => x.t);
          else list = P.tags.slice();
          if (st.l1) list = list.filter((t) => t.l1.n === st.l1);
          if (query) {
            count.textContent = list.length ? `${U.plural(list.length, 'tag')}, best match first.` : '';
            res.innerHTML = list.length ? `<div class="tf-res">${list.slice(0, 40).map((t) => tagCard(t, query)).join('')}</div>` : `<div class="card" style="margin-top:16px"><p style="margin:0">No tag matches “${UI.esc(query)}”. Try fewer or other words, or browse by L1 above.</p></div>`;
          } else {
            count.textContent = `${P.taxonomy.length} L1 dimensions, ${P.l2s.length} L2 sub-dimensions, ${P.tagNames.length - 1} tags plus [Other] in every L2.`;
            res.innerHTML = P.taxonomy.filter((l1) => !st.l1 || l1.n === st.l1).map((l1) => `<section class="tf-group"><h2 class="sec-h" style="margin-top:6px">${l1.n}. ${UI.esc(l1.name)}</h2>${l1.l2.map((l2) => `<div class="tf-group"><h3>${UI.esc(l2.name)} <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">· ${UI.esc(l2.desc)}</span></h3><div class="tf-res" style="margin-top:0">${list.filter((t) => t.l2 === l2).map((t) => tagCard(t, '')).join('')}</div></div>`).join('')}</section>`).join('');
          }
        } else if (st.mode === 'cats') {
          const list = P.cats.filter((c) => !query || UI.searchTags({ tags: [{ tag: c.name, desc: c.covers + ' ' + c.good + ' ' + c.bad, keywords: '', l2: { name: '' }, l1: { name: '' } }] }, query).length);
          count.textContent = `Columns 9 and 10 use these, as [Category]: Comment. ${U.plural(list.length, 'category', 'categories')}.`;
          res.innerHTML = `<div class="tf-res">${list.map((c) => `<article class="tcard cat"><div class="tcard-h"><b>${UI.mark('[' + c.name + ']', query)}</b><button class="btn sm" type="button" data-copy-tag="[${UI.esc(c.name)}]: ">${UI.icon('copy', 15)} Copy</button></div><p>${UI.mark(c.covers, query)}</p><p class="small"><b>Strong (Column 9):</b> ${UI.mark(c.good, query)}</p><p class="small"><b>Poor (Column 10):</b> ${UI.mark(c.bad, query)}</p></article>`).join('')}</div>`;
        } else {
          count.textContent = 'Add a flag at the end of a Column 6 line, only if the criterion itself is broken. It never changes the score.';
          res.innerHTML = `<div class="tf-res">${P.flags.map((f) => `<article class="tcard flag"><div class="tcard-h"><b>[FLAG: ${UI.esc(f.name)}]</b><button class="btn sm" type="button" data-copy-tag="[FLAG: ${UI.esc(f.name)}]">${UI.icon('copy', 15)} Copy</button></div><p>${UI.esc(f.when)}</p><p class="small muted">Example: <code>#2: No [FLAG: ${UI.esc(f.name)}]</code></p></article>`).join('')}</div>`;
        }
      }

      let t = 0;
      q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { st.q = q.value; app.save(); paint(); }, 90); });
      host.addEventListener('click', (e) => {
        const m = e.target.closest('[data-mode]'), l = e.target.closest('[data-l1]'), c = e.target.closest('[data-copy-tag]'), a = e.target.closest('[data-add-tag]');
        if (m) { st.mode = m.getAttribute('data-mode'); app.save(); app.render(); return; }
        if (l) { st.l1 = +l.getAttribute('data-l1'); app.save(); UI.$$('[data-l1]', host).forEach((b) => b.setAttribute('aria-pressed', String(+b.getAttribute('data-l1') === st.l1))); paint(); return; }
        if (c) { const v = c.getAttribute('data-copy-tag'); UI.copy(v.trim()).then(() => UI.toast(`Copied \`${v.trim()}\``)); return; }
        if (a) {
          app.state.addTag = { project: P.id, l2: a.getAttribute('data-add-l2'), tag: a.getAttribute('data-add-tag') };
          app.go('issues');
        }
      });
      paint();
      if (!('ontouchstart' in root)) setTimeout(() => q.focus(), 0);
    }
  });
})(window);
