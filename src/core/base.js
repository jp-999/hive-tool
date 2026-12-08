/* Hive Tool · core: the namespace, text helpers and project registry.
   Runs in the browser and in Node (tests), so nothing here touches the DOM. */
(function (root) {
  'use strict';
  var HT = root.HiveTool = root.HiveTool || {};
  var U = HT.util = {};

  /* ---------- text ---------- */

  /* Normalise for comparing names: case, curly quotes, dashes, "&" vs "and", spaces around "/". */
  U.norm = function (s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[‘’ʼ`´]/g, "'").replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-')
      .replace(/\s*&\s*/g, ' and ').replace(/\s*\/\s*/g, ' / ')
      .replace(/\s+/g, ' ').trim();
  };
  /* Looser key for fuzzy matching: letters and digits only. */
  U.key = function (s) { return U.norm(s).replace(/[^a-z0-9]+/g, ' ').trim(); };

  U.lev = function (a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    var prev = new Array(n + 1), cur = new Array(n + 1), i, j, t;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
      t = prev; prev = cur; cur = t;
    }
    return prev[n];
  };

  /* Similarity from 0 to 1: edit distance, helped by shared words and prefixes. */
  U.sim = function (a, b) {
    var A = U.key(a), B = U.key(b);
    if (!A || !B) return 0;
    if (A === B) return 1;
    var s = 1 - U.lev(A, B) / Math.max(A.length, B.length);
    var ta = A.split(' '), tb = B.split(' '), set = {}, inter = 0;
    tb.forEach(function (t) { set[t] = 1; });
    ta.forEach(function (t) { if (set[t]) inter++; });
    var jac = inter / (ta.length + tb.length - inter);
    var pre = (B.indexOf(A) === 0 || A.indexOf(B) === 0) && Math.min(A.length, B.length) >= 5 ? 0.2 : 0;
    return Math.min(0.99, Math.max(s, jac * 0.9 + pre));
  };

  /* The closest names to s, best first. */
  U.suggest = function (s, names, min, max) {
    min = min == null ? 0.62 : min; max = max || 3;
    return names.map(function (n) { return { name: n, score: U.sim(s, n) }; })
      .filter(function (x) { return x.score >= min; })
      .sort(function (x, y) { return y.score - x.score; })
      .slice(0, max);
  };

  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  /* Messages use `backticks` for exact text. This turns them into <code>. */
  U.rich = function (s) {
    return U.esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  };
  U.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };

  /* Lines with their offsets. */
  U.lines = function (text) {
    var out = [], start = 0, s = String(text || '');
    s.split('\n').forEach(function (raw, i) {
      out.push({ i: i, start: start, end: start + raw.length, raw: raw });
      start += raw.length + 1;
    });
    return out;
  };

  /* Read a list of turn numbers from s, starting at index `from`.
     Accepts "3, 5, 7", "3,5", "T3 and T5", "Turn 4", "9-11". Returns null when no number starts there.
     { nums, end, labelled, ranges, oddSep, dup, canon } where end is the index just after the list. */
  U.readTurns = function (s, from) {
    s = String(s || ''); from = from || 0;
    var re = /(\s*)((?:,|;|&|\band\b)?)(\s*)((?:T|Turns?)\s*:?\s*)?(\d{1,3})(?:\s*(?:-|–|—|\bto\b)\s*(?:T|Turns?\s*)?(\d{1,3}))?/iy;
    var nums = [], end = from, first = true, labelled = false, ranges = false, oddSep = false, m;
    re.lastIndex = from;
    while ((m = re.exec(s))) {
      if (first && m[2]) break;
      if (!first && !m[2] && !m[1]) break;
      if (!first) {
        if (m[2] !== ',' || m[1] !== '' || m[3] !== ' ') oddSep = true;
      } else if (m[1]) {
        /* leading spaces are fine */
      }
      if (m[4]) labelled = true;
      var a = +m[5], b = m[6] ? +m[6] : a;
      if (m[6]) {
        ranges = true;
        if (b < a || b - a > 30) return null;
      }
      for (var k = a; k <= b; k++) nums.push(k);
      end = re.lastIndex; first = false;
    }
    if (!nums.length) return null;
    var seen = {}, dup = false, uniq = [];
    nums.forEach(function (n) { if (seen[n]) dup = true; else { seen[n] = 1; uniq.push(n); } });
    return { nums: uniq, end: end, labelled: labelled, ranges: ranges, oddSep: oddSep, dup: dup, canon: uniq.join(', ') };
  };

  /* Sentences, with ranges. Abbreviations and decimals don't end a sentence. */
  U.sentences = function (text) {
    var s = String(text || ''), out = [], start = 0;
    var masked = s.replace(/\b(e\.g|i\.e|vs|etc|approx|cf|no|nos|fig|mr|mrs|ms|dr|st|inc|ltd|co|jr|sr)\./gi, function (x) { return x.replace(/\./g, '\u0001'); })
      .replace(/(\d)\.(\d)/g, '$1\u0001$2')
      .replace(/\b([A-Z])\.(?=[A-Z]\.)/g, '$1\u0001');
    var re = /[.!?]+["”’)\]]*(?=\s|$)/g, m;
    while ((m = re.exec(masked))) {
      var end = m.index + m[0].length;
      if (s.slice(start, end).trim().length > 1) out.push({ start: start + (s.slice(start, end).length - s.slice(start, end).replace(/^\s+/, '').length), end: end });
      start = end;
    }
    if (s.slice(start).trim().length > 1) out.push({ start: start + (s.slice(start).length - s.slice(start).replace(/^\s+/, '').length), end: s.replace(/\s+$/, '').length });
    return out;
  };

  /* ---------- projects ---------- */

  HT.projects = HT.projects || {};
  HT.projectOrder = HT.projectOrder || [];

  /* Register a project (projects/*.js call this) and build its lookups. */
  HT.project = function (P) {
    P.l2s = []; P.tags = []; P.tagNames = []; P.l1Names = [];
    const words = P.keywords || HT.searchWords || {};
    P.taxonomy.forEach(function (l1) {
      P.l1Names.push(l1.name);
      l1.l2.forEach(function (l2) {
        l2.l1 = l1; P.l2s.push(l2);
        l2.tags.forEach(function (t) {
          var tag = { tag: t[0], desc: t[1], l2: l2, l1: l1, keywords: words[t[0]] || '' };
          P.tags.push(tag);
          if (P.tagNames.indexOf(t[0]) < 0) P.tagNames.push(t[0]);
        });
      });
    });
    P.l2Names = P.l2s.map(function (x) { return x.name; });
    P.catNames = P.cats.map(function (c) { return c.name; });
    P.flagNames = P.flags.map(function (f) { return f.name; });
    P.findL2 = function (name) { var n = U.norm(name); return P.l2s.filter(function (x) { return U.norm(x.name) === n; })[0] || null; };
    P.findL1 = function (name) { var n = U.norm(name); return P.taxonomy.filter(function (x) { return U.norm(x.name) === n; })[0] || null; };
    P.findTags = function (name) { var n = U.norm(name); return P.tags.filter(function (t) { return U.norm(t.tag) === n; }); };
    P.findCat = function (name) { var n = U.norm(name); return P.cats.filter(function (c) { return U.norm(c.name) === n; })[0] || null; };
    P.findFlag = function (name) { var n = U.norm(name); return P.flags.filter(function (f) { return U.norm(f.name) === n; })[0] || null; };
    P.satByScore = function (n) { return P.sat.filter(function (s) { return s.score === +n; })[0] || null; };
    P.satByName = function (name) { var n = U.norm(name); return P.sat.filter(function (s) { return U.norm(s.name) === n; })[0] || null; };
    P.fitByN = function (n) { return P.fit.filter(function (f) { return f.n === +n; })[0] || null; };
    P.entityNames = function (type) {
      var t = P.taskType(type);
      return P.entities.slice(0, t ? t.entities : P.entities.length).map(function (e) { return e.name; });
    };
    P.taskType = function (id) {
      if (!P.taskTypes) return null;
      return P.taskTypes.filter(function (t) { return t.id === id; })[0] || P.taskTypes[0];
    };
    P.hasRanking = function (type) { var t = P.taskType(type); return t ? t.ranking !== false : true; };
    HT.projects[P.id] = P;
    if (HT.projectOrder.indexOf(P.id) < 0) HT.projectOrder.push(P.id);
    return P;
  };
})(typeof window !== 'undefined' ? window : globalThis);
