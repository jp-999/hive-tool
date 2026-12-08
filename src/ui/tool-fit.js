/* Hive Tool · Country fit builder: Columns 8 to 10 for one agent or model. */
(function (root) {
  'use strict';
  const HT = root.HiveTool, UI = HT.ui;

  HT.tool({
    id: 'fit', title: 'Country fit builder', short: 'Country fit', sub: 'Columns 8–10', icon: 'fit', group: 'build', rating: true, cols: ['8', '9', '10'],
    render(host, app) {
      const P = app.P, name = app.ent(), noun = P.noun;
      const read = HT.compose.read(P, app.cols(name));
      const side = (x) => ({ na: x.na, items: x.items.length ? x.items : [{ cat: '', text: '' }] });
      const st = { fit: read.fit, good: side(read.good), bad: side(read.bad) };
      const localeLogged = () => app.lint(name).model.issues.items.some((x) => x.l2 && x.l2.name === 'Language & locale fit');

      host.innerHTML = `${app.head(this, `How well <b>${UI.esc(name)}</b> adapted to the target country across the whole conversation. Columns 9 and 10 take <code>[Category]: Comment</code> lines, or <code>N/A</code>.`, ['<span class="chip amber">Section 10</span>'])}
        <div class="split">
          <div>
            <section class="card"><div class="card-h"><h2><span class="led-n">8</span> ${UI.esc(P.columns[8])}</h2></div>
              <div class="pick3" role="group" aria-label="Country fit">${P.fit.map((f) => `<button type="button" class="opt" data-fit="${f.n}" aria-pressed="${st.fit === f.n}"><b>${f.n}</b><span>${UI.esc(f.label.replace(/^\d\.\s*/, ''))}</span><small>${UI.esc(f.short || '')}</small></button>`).join('')}</div>
              <div id="cf-rule" style="margin-top:12px"></div>
            </section>
            <div id="cf-cols" style="margin-top:16px"></div>
          </div>
          <aside class="side" aria-label="Output and problems">
            <section class="card" id="cf-out"></section>
            <section class="card" id="cf-probs"></section>
          </aside>
        </div>`;
      const ruleBox = host.querySelector('#cf-rule'), colsBox = host.querySelector('#cf-cols'), out = host.querySelector('#cf-out'), probsBox = host.querySelector('#cf-probs');
      let cur = [];

      /* What the rating forces: 'na' (must be N/A), 'need' (needs an entry) or '' (your choice). */
      function rule(which) {
        if (st.fit === 1 && which === 'bad') return 'na';
        if (st.fit === 3 && which === 'good') return 'na';
        if (st.fit === 3 && which === 'bad') return 'need';
        if (which === 'bad' && P.rules.localeFitNeedsCountryFit && localeLogged()) return 'need';
        return '';
      }
      const isNA = (w) => { const r = rule(w); return r === 'na' || (r !== 'need' && st[w].na); };

      function write() {
        const g = { na: isNA('good'), items: st.good.items }, b = { na: isNA('bad'), items: st.bad.items };
        app.setCols(HT.compose.fit(P, st.fit, g, b), name);
      }

      function paintRule() {
        UI.$$('[data-fit]', host).forEach((b) => b.setAttribute('aria-pressed', String(+b.getAttribute('data-fit') === st.fit)));
        const f = P.fitByN(st.fit), loc = localeLogged();
        let html = '';
        if (f) html += `<div class="note info"><p><b>${UI.esc(f.label)}.</b> ${UI.esc(f.when)}</p><p>${UI.esc(f.action)}</p></div>`;
        else html += '<p class="hint">Choose the option that best describes the whole conversation.</p>';
        if (loc && P.rules.localeFitNeedsCountryFit) html += `<div class="note ${st.fit === 1 ? 'err' : 'warn'}" style="margin-top:10px"><p><b>Language & locale fit is in Column 3</b>, so Country fit must be 2 or 3, and Column 10 must describe the problem.</p></div>`;
        else if (loc) html += `<div class="note info" style="margin-top:10px"><p>Column 3 logs <b>Language & locale fit</b>: record the country-specific details here too.</p></div>`;
        ruleBox.innerHTML = html;
      }

      function colHtml(w) {
        const n = w === 'good' ? 9 : 10, r = rule(w), na = isNA(w), c = st[w];
        const msg = r === 'na' ? `Must be N/A with “${P.fitByN(st.fit).label}”.` : r === 'need' ? (st.fit === 3 ? 'With 3, Column 10 cannot be N/A: add at least one [Category]: Comment.' : 'Language & locale fit is logged: describe the problem here.') : w === 'good' ? 'N/A if nothing stood out as particularly good.' : 'N/A if nothing went wrong with country fit.';
        return `<section class="fit-col" data-w="${w}">
          <div class="card-h"><h2 style="font-size:1.02rem"><span class="led-n">${n}</span> ${UI.esc(P.columns[n])}</h2>
            <label class="na-row end"><input type="checkbox" data-na${na ? ' checked' : ''}${r ? ' disabled' : ''}> N/A</label></div>
          <p class="hint" style="margin:-4px 0 10px">${UI.esc(msg)}</p>
          ${na ? '' : c.items.map((it, i) => {
            const cat = P.cats.filter((x) => x.name === it.cat)[0];
            return `<div class="entry" data-i="${i}">
              <div class="row"><label class="grow"><span class="lbl">Category</span><select class="in" data-f="cat"><option value="">Choose the category…</option>${P.cats.map((x) => `<option value="${UI.esc(x.name)}"${x.name === it.cat ? ' selected' : ''}>[${UI.esc(x.name)}]</option>`).join('')}</select></label>${c.items.length > 1 ? `<button class="btn sm ghost" type="button" data-del aria-label="Remove entry ${i + 1}" style="align-self:flex-end">${UI.icon('x', 15)}</button>` : ''}</div>
              ${cat ? `<p class="hint" style="margin:0">${UI.esc(cat.covers)}</p><details><summary class="hint" style="cursor:pointer">Examples</summary><p class="small" style="margin:6px 0 0"><b>Strong (Column 9):</b> ${UI.esc(cat.good)}</p><p class="small" style="margin:4px 0 0"><b>Poor (Column 10):</b> ${UI.esc(cat.bad)}</p></details>` : ''}
              <label><span class="lbl">Comment</span><textarea class="in" data-f="text" rows="2" placeholder="${w === 'good' ? `Name the local detail, term, rule or resource the ${UI.esc(noun.one)} got right, and why it matters in the country.` : `Name the local detail the ${UI.esc(noun.one)} got wrong or left generic, and why it matters in the country.`}">${UI.esc(it.text)}</textarea></label>
              <ul class="slot-msgs" data-msgs></ul>
            </div>`;
          }).join('')}
          ${na ? '' : `<button class="btn sm" type="button" data-add style="margin-top:12px">${UI.icon('plus', 15)} Add a category</button>`}
        </section>`;
      }
      function paintCols() { colsBox.innerHTML = colHtml('good') + colHtml('bad'); }

      function refresh() {
        const cols = app.cols(name), r = app.lint(name);
        cur = app.isEmpty(name, ['8', '9', '10']) ? [] : r.problems.filter((p) => ['8', '9', '10'].indexOf(p.col) >= 0);
        out.innerHTML = `<div class="probs-h"><h2>Your columns</h2>${UI.tally({ error: cur.filter((p) => p.sev === 'error').length, warn: cur.filter((p) => p.sev === 'warn').length })}</div><div style="margin-top:12px">${UI.out('Column 8 · ' + P.columns[8], cols[8], 'Choose the rating')}${UI.out('Column 9 · Especially good', cols[9], '[Category]: Comment, or N/A')}${UI.out('Column 10 · Especially bad', cols[10], '[Category]: Comment, or N/A')}</div>`;
        probsBox.innerHTML = `<div class="probs-h"><h2>To fix</h2></div><div style="margin-top:10px">${cur.length ? UI.problemList(cur, { where: HT.ui.where, form: true }) : `<p class="empty-ok">${cols[8] ? 'Nothing to fix in Columns 8 to 10.' : 'Choose the Country fit rating to start.'}</p>`}</div>`;
        ['good', 'bad'].forEach((w) => {
          const col = w === 'good' ? '9' : '10';
          UI.$$(`[data-w="${w}"] .entry`, colsBox).forEach((el) => {
            const i = +el.getAttribute('data-i'), it = st[w].items[i];
            const used = st[w].items.filter((x) => x.cat);
            const k = used.indexOf(it);
            const msgs = [];
            if (!it.cat && it.text.trim()) msgs.push({ sev: 'error', msg: 'Choose the category.' });
            if (k >= 0) cur.filter((p) => p.col === col && p.line === k).forEach((p) => msgs.push({ sev: p.sev, msg: (p.fmsg || p.msg).replace(/^Line \d+:\s*/, '') }));
            el.querySelector('[data-msgs]').innerHTML = msgs.map((m) => `<li>${UI.sevIcon(m.sev)}<span>${UI.rich(HT.cap(m.msg))}</span></li>`).join('');
          });
        });
      }

      host.querySelector('.pick3').addEventListener('click', (e) => {
        const b = e.target.closest('[data-fit]'); if (!b) return;
        st.fit = +b.getAttribute('data-fit'); paintRule(); paintCols(); write(); refresh();
      });
      colsBox.addEventListener('change', (e) => {
        const sec = e.target.closest('[data-w]'); if (!sec) return;
        const w = sec.getAttribute('data-w');
        if (e.target.hasAttribute('data-na')) { st[w].na = e.target.checked; paintCols(); write(); refresh(); return; }
        if (e.target.getAttribute('data-f') === 'cat') { st[w].items[+e.target.closest('.entry').getAttribute('data-i')].cat = e.target.value; paintCols(); write(); refresh(); }
      });
      colsBox.addEventListener('input', (e) => {
        if (e.target.getAttribute('data-f') !== 'text') return;
        const w = e.target.closest('[data-w]').getAttribute('data-w');
        st[w].items[+e.target.closest('.entry').getAttribute('data-i')].text = e.target.value; write();
      });
      colsBox.addEventListener('click', (e) => {
        const sec = e.target.closest('[data-w]'); if (!sec) return;
        const w = sec.getAttribute('data-w');
        if (e.target.closest('[data-add]')) { st[w].items.push({ cat: '', text: '' }); paintCols(); refresh(); const sel = UI.$$(`[data-w="${w}"] select`, colsBox).pop(); if (sel) sel.focus(); }
        if (e.target.closest('[data-del]')) { st[w].items.splice(+e.target.closest('.entry').getAttribute('data-i'), 1); paintCols(); write(); refresh(); }
      });
      UI.bindProblems(probsBox, () => cur, (p, f) => { HT.ui.applyFix(app, f, name); app.render(); });

      paintRule(); paintCols(); refresh();
      const off = app.on('cols', (n) => { if (n === name) refresh(); });
      return () => off();
    }
  });
})(window);
