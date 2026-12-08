/* Hive Tool · File names (Beehive): names for the artifacts zip, and the upload rules. */
(function (root) {
  'use strict';
  const HT = root.HiveTool, UI = HT.ui;

  HT.tool({
    id: 'files', title: 'File names', short: 'File names', sub: 'Uploads', icon: 'files', group: 'look', only: 'beehive', cols: null,
    render(host, app) {
      const P = app.P, ps = app.ps;
      const letters = app.entNames().map((n) => app.entity(n).short.toLowerCase());
      ps.files = ps.files || { model: 'a', rows: [{ turn: '1', count: '1', ext: '' }] };
      const st = ps.files;
      if (letters.indexOf(st.model) < 0) st.model = letters[0];
      host.innerHTML = `${app.head(this, `Each model has its own Artifacts upload: a zip of the files it generated, named by model, turn and file. Keep each file's own extension.`, ['<span class="chip amber">Section 2</span>'])}
        <div class="split"><div>
          <section class="card"><div class="card-h"><h2>Files a model generated</h2></div>
            <span class="lbl">Model</span><div class="seg" role="group" aria-label="Model" id="fn-m">${letters.map((l) => `<button type="button" data-m="${l}" aria-pressed="${st.model === l}">Model ${l.toUpperCase()}</button>`).join('')}</div>
            <div id="fn-rows" style="margin-top:14px"></div>
            <button class="btn sm" type="button" id="fn-add" style="margin-top:10px">${UI.icon('plus', 15)} Add a turn</button>
          </section>
          <section class="card" style="margin-top:16px"><h2>Upload rules</h2>
            <ul class="diffs" style="grid-template-columns:1fr">
              <li>${UI.icon('arrow', 16)}<span>Name the generated files <code>model_${UI.esc(st.model)}_turn1_file1</code>, <code>model_${UI.esc(st.model)}_turn1_file2</code>, <code>model_${UI.esc(st.model)}_turn2_file1</code>…, where the turn is the turn that produced the file. Zip them and upload the zip.</span></li>
              <li>${UI.icon('arrow', 16)}<span>No artifacts? Upload a zip containing a single file named <code>${UI.esc(P.uploads.none)}</code>.</span></li>
              <li>${UI.icon('arrow', 16)}<span>Upload every file you gave the models as one <code>${UI.esc(P.uploads.attachments)}</code> in the Attachments step.</span></li>
              ${ps.type === 'single' ? `<li>${UI.icon('arrow', 16)}<span>Single-model tasks: no trajectory JSON. Export the chat as MHTML, have Claude turn it into a PDF, rename it <code>${UI.esc(P.uploads.singleTranscript)}</code> and upload it, with the share link (<code>${UI.esc(P.uploads.singleLink)}</code>).</span></li>` : `<li>${UI.icon('arrow', 16)}<span>Comparison tasks: a trajectory JSON for every model run, exported with AI Exporter from the same conversation on the web.</span></li>`}
              <li>${UI.icon('arrow', 16)}<span>Mobile: download the generated files from the same conversation on the web.</span></li>
            </ul>
          </section>
        </div>
        <aside class="side"><section class="card" id="fn-out"></section></aside></div>`;
      const rowsBox = host.querySelector('#fn-rows'), out = host.querySelector('#fn-out');
      const num = (v, min) => Math.max(min, Math.min(99, parseInt(v, 10) || min));
      function names() {
        const out = [];
        st.rows.forEach((r) => {
          const t = num(r.turn, 1), n = num(r.count, 1), ext = String(r.ext || '').trim().replace(/^\.+/, '');
          for (let f = 1; f <= n; f++) out.push(P.uploads.artifact.replace('{x}', st.model).replace('{t}', t).replace('{f}', f) + (ext ? '.' + ext : ''));
        });
        return out;
      }
      function paintRows() {
        rowsBox.innerHTML = `<table class="rk-table"><thead><tr><th scope="col">Turn</th><th scope="col">Files</th><th scope="col">Extension (optional)</th><th></th></tr></thead><tbody>${st.rows.map((r, i) => `<tr data-i="${i}"><td><input class="in sm" data-f="turn" inputmode="numeric" value="${UI.esc(r.turn)}" aria-label="Turn" style="width:80px"></td><td><input class="in sm" data-f="count" inputmode="numeric" value="${UI.esc(r.count)}" aria-label="Number of files" style="width:80px"></td><td><input class="in sm" data-f="ext" value="${UI.esc(r.ext)}" placeholder="pdf, xlsx, png…" aria-label="Extension" style="max-width:160px"></td><td>${st.rows.length > 1 ? `<button class="btn sm ghost" type="button" data-del aria-label="Remove this turn">${UI.icon('x', 15)}</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
      }
      function paintOut() {
        const list = names();
        out.innerHTML = `<div class="probs-h"><h2>Names</h2><span class="chip">${list.length}</span></div><ul class="files" style="margin-top:12px">${list.map((n) => `<li><span>${UI.esc(n)}</span><button class="btn sm ghost" type="button" data-copy-name="${UI.esc(n)}" aria-label="Copy ${UI.esc(n)}">${UI.icon('copy', 15)}</button></li>`).join('')}</ul><button class="btn" type="button" id="fn-all" style="margin-top:12px">${UI.icon('copy', 16)} Copy all names</button>`;
      }
      host.addEventListener('click', (e) => {
        const m = e.target.closest('[data-m]'), d = e.target.closest('[data-del]'), c = e.target.closest('[data-copy-name]');
        if (m) { st.model = m.getAttribute('data-m'); app.save(); app.render(); return; }
        if (d) { st.rows.splice(+d.closest('tr').getAttribute('data-i'), 1); app.save(); paintRows(); paintOut(); return; }
        if (c) { UI.copy(c.getAttribute('data-copy-name')).then(() => UI.toast(`Copied \`${c.getAttribute('data-copy-name')}\``)); return; }
        if (e.target.closest('#fn-add')) { const last = st.rows[st.rows.length - 1]; st.rows.push({ turn: String(num(last.turn, 1) + 1), count: '1', ext: last.ext }); app.save(); paintRows(); paintOut(); return; }
        if (e.target.closest('#fn-all')) UI.copy(names().join('\n')).then(() => UI.toast('Copied every name, one per line.'));
      });
      rowsBox.addEventListener('input', (e) => {
        const f = e.target.getAttribute('data-f'); if (!f) return;
        st.rows[+e.target.closest('tr').getAttribute('data-i')][f] = e.target.value; app.save(); paintOut();
      });
      paintRows(); paintOut();
    }
  });
})(window);
