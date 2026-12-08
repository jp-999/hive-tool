/* Hive Tool · Issues builder: Columns 2 to 5 for one agent or model. */
(function (root) {
  'use strict';
  const HT = root.HiveTool, U = HT.util, UI = HT.ui;
  const RANK = ['Biggest impact', 'Second', 'Third'];
  const blank = () => ({ l2: '', tag: '', rawTag: '', text: '', turns: '' });

  HT.tool({
    id: 'issues', title: 'Issues builder', short: 'Issues', sub: 'Columns 2–5', icon: 'issues', group: 'build', rating: true, cols: ['2', '3', '4', '5'],
    render(host, app) {
      const P = app.P, name = app.ent(), noun = P.noun;
      const read = HT.compose.read(P, app.cols(name));
      const st = { sat: read.sat, slots: read.slots.length ? read.slots : [blank()] };
      const pending = app.state.addTag;
      if (pending && pending.project === P.id) {
        delete app.state.addTag;
        const empty = st.slots.findIndex((s) => !s.tag && !s.text && !s.turns);
        if (empty >= 0) st.slots[empty] = Object.assign(blank(), { l2: pending.l2, tag: pending.tag });
        else if (st.slots.length < 3) st.slots.push(Object.assign(blank(), { l2: pending.l2, tag: pending.tag }));
        else UI.toast('Three issues already: remove one before adding another.');
      }

      host.innerHTML = `${app.head(this, `Columns 2 to 5 for <b>${UI.esc(name)}</b>: the satisfaction, then 1 to 3 issues ranked by impact, each with its exact L3 tag, what went wrong and the turns. The columns on the right are always in the exact format.`, ['<span class="chip amber">Sections 4 to 8</span>'])}
        <div class="split">
          <div>
            <section class="card" aria-labelledby="is-sat-h">
              <div class="card-h"><h2 id="is-sat-h"><span class="led-n">2</span> Overall satisfaction</h2></div>
              <div class="pick5" role="group" aria-label="Overall satisfaction">${P.sat.map((s) => `<button type="button" class="opt s${s.score}" data-sat="${s.score}" aria-pressed="${st.sat === s.score}"><b>${s.score}</b><span>${UI.esc(s.name)}</span>${P.goalBand ? `<small>${s.goal ? 'Goal reached' : 'Goal not reached'}</small>` : ''}</button>`).join('')}</div>
              <div id="is-sat-note" style="margin-top:12px"></div>
            </section>
            <section id="is-issues" style="margin-top:16px"></section>
          </div>
          <aside class="side" aria-label="Output and problems">
            <section class="card" id="is-out"></section>
            <section class="card" id="is-probs"></section>
          </aside>
        </div>`;

      const satNote = host.querySelector('#is-sat-note'), issuesBox = host.querySelector('#is-issues');
      const out = host.querySelector('#is-out'), probsBox = host.querySelector('#is-probs');
      let cur = [];

      function write() {
        const used = st.slots.filter((s) => s.tag || s.rawTag || s.text.trim() || s.turns.trim());
        /* With a 5 the columns say No issues; the issue drafts stay in memory in case the score changes. */
        app.setCols(HT.compose.issues(P, st.sat, used.map((s) => ({ l2: s.l2, tag: s.tag || s.rawTag, text: s.text, turns: s.turns }))), name);
      }

      function paintSat() {
        UI.$$('[data-sat]', host).forEach((b) => b.setAttribute('aria-pressed', String(+b.getAttribute('data-sat') === st.sat)));
        const s = P.satByScore(st.sat);
        if (!s) { satNote.innerHTML = `<p class="hint">Rate the whole experience first: the outcome and the journey to get there. Rate it before you score the rubric.</p>`; return; }
        let extra = '';
        if (s.score === 5) extra = `<p><b>No issues</b> in Column 3, and <b>N/A</b> in Columns 4 and 5. A 5 means nothing went wrong beyond personal preferences or negligible polish slips, which you leave unlogged. If you had to correct the ${UI.esc(noun.one)}, that is an issue.</p>`;
        else extra = `<p>List 1 to 3 different L2 sub-dimensions below, #1 being the biggest reason your satisfaction dropped.</p>`;
        satNote.innerHTML = `<div class="note ${s.score === 5 ? 'ok' : 'info'}"><p><b>${UI.esc(s.name)} (${s.score})${P.goalBand ? ' · ' + (s.goal ? 'goal reached' : 'goal not reached') : ''}.</b> ${UI.esc(s.when)}</p>${extra}</div>`;
      }

      function slotHtml(s, i, n) {
        const shown = i + 1;
        return `<div class="slot" data-i="${i}">
          <div class="slot-h"><span class="slot-n">#${shown}</span><b>${RANK[i]}</b><span class="end">
            <button class="btn sm ghost" type="button" data-act="up"${i === 0 ? ' disabled' : ''} aria-label="Move issue ${shown} up">${UI.icon('up', 15)}</button>
            <button class="btn sm ghost" type="button" data-act="down"${i === n - 1 ? ' disabled' : ''} aria-label="Move issue ${shown} down">${UI.icon('down', 15)}</button>
            <button class="btn sm ghost" type="button" data-act="del" aria-label="Remove issue ${shown}">${UI.icon('x', 15)}</button></span></div>
          <div class="slot-g">
            <div class="full"><span class="lbl">L3 tag <span class="muted">· sets the L2 in Column 3</span></span><div data-picker></div>${s.rawTag && !s.tag ? `<p class="hint" style="margin:6px 0 0">Not recognised: <code>[${UI.esc(s.rawTag)}]</code>. Choose the tag.</p>` : ''}<div data-hint></div></div>
            <label class="full"><span class="lbl">What went wrong <span class="muted">· Column 4</span></span><textarea class="in" data-f="text" rows="3" placeholder="Quote or point to what the ${UI.esc(noun.one)} got wrong (in Turn 3, it said “…”), and why it hurt the experience.">${UI.esc(s.text)}</textarea></label>
            <label class="turns-f"><span class="lbl">Turns <span class="muted">· Column 5</span></span><input class="in" data-f="turns" inputmode="numeric" autocomplete="off" placeholder="3, 5, 7" value="${UI.esc(s.turns)}"><div class="turn-prev" data-prev></div></label>
          </div>
          <ul class="slot-msgs" data-msgs></ul>
        </div>`;
      }

      function paintIssues() {
        if (st.sat === 5) {
          issuesBox.innerHTML = `<section class="card"><div class="card-h"><h2><span class="led-n">3–5</span> No issues</h2></div><p class="hint" style="margin:0">With Very satisfied there's nothing to list: Column 3 is <code>No issues</code>, Columns 4 and 5 are <code>N/A</code>. Your issue drafts are kept, in case you change the score.</p></section>`;
          return;
        }
        issuesBox.innerHTML = `<div class="card-h" style="margin:0 0 10px"><h2 style="font-size:1.1rem"><span class="led-n">3–5</span> Issues, biggest impact first</h2><span class="end"><button class="btn" type="button" id="is-add"${st.slots.length >= 3 ? ' disabled' : ''}>${UI.icon('plus', 16)} Add issue</button></span></div><div id="is-slots"></div>`;
        const box = issuesBox.querySelector('#is-slots');
        st.slots.forEach((s, i) => {
          const el = UI.h(slotHtml(s, i, st.slots.length));
          box.appendChild(el);
          const pick = UI.tagPicker({ P, value: s.tag ? { l2: s.l2, tag: s.tag } : null, label: `L3 tag for issue ${i + 1}`,
            onPick: (l2, tag) => { s.l2 = l2; s.tag = tag; s.rawTag = ''; paintHint(el, s); write(); const ta = el.querySelector('[data-f="text"]'); if (ta && !s.text) ta.focus(); },
            onClear: () => { s.tag = ''; paintHint(el, s); write(); } });
          el.querySelector('[data-picker]').appendChild(pick);
          paintHint(el, s);
          paintPrev(el, s);
        });
        issuesBox.querySelector('#is-add').addEventListener('click', () => {
          if (st.slots.length >= 3) return;
          st.slots.push(blank()); paintIssues(); refresh();
          const last = UI.$$('.slot', issuesBox).pop(); const inp = last && last.querySelector('.tp input'); if (inp) inp.focus();
        });
      }
      function paintHint(el, s) {
        const h = s.tag ? UI.hint(P, s.tag) : '';
        el.querySelector('[data-hint]').innerHTML = h ? `<div class="hint-box">${UI.rich(h)}</div>` : '';
      }
      function paintPrev(el, s) {
        const c = HT.compose.turns(s.turns), r = U.readTurns(c, 0);
        el.querySelector('[data-prev]').textContent = s.turns.trim() ? (r && c === r.canon ? `→ ${c}` : '→ ?') : '';
      }

      issuesBox.addEventListener('input', (e) => {
        const f = e.target.getAttribute('data-f'), el = e.target.closest('.slot'); if (!f || !el) return;
        const s = st.slots[+el.getAttribute('data-i')];
        s[f] = e.target.value;
        if (f === 'turns') paintPrev(el, s);
        write();
      });
      issuesBox.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const i = +b.closest('.slot').getAttribute('data-i'), a = b.getAttribute('data-act');
        if (a === 'up' && i > 0) st.slots.splice(i - 1, 0, st.slots.splice(i, 1)[0]);
        if (a === 'down' && i < st.slots.length - 1) st.slots.splice(i + 1, 0, st.slots.splice(i, 1)[0]);
        if (a === 'del') { st.slots.splice(i, 1); if (!st.slots.length) st.slots.push(blank()); }
        paintIssues(); write(); refresh();
        const j = a === 'up' ? i - 1 : a === 'down' ? i + 1 : Math.min(i, st.slots.length - 1);
        const again = UI.$(`.slot[data-i="${j}"] [data-act="${a}"]`, issuesBox) || UI.$(`.slot[data-i="${j}"] .tp input, .slot[data-i="${j}"] [data-tp-change]`, issuesBox);
        if (again && !again.disabled) again.focus();
      });
      host.querySelector('.pick5').addEventListener('click', (e) => {
        const b = e.target.closest('[data-sat]'); if (!b) return;
        st.sat = +b.getAttribute('data-sat'); paintSat(); paintIssues(); write(); refresh();
      });

      function refresh() {
        const cols = app.cols(name), r = app.lint(name);
        cur = app.isEmpty(name, ['2', '3', '4', '5']) ? [] : r.problems.filter((p) => ['2', '3', '4', '5'].indexOf(p.col) >= 0);
        const ready = !cur.some((p) => p.sev === 'error');
        out.innerHTML = `<div class="probs-h"><h2>Your columns</h2>${UI.tally({ error: cur.filter((p) => p.sev === 'error').length, warn: cur.filter((p) => p.sev === 'warn').length })}</div>
          <div style="margin-top:12px">${UI.out('Column 2 · ' + P.columns[2], cols[2], 'Choose the satisfaction')}${UI.out('Column 3 · ' + P.columns[3], cols[3], 'Pick the tags')}${UI.out('Column 4 · ' + P.columns[4], cols[4], '#1: [L3 Loss Tag] - what went wrong')}${UI.out('Column 5 · ' + P.columns[5], cols[5], '#1: turns')}</div>
          ${ready && cols[2] ? `<p class="hint" style="margin:10px 0 0">${UI.icon('ok', 15)} Ready to copy. <a href="#/check">Check the whole row</a> when the other columns are done.</p>` : ''}`;
        probsBox.innerHTML = `<div class="probs-h"><h2>To fix</h2></div><div style="margin-top:10px">${cur.length ? UI.problemList(cur, { where: HT.ui.where, form: true }) : `<p class="empty-ok">${cols[2] ? 'Nothing to fix in Columns 2 to 5.' : 'Choose the satisfaction to start.'}</p>`}</div>`;
        /* messages under each slot */
        UI.$$('.slot', issuesBox).forEach((el) => {
          const i = +el.getAttribute('data-i'), s = st.slots[i];
          const used = st.slots.filter((x) => x.tag || x.rawTag || x.text.trim() || x.turns.trim());
          const k = used.indexOf(s);
          const msgs = [];
          if (!s.tag && (s.text.trim() || s.turns.trim())) msgs.push({ sev: 'error', msg: 'Choose the L3 tag.' });
          if (k >= 0) cur.filter((p) => p.line === k && ['3', '4', '5'].indexOf(p.col) >= 0).forEach((p) => msgs.push({ sev: p.sev, msg: (p.fmsg || p.msg).replace(/^#\d+:\s*/, '') }));
          el.querySelector('[data-msgs]').innerHTML = msgs.map((m) => `<li>${UI.sevIcon(m.sev)}<span>${UI.rich(HT.cap(m.msg))}</span></li>`).join('');
        });
      }
      UI.bindProblems(probsBox, () => cur, (p, f) => { HT.ui.applyFix(app, f, name); app.render(); });

      paintSat(); paintIssues(); refresh();
      const off = app.on('cols', (n) => { if (n === name) refresh(); });
      return () => off();
    }
  });
})(window);
