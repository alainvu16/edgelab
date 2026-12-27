// Edge Lab core: state, navigation, session timer, coach cards, market breaks
var App = (function () {
  var KEY = 'edgelab.v1';
  var S = null;
  function defaults() {
    return {
      v: 1, simple: 'wrong',
      session: { limit: 30, active: false, used: 0, sinceBreak: 0, extended: false },
      breakEvery: 12,
      chess: {}, xq: {}, poker: {}, mkt: {},
      streakDays: 0, lastDay: ''
    };
  }
  // a save that can't be read is set aside, never thrown away, before anything new is written over it
  function keepDamaged(raw) { try { if (raw) localStorage.setItem('edgelab.damaged', raw); } catch (e) {} }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); S = raw ? JSON.parse(raw) : null; } catch (e) { S = null; }
    if (!S || typeof S !== 'object' || Array.isArray(S)) {
      if (raw) keepDamaged(raw);
      // main save missing or damaged: fall back to the newest backup copy before starting fresh
      var b = baks(); S = null;
      for (var i = b.length - 1; i >= 0 && !S; i--) if (validState(b[i].state)) S = b[i].state;
      if (!S) S = defaults();
    }
    if (Object.isFrozen(S)) S = JSON.parse(JSON.stringify(S));
    var d = defaults();
    for (var k in d) if (S[k] === undefined) S[k] = d[k];
    // one section damaged (null, text or a list where an object belongs): take that section from the newest good backup, keep the rest
    var isObj = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
    ['session', 'chess', 'xq', 'poker', 'mkt'].forEach(function (k) {
      if (isObj(S[k])) return; keepDamaged(raw);
      var good = baks().filter(function (x) { return x && isObj(x.state) && isObj(x.state[k]); }).pop();
      S[k] = good ? JSON.parse(JSON.stringify(good.state[k])) : d[k];
    });
  }
  var saveT = null, cloudT = null, cloudDoc = null, cloudBak = null, cloudStatus = 'off', cloudHadData = false, saveFail = false;
  function writeLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); saveFail = false; }
    catch (e) {
      // storage full: drop the disposable caches first, then retry once
      try { localStorage.removeItem('edgelab.simp'); localStorage.setItem(KEY, JSON.stringify(S)); saveFail = false; } catch (e2) { saveFail = true; }
    }
    snapshot(false);
  }
  function save() {
    clearTimeout(saveT);
    S.savedAt = Date.now();
    saveT = setTimeout(writeLocal, 150);
    if (GH.cfg) ghPush(false);
    if (cloudDoc && !cloudT) cloudT = setTimeout(function () { cloudT = null; cloudPush(); }, 8000);
  }
  // ---------- backups: never lose progress ----------
  // One snapshot per day for the last 10 days on this device, plus one in your account per weekday (7 rolling slots).
  // A snapshot is also taken before anything replaces your progress (reset, restore, adopting another device's copy).
  var BAK = 'edgelab.bak';
  function baks() { try { var b = JSON.parse(localStorage.getItem(BAK) || '[]'); return Array.isArray(b) ? b : []; } catch (e) { return []; } }
  function snapshot(force, why) {
    var sc = progressScore(S); if (!sc) return;
    var day = new Date().toISOString().slice(0, 10), b = baks();
    var last = b[b.length - 1];
    if (!force && last && last.day === day && last.score >= sc && Date.now() - last.at < 3600e3) return;
    var entry = { day: day, at: Date.now(), score: sc, why: why || 'daily', state: JSON.parse(JSON.stringify(S)) };
    if (!force && last && last.day === day && last.why === 'daily') b[b.length - 1] = entry; else b.push(entry);
    // keep: the latest per day for 10 days, plus up to 5 safety snapshots
    var safety = b.filter(function (x) { return x.why !== 'daily'; }).slice(-5), daily = b.filter(function (x) { return x.why === 'daily'; }).slice(-10);
    b = safety.concat(daily).sort(function (a, c) { return a.at - c.at; });
    for (var tries = 0; tries < 6; tries++) {
      try { localStorage.setItem(BAK, JSON.stringify(b)); break; } catch (e) { if (b.length <= 1) break; b.shift(); }
    }
    if (cloudBak && (force || !snapshot.cloudDay || snapshot.cloudDay !== day)) {
      snapshot.cloudDay = day;
      try { cloudBak(new Date().getDay()).set({ state: entry.state, at: entry.at, score: sc, why: entry.why }).catch(function () {}); } catch (e) {}
    }
  }
  function validState(s) {
    return s && typeof s === 'object' && !Array.isArray(s) && typeof s.chess === 'object' && typeof s.mkt === 'object' && typeof s.poker === 'object' && typeof s.xq === 'object';
  }
  function replaceState(ns, why) {
    snapshot(true, why || 'before restore');
    S = JSON.parse(JSON.stringify(ns)); App.S = S;
    var def = defaults(); for (var k in def) if (S[k] === undefined) S[k] = def[k];
    S.savedAt = Date.now();
    writeLocal(); if (cloudDoc) cloudPush();
  }
  function fmtAt(t) { var d = new Date(t); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
  function backupScreen() {
    screen('Backups', function (v) {
      var list = baks().slice().reverse();
      v.innerHTML = '<div><span class="eyebrow">Your progress</span><h1>Backups</h1><p class="mute small">Your progress saves on every answer. On top of that, Edge Lab keeps a copy for each of the last 10 days on this phone' + (cloudDoc ? ', 7 daily copies in your account,' : '') + ' and a safety copy before any reset or restore. You can also keep your own backup code anywhere (Notes, email).</p></div>' +
        (saveFail ? '<div class="coach wrong"><p>This phone’s storage is full, so saving here failed. Free some space or save a backup code now.</p></div>' : '') +
        '<div class="panel"><h3>Backup code</h3><p class="small mute">Copy this and paste it into Notes. Paste it back below to restore on any device, even the offline version.</p><div class="btns"><button class="btn primary" id="cp">Copy backup code</button><button class="btn" id="dl">Save as file</button></div><textarea id="code" rows="3" readonly style="width:100%;box-sizing:border-box;background:var(--panel2);color:var(--fg);border:1px solid var(--line);border-radius:10px;padding:8px;font:12px var(--mono, monospace)"></textarea></div>' +
        '<div class="panel"><h3>Restore from a code</h3><textarea id="in" rows="3" placeholder="Paste a backup code" style="width:100%;box-sizing:border-box;background:var(--panel2);color:var(--fg);border:1px solid var(--line);border-radius:10px;padding:8px;font:12px var(--mono, monospace)"></textarea><div class="btns"><button class="btn primary" id="rs">Restore this code</button><label class="btn" style="cursor:pointer">Load backup file<input type="file" id="fl" accept=".txt,text/plain" hidden></label></div><p class="small" id="rsm"></p></div>' +
        (window.claude ? '' : ghPanel()) + '<h3>Saved copies</h3><div class="list" id="bl">' + (list.length ? list.map(function (b, i) { return '<button class="item" data-b="' + i + '"><span class="grow"><span class="t">' + esc(fmtAt(b.at)) + '</span><br><span class="s">' + esc(b.why === 'daily' ? 'Daily copy' : 'Safety copy, ' + b.why) + ' · ' + (+b.score || 0) + ' things done</span></span><span class="end">Restore</span></button>'; }).join('') : '<p class="mute small">Copies appear after your first answers.</p>') + '</div>' +
        (cloudDoc ? '<button class="btn sm ghost" id="cl">Show account copies</button><div class="list" id="cll"></div>' : '');
      var code = makeCode(S);
      $('#code', v).value = code;
      $('#cp', v).onclick = function () {
        var ta = $('#code', v), done = function (ok) { toast(ok ? 'Copied (' + code.length + ' characters, ends with .END). Paste it into Notes.' : 'Press and hold the code, Select All, then Copy.'); };
        // iPhone: a read-only box can't be selected, so unlock it for the copy
        ta.removeAttribute('readonly'); ta.focus(); ta.setSelectionRange(0, code.length);
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        ta.setAttribute('readonly', ''); ta.blur();
        if (ok) return done(true);
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { done(true); }, function () { done(false); });
        else done(false);
      };
      $('#dl', v).onclick = function () {
        var name = 'edge-lab-backup-' + new Date().toISOString().slice(0, 10) + '.txt';
        // Inside Claude the page can't download directly: ask the app to save the file (it shows a confirmation).
        var dlp = (window.claude && window.claude.use) ? window.claude.use('downloads') : Promise.resolve(null);
        dlp.then(function (dl) {
          if (dl) return dl.save({ filename: name, data: code }).then(function () { toast('Backup file saved. In the other app, tap Load backup file.'); }, function (e) {
            var c = e && e.code; toast(c === 'declined' ? 'Save cancelled.' : c === 'rate_limited' ? 'One moment, then try again.' : 'Couldn’t save the file here. Use Copy backup code instead.');
          });
          plainDownload(name);
        }, function () { plainDownload(name); });
      };
      function plainDownload(name) {
        try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
        catch (e) { toast('Use Copy backup code instead.'); }
      }
      function tryRestore(text) {
        var res = readCode(text);
        if (res.err) { $('#rsm', v).textContent = res.err; return; }
        $('#rsm', v).textContent = '';
        confirmRestore(res.state, progressScore(res.state));
      }
      $('#rs', v).onclick = function () { tryRestore($('#in', v).value || ''); };
      $('#fl', v).onchange = function () {
        var f = this.files && this.files[0]; if (!f) return;
        var rd = new FileReader(); rd.onload = function () { tryRestore(String(rd.result || '')); }; rd.onerror = function () { $('#rsm', v).textContent = 'Couldn’t open that file. Try pasting the code instead.'; }; rd.readAsText(f);
      };
      ghWire(v, function () { App.back(); backupScreen(); });
      $$('[data-b]', v).forEach(function (b) { b.onclick = function () { var x = list[+b.dataset.b]; if (x && validState(x.state)) confirmRestore(x.state, x.score); }; });
      if (cloudDoc) $('#cl', v).onclick = function () {
        var out = $('#cll', v); out.innerHTML = '<p class="small mute">Loading…</p>';
        Promise.all([0, 1, 2, 3, 4, 5, 6].map(function (i) { return cloudBak(i).get().then(function (s) { return s && s.exists ? s.data() : null; }, function () { return null; }); })).then(function (r) {
          var got = r.filter(function (x) { return x && validState(x.state); }).sort(function (a, c) { return c.at - a.at; });
          out.innerHTML = got.length ? got.map(function (x, i) { return '<button class="item" data-c="' + i + '"><span class="grow"><span class="t">' + esc(fmtAt(x.at)) + '</span><br><span class="s">Account copy · ' + (+x.score || 0) + ' things done</span></span><span class="end">Restore</span></button>'; }).join('') : '<p class="small mute">No account copies yet. One is made each day you play.</p>';
          $$('[data-c]', out).forEach(function (b) { b.onclick = function () { var x = got[+b.dataset.c]; confirmRestore(x.state, x.score); }; });
        });
      };
    });
  }
  // ---------- auto-backup to Alain's private GitHub repo ----------
  // The token lives only on this phone (localStorage 'edgelab.gh'), is never part of the progress or backup codes,
  // and is only ever sent to api.github.com. The file also carries screen size and recent errors so Claude can check the app without screenshots.
  var GH = { cfg: null, sha: null, last: 0, status: '', timer: null, busy: false, ahead: null };
  try { GH.cfg = JSON.parse(localStorage.getItem('edgelab.gh') || 'null'); } catch (e) {}
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(str) { return decodeURIComponent(escape(atob(String(str).replace(/\s/g, '')))); }
  function ghReq(method, body, keepalive) {
    var c = GH.cfg; if (!c || !c.token || !c.repo) return Promise.reject(new Error('not set'));
    return fetch('https://api.github.com/repos/' + c.repo + '/contents/progress.json', {
      method: method, keepalive: !!keepalive, cache: 'no-store',
      headers: { 'Authorization': 'Bearer ' + c.token, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
  }
  // read any JSON file from the private backup repo (used by ToneBot School); null when not connected or missing
  function ghGetJSON(path) {
    var c = GH.cfg; if (!c || !c.token || !c.repo || !navigator.onLine) return Promise.resolve(null);
    return fetch('https://api.github.com/repos/' + c.repo + '/contents/' + path, { cache: 'no-store', headers: { 'Authorization': 'Bearer ' + c.token, 'Accept': 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.content ? JSON.parse(unb64(j.content)) : null; })
      .catch(function () { return null; });
  }
  function deviceInfo() {
    var vv = window.visualViewport;
    return { screen: window.screen.width + 'x' + window.screen.height, view: innerWidth + 'x' + innerHeight, vv: vv ? Math.round(vv.width) + 'x' + Math.round(vv.height) : '', app: !!navigator.standalone,
      ua: navigator.userAgent, version: (document.querySelector('script[src*="core.js"]') || {}).src || '', errors: (window.__errs || []).slice(-15) };
  }
  function ghFetchRemote() {
    return ghReq('GET').then(function (res) {
      if (res.status === 404) { GH.sha = null; return null; }
      if (!res.ok) throw new Error('GitHub said ' + res.status);
      return res.json().then(function (j) { GH.sha = j.sha; var d = JSON.parse(unb64(j.content)); return d; });
    });
  }
  function ghPush(now) {
    if (!GH.cfg || GH.busy || !navigator.onLine) return;
    if (GH.ahead) return; // the GitHub copy has more progress: never overwrite it until Alain chooses
    clearTimeout(GH.timer);
    if (!now) { GH.timer = setTimeout(function () { ghPush(true); }, Math.max(15000, 180000 - (Date.now() - GH.last))); return; }
    GH.busy = true;
    var payload = { savedAt: Date.now(), score: progressScore(S), state: S, device: deviceInfo() };
    var send = function () {
      return ghReq('PUT', { message: 'Edge Lab backup · ' + payload.score + ' things done', content: b64(JSON.stringify(payload, null, 1)), sha: GH.sha || undefined }, true)
        .then(function (res) { if (res.status === 409 || res.status === 422) { GH.sha = null; throw new Error('retry'); } if (!res.ok) throw new Error('GitHub said ' + res.status); return res.json(); })
        .then(function (j) { GH.sha = j.content && j.content.sha; GH.last = Date.now(); GH.status = 'ok'; });
    };
    (GH.sha ? send() : ghFetchRemote().then(send))
      .catch(function (e) { if (e && e.message === 'retry') return ghFetchRemote().then(send); throw e; })
      .catch(function (e) { GH.status = 'err:' + (e && e.message || e); })
      .then(function () { GH.busy = false; });
  }
  // On open: if the GitHub copy has more progress than this phone (new install, other device), offer it.
  function ghCheckOnOpen() {
    if (!GH.cfg || !navigator.onLine) return;
    ghFetchRemote().then(function (d) {
      if (d && validState(d.state) && progressScore(d.state) > progressScore(S)) {
        GH.ahead = d;
        modal('<h2>Your GitHub backup has more progress</h2><p class="mute">Backup from ' + esc(fmtAt(d.savedAt)) + ': ' + progressScore(d.state) + ' things done. This phone: ' + progressScore(S) + '.</p><div class="btns"><button class="btn" id="no">Keep this phone’s</button><button class="btn primary" id="yes">Restore it</button></div>');
        $('#no').onclick = function () { GH.ahead = null; closeModal(); ghPush(true); };
        $('#yes').onclick = function () { replaceState(d.state, 'before restoring from GitHub'); GH.ahead = null; closeModal(); toast('Restored from GitHub.'); tab('home'); };
      } else ghPush(true);
    }, function (e) { GH.status = 'err:' + (e && e.message || e); });
  }
  function ghPanel() {
    var c = GH.cfg;
    var st = !c ? '' : GH.status === 'ok' ? 'Backed up ' + esc(fmtAt(GH.last)) : GH.status.indexOf('err:') === 0 ? 'Last try failed (' + esc(GH.status.slice(4)) + '). It retries automatically.' : navigator.onLine ? 'Connected. First backup in a moment.' : 'Offline: it backs up next time you’re online.';
    return '<div class="panel"><h3>Auto-backup to your GitHub</h3>' + (c
      ? '<p class="small">On · <span class="mono">' + esc(c.repo) + '</span></p><p class="small mute" id="ghst">' + st + '</p><div class="btns"><button class="btn primary" id="ghnow">Back up now</button><button class="btn" id="ghrs">Restore from GitHub</button><button class="btn ghost" id="ghoff">Turn off</button></div>'
      : '<p class="small mute">Saves your progress to your own private GitHub repo every few minutes while you play, so a lost phone or deleted icon costs nothing. Paste the access token you made on GitHub (it stays on this phone).</p><input id="ghrepo" value="alainvu16/edgelab-data" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:100%;box-sizing:border-box;background:var(--panel2);color:var(--fg);border:1px solid var(--line);border-radius:10px;padding:10px;font:13px var(--mono, monospace)"><input id="ghtok" type="password" placeholder="github_pat_…" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:100%;box-sizing:border-box;background:var(--panel2);color:var(--fg);border:1px solid var(--line);border-radius:10px;padding:10px;font:13px var(--mono, monospace)"><button class="btn primary" id="ghon">Connect</button>') + '<p class="small" id="ghm"></p></div>';
  }
  function ghWire(v, redraw) {
    if ($('#ghon', v).id === 'ghon') $('#ghon', v).onclick = function () {
      var repo = ($('#ghrepo', v).value || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, ''), tok = ($('#ghtok', v).value || '').trim();
      if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || tok.length < 20) { $('#ghm', v).textContent = 'Check the repo name (owner/name) and paste the whole token.'; return; }
      $('#ghm', v).textContent = 'Checking…';
      var prev = GH.cfg; GH.cfg = { repo: repo, token: tok };
      fetch('https://api.github.com/repos/' + repo, { headers: { 'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json' }, cache: 'no-store' }).then(function (res) {
        if (res.status === 401) throw new Error('GitHub didn’t accept that token. Make a new one and paste it again.');
        if (res.status === 404) throw new Error('Can’t see ' + repo + '. Check the name, and that the token includes that repo.');
        if (!res.ok) throw new Error('GitHub said ' + res.status + '.');
        return res.json();
      }).then(function (j) {
        if (j.permissions && j.permissions.push === false) throw new Error('The token can read but not write. Set Contents to “Read and write”.');
        try { localStorage.setItem('edgelab.gh', JSON.stringify(GH.cfg)); } catch (e) {}
        GH.sha = null; GH.status = ''; redraw(); ghCheckOnOpen();
      }).catch(function (e) { GH.cfg = prev; $('#ghm', v).textContent = (e && e.message) || 'Couldn’t reach GitHub. Check your connection.'; });
    };
    if ($('#ghnow', v).id === 'ghnow') $('#ghnow', v).onclick = function () { GH.ahead = null; GH.last = 0; $('#ghst', v).textContent = 'Backing up…'; ghPush(true); setTimeout(redraw, 2500); };
    if ($('#ghrs', v).id === 'ghrs') $('#ghrs', v).onclick = function () {
      $('#ghm', v).textContent = 'Loading…';
      ghFetchRemote().then(function (d) { if (!d || !validState(d.state)) { $('#ghm', v).textContent = 'No backup on GitHub yet.'; return; } $('#ghm', v).textContent = ''; confirmRestore(d.state, d.score); }, function (e) { $('#ghm', v).textContent = 'Couldn’t reach GitHub (' + ((e && e.message) || 'offline') + ').'; });
    };
    if ($('#ghoff', v).id === 'ghoff') $('#ghoff', v).onclick = function () { GH.cfg = null; try { localStorage.removeItem('edgelab.gh'); } catch (e) {} redraw(); };
  }
  window.addEventListener('online', function () { if (GH.cfg) ghPush(true); });
  // Backup code: EDGE1:<base64 of your progress>.END  (the .END lets us spot a code that got cut off when copying)
  function makeCode(s) { return 'EDGE1:' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))) + '.END'; }
  function readCode(text) {
    var t = String(text || '');
    var i = t.indexOf('EDGE1:');
    if (i < 0) {
      var j = t.indexOf('{'); // a raw backup file also works
      if (j >= 0) { try { var raw = JSON.parse(t.slice(j)); if (validState(raw)) return { state: raw }; } catch (e) {} }
      return { err: t.trim() ? 'That isn’t an Edge Lab backup code: it should start with EDGE1: . Your phone may have pasted something else. Copy the code again and paste it here.' : 'Paste your backup code in the box first.' };
    }
    t = t.slice(i + 6);
    var k = t.indexOf('.END'), complete = k >= 0;
    if (complete) t = t.slice(0, k);
    t = t.replace(/[^A-Za-z0-9+\/=]/g, ''); // drop spaces, line breaks and stray characters added by Notes or Messages
    var st = null;
    try { st = JSON.parse(decodeURIComponent(escape(atob(t)))); } catch (e) { st = null; }
    if (validState(st)) return { state: st };
    return { err: complete ? 'That code is damaged. Copy a fresh code from the other app and try again.' : 'That code is cut off: the full code ends with .END. Copy the whole code again (or use Save as file / Load backup file).' };
  }
  function confirmRestore(st, sc) {
    modal('<h2>Restore this copy?</h2><p class="mute">It has ' + (+sc || 0) + ' things done; you have ' + progressScore(S) + ' now. Your current progress is saved as a safety copy first, so you can switch back.</p><div class="btns"><button class="btn" id="no">Cancel</button><button class="btn primary" id="yes">Restore</button></div>');
    $('#no').onclick = closeModal;
    $('#yes').onclick = function () { replaceState(st, 'before restore'); closeModal(); toast('Restored.'); tab('home'); };
  }
  // how much real activity a state holds, so an empty copy never overwrites a played one
  // fills in fields a save is missing, or holds as the wrong type, and leaves every good field alone
  function fill(o, d) { for (var k in d) if (o[k] == null || typeof o[k] !== typeof d[k] || Array.isArray(o[k]) !== Array.isArray(d[k])) o[k] = d[k]; return o; }
  function progressScore(s) {
    if (!s) return 0;
    var c = s.chess || {}, x = s.xq || {}, p = s.poker || {}, m = s.mkt || {}, v = s.vocab || {};
    var g = function (o) { return o ? (o.w || 0) + (o.l || 0) + (o.d || 0) : 0; };
    return Object.keys(c.solved || {}).length + g(c.games) + Object.keys(c.lessons || {}).length + g(x.games) + Object.keys(x.lessons || {}).length + (p.total || 0) + (p.hands || 0) + (m.answered || 0) + (v.n || 0) + (c.placed ? 1 : 0) + (p.placed ? 1 : 0) + (m.placed ? 1 : 0) + (x.placed ? 1 : 0);
  }
  function cloudPush() {
    if (!cloudDoc) return;
    if (progressScore(S) === 0 && !cloudHadData) return; // nothing worth writing yet
    var snap = JSON.parse(JSON.stringify(S));
    cloudDoc.set({ state: snap, savedAt: snap.savedAt || Date.now() }).then(function () { cloudStatus = 'ok'; }, function () { cloudStatus = 'err'; });
  }
  // Cloud sync: progress follows the account across phone, Safari and the Claude app.
  function cloudInit() {
    if (!window.claude || !window.claude.use) return;
    Promise.all([window.claude.use('db'), window.claude.use('user')]).then(function (r) {
      var db = r[0], user = r[1]; if (!db || !user) return;
      return user.id().then(function (uid) {
        if (!uid) return;
        cloudDoc = db.doc('data/users/' + uid + '/progress');
        cloudBak = function (i) { return db.doc('data/users/' + uid + '/backup' + i); };
        return cloudDoc.get().then(function (snap) {
          var d = snap && snap.exists ? snap.data() : null;
          var cs = d && d.state ? progressScore(d.state) : 0, ls = progressScore(S);
          if (d && d.state) cloudHadData = true;
          if (d && d.state && (cs > ls || (cs === ls && cs > 0 && (d.savedAt || 0) > (S.savedAt || 0) + 2000))) {
            // cloud copy is newer (played on another device): adopt it
            snapshot(true, 'before syncing from another device');
            S = JSON.parse(JSON.stringify(d.state)); App.S = S; /* cloud snapshots are read-only: work on a copy */ var def = defaults(); for (var k in def) if (S[k] === undefined) S[k] = def[k];
            try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
            cloudStatus = 'ok';
            tab(curTab);
          } else { cloudStatus = 'ok'; cloudPush(); }
        });
      });
    }).catch(function () { cloudStatus = 'err'; });
  }
  window.addEventListener('pagehide', function () { clearTimeout(saveT); writeLocal(); if (GH.cfg && Date.now() - GH.last > 20000) ghPush(true); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { clearTimeout(saveT); writeLocal(); if (GH.cfg && Date.now() - GH.last > 20000) ghPush(true); if (cloudDoc) { clearTimeout(cloudT); cloudT = null; cloudPush(); } } });
  // ---------- pronunciation: tap the speaker to hear a word (phone's built-in voice, works offline; silent unless tapped) ----------
  var canSay = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  function say(word) {
    if (!canSay || !word) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(word).replace(/\s*\/\s*/g, ', '));
      var vs = speechSynthesis.getVoices().filter(function (x) { return /^en[-_]US/i.test(x.lang); });
      var best = vs.filter(function (x) { return /samantha|enhanced|premium|natural/i.test(x.name); })[0] || vs[0];
      if (best) u.voice = best;
      u.lang = 'en-US'; u.rate = 0.85;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  // sound-it-out spelling next to the speaker (e.g. "yoo-BIK-wih-tus"); shown even when the phone can't speak
  function respell(word) {
    if (typeof RESPELL === 'undefined' || !word) return '';
    var r = RESPELL[word]; if (!r) { var lw = String(word).toLowerCase(); for (var k in RESPELL) if (k.toLowerCase() === lw) { r = RESPELL[k]; break; } }
    return r ? '<span class="rsp mono" style="margin-left:6px;font-size:12px;font-weight:500;letter-spacing:.02em;color:var(--mute)">' + esc(r) + '</span>' : '';
  }
  function sayBtn(word) {
    if (!canSay) return respell(word);
    return respell(word) + '<button type="button" class="say" data-say="' + esc(word) + '" aria-label="Hear ' + esc(word) + '"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>';
  }
  if (typeof document !== 'undefined') document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-say]'); if (b) { e.preventDefault(); e.stopPropagation(); say(b.dataset.say); } }, true);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Missing elements return a detached stand-in, so a callback that finishes after you leave a screen can't crash the app.
  function $(sel, el) { return (el || document).querySelector(sel) || document.createElement('div'); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  // ---------- navigation ----------
  var mods = {}, curTab = 'home', stack = [];
  function reg(name, mod) { mods[name] = mod; }
  // the bottom bar: Today, Games, Markets, Words, Progress. Chess, xiangqi and poker are sections of their own that sit one step under Games
  var HUBS = { home: function () { home(); }, games: function () { gamesScreen(); }, words: function () { wordsScreen(); }, progress: function () { PC.screen(); } }, UNDER = { chess: 'games', xq: 'games', poker: 'games' }, gamesShot = null;
  function depth() { return stack.length + (UNDER[curTab] ? 1 : 0); }
  function mark(name) { document.body.dataset.area = name; $$('#tabs button').forEach(function (b) { b.setAttribute('aria-current', b.dataset.tab === (UNDER[name] || name) ? 'true' : 'false'); }); }
  function tab(name) {
    if (curTab === 'games' && stack.length === 1) gamesShot = ghost();
    curTab = name; stack = []; if (typeof PC !== 'undefined' && !QP.today) PC.stop();
    mark(name);
    if (HUBS[name]) HUBS[name](); else { mods[name].home(); offerPlacement(name); }
  }
  function offerPlacement(name) {
    var m = mods[name], s = App.S[name];
    if (!m.place || s.placed) return;
    var label = { chess: 'chess', xq: 'xiangqi', poker: 'poker', mkt: 'markets' }[name];
    modal('<div class="grab"></div><span class="eyebrow">Find your level</span><h2>How much ' + label + ' do you know?</h2><p class="mute">A quick placement (about 2 minutes) gets harder when you’re right and easier when you miss, then starts you at the right level. Skip it to start from the basics.</p><div class="btns"><button class="btn" id="pskip">Start from scratch</button><button class="btn primary" id="pgo">Place me</button></div>', false);
    $('#pskip').onclick = function () { App.S[name].placed = 'skip'; save(); closeModal(); };
    $('#pgo').onclick = function () { closeModal(); if (m.baseline) m.baseline(); else m.place(); };
  }
  // ---------- baseline tests (Oct 18, Alain: "a baseline test and then from there I can learn upwards … one subject at a time") ----------
  // Each subject module registers baseline(); it tests what you already know, marks it done so you start where you are,
  // and saves a dated report (S.baseline[k] = history, newest last) so a retake later shows how far you've come.
  var BL_NAME = { chess: 'Chess', xq: 'Xiangqi', poker: 'Poker', mkt: 'Markets', words: 'Words', math: 'Quick Math' };
  function baselines(k) { S.baseline = S.baseline || {}; return S.baseline[k] || []; }
  function baselineSave(k, rec) { S.baseline = S.baseline || {}; rec.d = dayKey(new Date()); (S.baseline[k] = S.baseline[k] || []).push(rec); if (S.baseline[k].length > 12) S.baseline[k].splice(1, S.baseline[k].length - 12); /* the first one stays, to compare with */ if (mods[k]) S[k].placed = 'baseline'; save(); }
  function baseline(k) { (mods[k] || { baseline: function () { LN.baseline(k); } }).baseline(); } // words and math have no section of their own: LN runs theirs
  function baselineBtn(k) {
    return !mods[k] || !mods[k].baseline || baselines(k).length ? '' : cell('id="bltest"', 'pace', 'Find your level', '6 minutes. Skips what you already know');
  }
  function baselineLink(k) { var h = baselines(k), last = h[h.length - 1]; return last ? '<button class="item" id="blagain"><span class="grow"><span class="t">Baseline: ' + esc(last.headline || '') + '</span><br><span class="s">Taken ' + last.d + ' · tap to see it or retake</span></span><span class="end">›</span></button>' : ''; }
  // the report screen: this result, the one before it, and what to do next
  function baselineReport(k) {
    var h = baselines(k), last = h[h.length - 1], prev = h[h.length - 2];
    screen(BL_NAME[k] + ' baseline', function (v) {
      if (!last) { v.innerHTML = '<p class="mute">No baseline yet.</p>'; return; }
      v.innerHTML = '<div><span class="eyebrow">Baseline · ' + last.d + '</span><h1>' + esc(last.headline) + '</h1></div>' +
        '<div class="panel" style="gap:6px">' + (last.lines || []).map(function (l) { return '<div class="small">' + l + '</div>'; }).join('') + '</div>' +
        (prev ? '<div class="panel" style="gap:4px"><span class="eyebrow">Last time · ' + prev.d + '</span><div class="small">' + esc(prev.headline) + '</div>' + (h.length > 2 ? '<span class="eyebrow" style="margin-top:6px">First test · ' + h[0].d + '</span><div class="small">' + esc(h[0].headline) + '</div>' : '') + '</div>' : '') +
        (last.next ? coachHTML('info', '<b>Start here:</b> ' + last.next) : '') +
        '<div class="btns"><button class="btn primary" id="blgo">Start learning</button><button class="btn" id="blre">Retake baseline</button></div>';
      $('#blgo', v).onclick = function () { stack = []; if (QP.today) { PC.roundOver(); qpBlockDone(function () {}, true); } else if (mods[k]) playNow(k); else LN.learn(k); };
      $('#blre', v).onclick = function () { baseline(k); };
    });
  }
  // small adaptive helper: a staircase that homes in on a level (start, step shrinks each answer)
  function staircase(start, step, min, lo, hi) { var st0 = { at: start, step: step, hist: [] }; st0.answer = function (ok) { st0.hist.push(st0.at); st0.at = Math.max(lo || 0, Math.min(hi || 99999, st0.at + (ok ? 1 : -1) * st0.step)); st0.step = Math.max(min || 50, Math.round(st0.step * 0.7)); }; st0.result = function () { var t = st0.hist.slice(-4).concat([st0.at]); return Math.round(t.reduce(function (a, b) { return a + b; }, 0) / t.length); }; return st0; }
  // screen(title, renderFn): renderFn(viewEl) draws; pushes onto back stack
  function screen(title, fn, opts) {
    opts = opts || {};
    if (opts.replace) stack.pop();
    var top = stack[stack.length - 1]; if (top) top.y = $('#main').scrollTop; if (stack.length === 1) rootY = top.y;
    stack.push({ title: title, fn: fn, full: !!opts.full, info: opts.info, under: !top ? (UNDER[curTab] ? gamesShot : null) : QP.today && stack.length === 1 && homeShot ? homeShot : ghost() });
    draw();
  }
  var backTap = false; // true only when the person taps the back arrow or swipes (activities also call back() when a round ends)
  var homeShot = null; // what Home looked like when today's plan was started from it: swiping back shows it underneath
  var rootY = 0;       // how far down the section page was, so going back lands where you left
  function back() {
    var y = stack.length === 2 ? rootY : (stack[stack.length - 2] || {}).y || 0;
    stack.pop();
    if (!stack.length) { tab(curTab); } else draw();
    $('#main').scrollTop = y;
    // today's plan: backing out keeps your place in the plan and returns to Home; an activity that ended by itself moves on to the next item
    if (QP.active && QP.today) {
      if (backTap && stack.length <= 1) { endRun(); tab('home'); return; }
      if (!backTap) setTimeout(function () { if (QP.active && QP.today && stack.length <= 1 && !$('#modal').innerHTML) { PC.roundOver(); qpBlockDone(function () {}, true); } }, 0);
      return;
    }
    // quick play is continuous: if you leave an activity and nothing new opens, the next block starts by itself
    // Oct 18: in a section's Play now, backing out means you're done: stop quietly (Play now on the section page restarts it)
    if (backTap && QP.active && QP.only && stack.length <= 1) { playNowEnd(); tab(curTab); return; }
    if (QP.active) setTimeout(function () { if (QP.active && stack.length <= 1 && !$('#modal').innerHTML) qpBlockDone(function () {}, true); }, 0);
  }
  function draw() {
    var top = stack[stack.length - 1];
    slide();
    // fresh container each screen, so callbacks from an abandoned screen write into a detached node
    var old = $('#view'), view = document.createElement('div'); view.className = 'wrap'; view.id = 'view';
    old.parentNode.replaceChild(view, old);
    header(top.title, stack.length > 1); document.body.classList.toggle('full', !!top.full); // a game that needs the whole screen hides the bottom bar
    top.fn(view); bigTitle();
    if (stack.length === 1) setTimeout(function () { if (stack.length === 1 && !$('#modal').innerHTML && limitDue()) limitSheet(); }, 450); // leaving a side game is a natural pause too
    $('#main').scrollTop = 0;
    if (typeof PC !== 'undefined') PC.mark();
  }
  function root(title, fn) { stack = []; screen(title, fn); }

  // ---------- iPhone-style movement: screens push in from the right, slide back out, and follow your finger from the left edge ----------
  var still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var EASE = 'cubic-bezier(.32,.72,0,1)', was = null, noSlide = false;
  // a picture of the current screen: a copy with its ids removed, so no code can mistake it for the live one
  function ghost() {
    var m = $('#main'), g = document.createElement('div'); g.className = 'shot'; g.setAttribute('aria-hidden', 'true');
    var c = $('#view').cloneNode(true); c.removeAttribute('id'); $$('[id]', c).forEach(function (x) { x.removeAttribute('id'); });
    var hold = document.createElement('div'); hold.style.transform = 'translateY(' + -m.scrollTop + 'px)'; hold.appendChild(c); g.appendChild(hold);
    g.style.top = m.offsetTop + 'px'; g.style.height = m.offsetHeight + 'px'; return g;
  }
  function anim(el, from, to, ms) { return el.animate ? el.animate([{ transform: 'translateX(' + from + ')' }, { transform: 'translateX(' + to + ')' }], { duration: ms || 360, easing: EASE, fill: 'both' }) : { cancel: function () {} }; }
  // several screens can change in one tap (back, then the next puzzle): only the first and last count
  function slide() {
    if (was || noSlide || still.matches || document.hidden || !$('#view').children.length) return;
    was = { g: ghost(), n: was0.n };
    requestAnimationFrame(function () {
      var w = was; was = null; var d = depth() - w.n; was0 = { n: depth() };
      if (!d || (d > 0 && depth() < 2) || $('#main').classList.contains('drag')) return;
      var m = $('#main'); w.g.classList.add(d > 0 ? 'below' : 'above'); m.parentNode.appendChild(w.g); m.classList.add('moving');
      var a = anim(m, d > 0 ? '100%' : '-28%', '0'), b = anim(w.g, '0', d > 0 ? '-28%' : '100%');
      setTimeout(function () { a.cancel(); b.cancel(); w.g.remove(); if (!$('.shot').parentNode) m.classList.remove('moving'); }, 370);
    });
  }
  var was0 = { n: 0 };
  function settle() { was0 = { n: depth() }; }
  function swipeBack() {
    var m = $('#main'), t = null;
    function clear() { if (t && t.g) t.g.remove(); m.style.transform = ''; m.classList.remove('moving', 'drag'); t = null; }
    m.addEventListener('touchstart', function (e) { if (t || e.touches.length !== 1 || depth() < 2 || e.touches[0].clientX > 24 || $('#modal').innerHTML) return; t = { x: e.touches[0].clientX, y: e.touches[0].clientY, at: Date.now(), on: false }; }, { passive: true });
    m.addEventListener('touchmove', function (e) {
      if (!t || t.end) return; var dx = e.touches[0].clientX - t.x, dy = Math.abs(e.touches[0].clientY - t.y);
      if (!t.on) { if (dy > 10 && dy > dx) { t = null; return; } if (dx < 8) return; t.on = true; t.g = (stack[stack.length - 1] || {}).under; if (t.g) { t.g.className = 'shot below'; m.parentNode.appendChild(t.g); } m.classList.add('moving', 'drag'); }
      e.preventDefault(); t.dx = Math.max(0, dx); m.style.transform = 'translateX(' + t.dx + 'px)'; if (t.g) t.g.style.transform = 'translateX(' + (-28 + 28 * t.dx / innerWidth) + '%)';
    }, { passive: false });
    function end(e) {
      if (!t || t.end) return; if (!t.on) { t = null; return; }
      var go = e.type === 'touchend' && (t.dx > innerWidth * .38 || (t.dx > 40 && t.dx / (Date.now() - t.at) > .45)); t.end = true;
      var a = anim(m, t.dx + 'px', go ? '100%' : '0', 220); if (t.g) t.g.style.transition = 'transform .22s', t.g.style.transform = go ? 'none' : 'translateX(-28%)';
      setTimeout(function () { if (go) { noSlide = true; goBack(); noSlide = false; settle(); } a.cancel(); clear(); }, 220);
    }
    m.addEventListener('touchend', end); m.addEventListener('touchcancel', end);
  }
  function goBack() { if (stack.length === 1 && UNDER[curTab]) { if (QP.active) endRun(); return tab(UNDER[curTab]); } backTap = true; try { back(); } finally { backTap = false; } }

  function header(title, canBack) {
    var h = $('#top'), info = canBack && (stack[stack.length - 1] || {}).info, up = !canBack && !!UNDER[curTab], run = QP.active && canBack, on = S.session && S.session.active;
    h.innerHTML = '<div class="hl">' + (canBack || up ? '<button class="back" aria-label="Back" id="bk"><svg viewBox="0 0 12 21" width="12" height="21" aria-hidden="true"><path d="M10.5 1.5 1.5 10.5l9 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' : '') + '</div>' +
      '<div class="crumb">' + esc(title === 'Home' ? 'Today' : title) + '</div><div class="hr">' + (info ? '<button class="hbtn" id="ginfo" aria-label="Progress and rules"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5.4M12 7.4v.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>' : '') +
      (run ? '<button class="hbtn" id="qpn">Switch</button>' : on ? '<button class="timer" id="tm" aria-label="Session timer"></button>' : canBack && typeof PC !== 'undefined' && PC.over() ? '<button class="timer low" id="lim" aria-label="Past your daily limit">' + Math.floor(PC.used()) + ' min</button>' : !canBack && !up ? '<button class="hbtn" id="gear" aria-label="Settings"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><use href="#i-gear"/></svg></button>' : '') + '</div>' +
      (run && QP.today ? '<div class="planbar" role="img" aria-label="Today’s plan">' + PC.items().map(function (i) { var d = PC.isDone(i); return '<i><b style="width:' + (d ? 100 : Math.round(PC.part(i) * 100)) + '%"></b></i>'; }).join('') + '</div>' + HS.barHTML(PC.cur()) : '');
    if (run) $('#qpn').onclick = switchSheet;
    if (canBack || up) $('#bk').onclick = goBack; if (info) $('#ginfo').onclick = function () { info(); };
    if ($('#gear').id) $('#gear').onclick = settingsScreen;
    if ($('#tm').id) $('#tm').onclick = sessionSheet;
    if ($('#lim').id) $('#lim').onclick = function () { limitSheet(); };
    document.body.classList.toggle('deep', canBack); document.body.classList.toggle('run', !!run); // inside a plan or quick play the tab bar steps aside
    h.classList.remove('scrolled'); bigTitle();
    tickUI();
  }
  // a page that already shows its name in big letters doesn't repeat it in the bar until you scroll
  function bigTitle() { var t = $('#top .crumb'), b = $('#view h1'); $('#top').classList.toggle('home', !!b && !!t && b.textContent === t.textContent); }
  function reheader() { var t = stack[stack.length - 1]; if (t) header(t.title, stack.length > 1); }

  // ---------- session timer ----------
  var lastTick = Date.now(), lastTouch = Date.now();
  document.addEventListener('pointerdown', function () { lastTouch = Date.now(); }, true);
  document.addEventListener('keydown', function () { lastTouch = Date.now(); }, true);
  var HOUR_GOAL = 25;
  function hoursOf(tab) { return ((S.hours || {})[tab] || 0) / 3600000; }
  function fmt(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function tick() {
    var now = Date.now(), dt = Math.min(now - lastTick, 5000); lastTick = now;
    var vis = document.visibilityState !== 'hidden';
    if (vis && S.session.active) {
      S.session.used += dt; S.session.sinceBreak += dt; save();
    }
    if (vis && (!HUBS[curTab] || stack.length > 1) && now - lastTouch < 120000) { logDay(); if (typeof PC !== 'undefined') limitTick(dt); } // Oct 18: daily games opened from Home count as a training day too
    if (vis && !HUBS[curTab] && now - lastTouch < 120000) {
      S.hours = S.hours || {}; S.hours[curTab] = (S.hours[curTab] || 0) + dt;
      if (Math.floor((S.hours[curTab] - dt) / 60000) !== Math.floor(S.hours[curTab] / 60000)) save();
    }
    tickUI();
  }
  // ---------- daily limit: a heads-up 5 minutes before, a word when you reach it, then a sheet at the next natural pause ----------
  function limitTick(dt) {
    var a = PC.used(), at = PC.warnAt(); PC.tick(dt); var b = PC.used();
    if (Math.floor(a) !== Math.floor(b)) save(); // side games don't save every minute by themselves
    if (a < at - 5 && b >= at - 5) toast('5 minutes left before your daily limit');
    if (a < at && b >= at) { toast(Math.round(b) + ' minutes today. Finish this one, then stop.'); reheader(); }
  }
  var LIMIT_LINES = ['The horse is tired. You might be too.', 'The board will still be here tomorrow. So will your rook.', 'Even the casino sends people home. Eventually.', 'Nobody ever won tomorrow by staying up for it.'];
  function limitDue() { return typeof PC !== 'undefined' && PC.used() >= PC.warnAt(); }
  function limitSheet(more) {
    var sh = modal('<div class="fin">' + knight(96, dayFull()) + '<h2 class="finv">' + Math.floor(PC.used()) + ' minutes today</h2><p class="mute">' + LIMIT_LINES[new Date().getDate() % LIMIT_LINES.length] + '</p></div>' +
      '<button class="btn primary big" id="lmstop">Stop for today</button><button class="btn ghost" id="lmmore">15 more minutes</button>', false);
    $('#lmstop', sh).onclick = function () { PC.snooze(); S.session.active = false; endRun(); tab('home'); };
    $('#lmmore', sh).onclick = function () { PC.snooze(); closeModal(); if (more) more(); };
  }
  function tickUI() {
    var t = $('#tm'); if (!t) return;
    var ss = S.session;
    if (!ss.active) return;
    var left = ss.limit * 60000 - ss.used;
    t.textContent = left > 0 ? fmt(left) + ' left' : 'Time’s up';
    t.className = 'timer' + (left < 5 * 60000 ? ' low' : '');
  }
  // local calendar day (the old UTC key flipped at 8 PM Eastern)
  // Oct 18 ("count the days more accurately"): days are calendar days in your time zone. Moving a day back uses the calendar
  // (setDate at noon), not minus 24 hours, so daylight-saving changes can't skip or double a day. Any answer or training screen logs the day.
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); }
  function logDay() { var dk = dayKey(new Date()); S.dayLog = S.dayLog || {}; if (!S.dayLog[dk]) { S.dayLog[dk] = 1; var dks = Object.keys(S.dayLog).sort(); if (dks.length > 400) delete S.dayLog[dks[0]]; save(); } }
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  // streak = consecutive days with any training, counted from today (or yesterday if you haven't trained yet today)
  function streak() {
    var log = S.dayLog || {}, d = addDays(new Date(), 0), n = 0;
    var has = function (x) { return !!log[dayKey(x)]; };
    if (!has(d)) d = addDays(d, -1);
    while (has(d) && n < 999) { n++; d = addDays(d, -1); }
    return n;
  }
  // a time box belongs to the day it was started: a new day starts fresh
  function sessionNewDay() { if (S.session && S.session.active && S.session.day !== dayKey(new Date())) { S.session.active = false; S.session.used = 0; save(); } }
  function startSession(min) {
    S.session = { limit: min, active: true, used: 0, sinceBreak: 0, extended: false, day: dayKey(new Date()) };
    var today = new Date().toDateString();
    if (S.lastDay !== today) {
      var y = addDays(new Date(), -1).toDateString();
      S.streakDays = S.lastDay === y ? S.streakDays + 1 : 1; S.lastDay = today;
    }
    save(); reheader();
  }
  function sessionSheet() {
    var ss = S.session;
    var opts = [15, 30, 45, 60, 90];
    modal('<div class="grab"></div><h2>Sessions, breaks and look</h2><p class="mute">Pick how long you want to train. You will get a heads-up when time is up, never in the middle of a game.</p>' +
      '<div class="btns">' + opts.map(function (m) { return '<button class="btn' + (ss.active && ss.limit === m ? ' primary' : '') + '" data-m="' + m + '">' + m + ' min</button>'; }).join('') + '</div>' +
      '<h3>Market breaks</h3><p class="mute small">During a timed session, a short trading quiz after this much play.</p>' +
      '<div class="seg" id="bev">' + [8, 12, 20, 0].map(function (m) { return '<button aria-pressed="' + (S.breakEvery === m) + '" data-b="' + m + '">' + (m ? m + ' min' : 'Off') + '</button>'; }).join('') + '</div>' +
      '<h3>Look</h3><div class="seg" id="skn">' + [['app', 'iPhone'], ['future', 'Mission console']].map(function (o) { return '<button aria-pressed="' + ((S.skin === 'future' ? 'future' : 'app') === o[0]) + '" data-look="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      '<h3>Full-day nudge</h3><p class="mute small">In quick play, once a day after this many answers, a suggestion to stop for the day.</p>' +
      '<div class="seg" id="fdn">' + [120, 180, 250, 0].map(function (m) { var cur = S.fullDay == null ? 180 : S.fullDay; return '<button aria-pressed="' + (cur === m) + '" data-fd="' + m + '">' + (m || 'Off') + '</button>'; }).join('') + '</div>' +
      (sampleFn ? '<h3>Explain like I’m 5</h3><div class="seg" id="simps">' + [['off', 'Button only'], ['wrong', 'When I’m wrong'], ['always', 'Always']].map(function (o) { return '<button aria-pressed="' + ((S.simple || 'wrong') === o[0]) + '" data-sm="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div><p class="mute small">Rewrites coach notes in kid-simple words using Claude (needs a connection).</p>' : '') +
      '<h3>Celebrations</h3><div class="seg" id="fxs"><button aria-pressed="' + (S.fx !== false) + '" data-fx="1">On</button><button aria-pressed="' + (S.fx === false) + '" data-fx="0">Off</button></div><p class="mute small">After wins and level-ups: dollar bills, poker chips, gold chess pieces and xiangqi discs rain down. Tap On to preview.</p>' +
      (ss.active ? '<button class="btn ghost" id="endS">End session now</button>' : '') +
      '<button class="btn ghost" id="cls">Close</button>');
    $$('#modal [data-m]').forEach(function (b) { b.onclick = function () { startSession(+b.dataset.m); closeModal(); }; });
    $$('#modal [data-b]').forEach(function (b) { b.onclick = function () { S.breakEvery = +b.dataset.b; save(); sessionSheet(); }; });
    $$('#modal [data-look]').forEach(function (b) { b.onclick = function () { S.skin = b.dataset.look; save(); applySkin(); sessionSheet(); }; });
    $$('#modal [data-fd]').forEach(function (b) { b.onclick = function () { S.fullDay = +b.dataset.fd; save(); sessionSheet(); }; });
    $$('#modal [data-sm]').forEach(function (b) { b.onclick = function () { S.simple = b.dataset.sm; save(); sessionSheet(); }; });
    $$('#modal [data-fx]').forEach(function (b) { b.onclick = function () { S.fx = b.dataset.fx === '1'; save(); sessionSheet(); if (S.fx) celebrate('level'); }; });
    if ($('#endS')) $('#endS').onclick = function () { closeModal(); timesUp(true); };
    $('#cls').onclick = closeModal;
  }
  function timesUp(manual) {
    var ss = S.session;
    var mins = Math.round(ss.used / 60000);
    modal('<div class="grab"></div><span class="eyebrow">Session complete</span><h2>' + mins + ' focused minutes</h2>' +
      '<p>' + (manual ? 'Nice work.' : 'You hit the limit you set.') + ' Short daily sessions beat long ones: your brain locks in patterns while you rest.</p>' +
      '<div class="stats">' + levelStats() + '</div>' + WZ.card('home', true) +
      '<div class="btns">' + (!ss.extended && !manual ? '<button class="btn" id="ext">5 more minutes</button>' : '') + '<button class="btn primary" id="done">Done for now</button></div>');
    if ($('#ext')) $('#ext').onclick = function () { ss.limit += 5; ss.extended = true; save(); closeModal(); };
    $('#done').onclick = function () { ss.active = false; save(); closeModal(); tab('home'); };
  }
  // Call at natural pauses (game over, puzzle solved, hand finished).
  function checkpoint(done) {
    var ss = S.session;
    if (limitDue() && !(QP.active && QP.today && PC.curDone() && !PC.next())) { limitSheet(function () { checkpoint(done); }); return; } // the end of the plan gets its finish first
    if (ss.active && ss.used >= ss.limit * 60000) {
      if (!QP.active) { timesUp(false); return; }
      if (!QP.limitNoted) { QP.limitNoted = true; toast('Your ' + ss.limit + ' minutes are up · quick play keeps going until you stop'); }
    }
    if (QP.active) {
      if (QP.today) { ss.sinceBreak = 0; save(); if (PC.curDone()) { PC.roundOver(); qpBlockDone(done || function () {}); } else { reheader(); if (done) done(); } return; }
      QP.count++;
      if (QP.count >= QP.quota || Date.now() - QP.start > 7 * 60000) { save(); qpBlockDone(done || function () {}); return; }
      ss.sinceBreak = 0; // quick play already rotates through markets
    }
    if (S.breakEvery && curTab !== 'mkt' && ss.sinceBreak >= S.breakEvery * 60000 && mods.mkt) {
      ss.sinceBreak = 0; save();
      if (typeof POP !== 'undefined') POP.round(3, done || function () {}); else mods.mkt.breakQuiz(done || function () {});
      return;
    }
    // every few pauses, a 10-second word recall so new vocabulary doesn't fade
    S.cp = (S.cp || 0) + 1;
    // Oct 18: every 4th pause, one pop-up question that rotates through every bank (markets, quotes, street smarts, math, words, outside the box)
    if (S.cp % 4 === 0 && typeof POP !== 'undefined') { save(); POP.one(done || function () {}); return; }
    if (S.cp % 4 === 0 && typeof WZ !== 'undefined' && WZ.recallDue()) { save(); WZ.recallModal(done || function () {}); return; }
    save();
    if (done) done();
  }

  // ---------- quick play: the app picks what to train and rotates ----------
  var QP = { active: false, count: 0, quota: 1, start: 0, last: null, lastLabel: '', blocks: {}, n: 0 };
  var QNAME = { chess: 'Chess', xq: 'Xiangqi', poker: 'Poker', mkt: 'Markets', vocab: 'Vocabulary', words: 'Words to Know', think: 'Think outside the box', sage: 'Metaphor Match', math: 'Quick Math', street: 'Street Smarts' };
  function qname(k) { return QNAME[k] || 'Training'; }
  // Edge check: the first blocks go to the most-faded subjects (EG.rank), harder where it can be
  var QP_KEY = { words: 'words', quotes: 'sage', math: 'math' };
  function edgePick() {
    var ks = EG.rank().filter(function (k) { return (QP_KEY[k] || k) !== QP.last; }), k = ks[0]; if (!k) return null;
    var nm = EG.NAME[k], a;
    if (mods[k] && mods[k].quick) { var list = mods[k].quick(); a = list[Math.floor(Math.random() * list.length)]; a = { k: k, label: a.label, go: a.go, quota: a.quota || 1 }; }
    else if (k === 'words') a = (typeof WZ !== 'undefined' && WZ.dueCount() > 0) || typeof GL === 'undefined' ? { k: 'vocab', label: 'Word Duel review', go: function () { WZ.vocab(); } } : { k: 'words', label: 'Words to Know', go: function () { GL.drill(); } };
    else if (k === 'math') a = { k: 'math', label: 'Quick Math, every question on the clock', go: function () { MM.drill({ allTimed: true }); } };
    else if (k === 'quotes') a = { k: 'sage', label: 'Quotes: question me', go: WZ.sageQuiz };
    else if (k === 'street') a = { k: 'street', label: 'Street Smarts', go: ST.quiz };
    if (!a) return null;
    a.edge = true; a.why = nm + ' faded the most since you last trained it. Re-testing it first brings your edge back fastest.'; a.label = 'Edge check · ' + a.label;
    return a;
  }
  function planPick(i) { return { k: i.k === 'quotes' ? 'sage' : i.k, label: i.label, why: esc(i.why), item: i, go: function () { PC.go(i); } }; }
  function qpPick() {
    if (QP.today) { var pi = PC.next(); if (pi) return planPick(pi); }
    if (QP.only && mods[QP.only] && mods[QP.only].quick) return sectionPick(QP.only);
    if (QP.edge > 0 && typeof EG !== 'undefined') { var ea = edgePick(); if (ea) return ea; }
    var prog = { chess: ((S.chess.rating || 800) - 600) / 1400, xq: ((S.xq.level || 1) - 1) / 7, poker: ((S.poker.level || 1) - 1) / 11, mkt: ((S.mkt.level || 1) - 1) / 7 };
    var due = (typeof WZ !== 'undefined') ? WZ.dueCount() : 0;
    if (QP.n > 0 && QP.n % 4 === 3 && due >= 2 && QP.last !== 'vocab') return { k: 'vocab', label: 'Vocabulary review', why: due + ' words are due before they fade.', go: function () { WZ.vocab(); }, quota: 1 };
    // jargon: the words you tapped or missed get drilled for real, in the area you're training most
    if (QP.n > 0 && QP.n % 3 === 2 && QP.last !== 'words' && typeof GL !== 'undefined' && (GL.dueCount() > 0 || QP.n % 6 === 2)) { var ga = Math.floor(QP.n / 3) % 2 ? 'Everyday' : ({ poker: 'Poker', mkt: 'Trading', chess: 'Chess', xq: 'Xiangqi' }[QP.lastK] || 'Poker'); /* every other words slot: everyday vocabulary */ if (GL.left && GL.left(ga) === 0) { /* Oct 18: area fully mastered → the area with the most words still to learn */ ga = ['Poker', 'Trading', 'Chess', 'Xiangqi', 'Everyday'].sort(function (x, y) { return GL.left(y) - GL.left(x); })[0]; } return { k: 'words', label: 'Words to Know: ' + ga, why: GL.dueCount() ? GL.dueCount() + ' words you tapped or missed, drilled until they stick.' : (ga === 'Everyday' ? 'Sophisticated everyday words: 10 quick ones.' : 'Learn the language of the game: 10 quick words.'), go: function () { GL.drill(ga); }, quota: 1 }; }
    // street smarts (real situations, learn by doing): every 6th block
    if (QP.n > 0 && QP.n % 6 === 3 && QP.last !== 'street' && typeof ST !== 'undefined' && ST.ALL.length) return { k: 'street', label: 'Street Smarts', why: 'Real situations: negotiating, scams, people and thinking traps. You choose, then the why.', go: ST.quiz, quota: 1 };
    // quick mental math (stocks + everyday): every 5th block
    if (QP.n > 0 && QP.n % 5 === 1 && QP.last !== 'math' && typeof MM !== 'undefined') return { k: 'math', label: 'Quick Math', why: 'Ten fast ones: stock math and mental sharpeners, some against the clock.', go: MM.drill, quota: 1 };
    // quotes you earned: questioned on them every 7th block once there are enough to quiz
    if (QP.n > 0 && QP.n % 7 === 6 && QP.last !== 'sage' && typeof WZ !== 'undefined' && WZ.sageQuiz) return { k: 'sage', label: 'Quotes: question me', why: (WZ.sageDue() ? WZ.sageDue() + ' of your earned quotes are ready to be tested.' : 'Who said it, what it means, and when it applies.'), go: WZ.sageQuiz, quota: 1 };
    if (QP.n > 0 && QP.n % 5 === 4 && QP.last !== 'think' && typeof TH !== 'undefined') return { k: 'think', label: 'Creative questions', why: 'Six quick questions on finding the moves most players never consider.', go: TH.quiz, quota: 1 };
    var best = null;
    ['chess', 'xq', 'poker', 'mkt'].forEach(function (k) {
      if (!mods[k] || !mods[k].quick || k === QP.last) return;
      var sev = 0; try { sev = mods[k].report()[0].sev || 0; } catch (e) {}
      var score = (1 - Math.min(1, Math.max(0, prog[k]))) * 0.8 + Math.min(1, sev) * 0.8 - (QP.blocks[k] || 0) * 0.45 - hoursOf(k) / HOUR_GOAL * 0.3 + Math.random() * 0.35 + (k === 'chess' ? 0.3 : 0); // Oct 18: chess is his favorite, so it comes up a bit more
      if (!best || score > best.score) best = { k: k, score: score };
    });
    var pg = gamePick(best.k, .5); if (pg) return pg;
    /* Oct 17: learn in order — 8 of 10 picks are the next step on the path, the rest is variety */ if (typeof RM !== 'undefined' && Math.random() < 0.8) { try { var ns = RM.nextStep(best.k); if (ns && !recentHas('qpLabel', ns.label)) return { k: best.k, label: ns.label, why: 'Next step on your path to an edge.', go: ns.go, quota: 3 }; } catch (e) {} }
    var bl = mods[best.k].quick(), bf = bl.filter(function (a) { return !recentHas('qpLabel', a.label); }), a = weighted(bf.length ? bf : bl);
    a.k = best.k; return a;
  }
  // weighted random pick from a subject's quick() list (w = weight, default 1)
  function weighted(list) {
    var tot = list.reduce(function (s, a) { return s + (a.w || 1); }, 0), r = Math.random() * tot, a = list[0];
    for (var i = 0; i < list.length; i++) { r -= (list[i].w || 1); if (r <= 0) { a = list[i]; break; } }
    return a;
  }
  // a real game against the bot, for the sections that have one: { label, why, target, go }. Never two games of the same section in a row
  function botGame(k) { try { return mods[k] && mods[k].game ? mods[k].game() : null; } catch (e) { return null; } }
  function gamePick(k, share) { var g = (QP.cur || {}).game === k || Math.random() > share ? null : botGame(k); return g && { k: k, game: k, label: g.label, why: g.why, go: g.go, quota: g.target }; }
  // Play now inside one section (Oct 18): stays in that subject, mostly the next step on its path, the rest from its own mix
  function sectionPick(k) {
    var pg = gamePick(k, .6); if (pg) return pg;
    if (typeof RM !== 'undefined' && Math.random() < 0.6) { try { var ns = RM.nextStep(k); if (ns && !recentHas('qpLabel', ns.label)) return { k: k, label: ns.label, why: 'Next step on your ' + qname(k) + ' path.', go: ns.go, quota: 3 }; } catch (e) {} }
    var all = mods[k].quick(), list = all.filter(function (a) { return !recentHas('qpLabel', a.label); });
    var a = weighted(list.length ? list : all); a.k = k; return a;
  }
  function qpLaunch(a) {
    if (curTab === 'home' && stack.length === 1) homeShot = ghost();
    if (['poker', 'mkt', 'chess', 'xq'].indexOf(a.k) >= 0) QP.lastK = a.k; QP.last = a.k; QP.lastLabel = a.label; recentAdd('qpLabel', a.label, 4); QP.count = 0; QP.quota = a.quota || 1; QP.start = Date.now(); QP.n++;
    QP.blocks[a.k] = (QP.blocks[a.k] || 0) + 1; QP.cur = a;
    if (QP.today && a.item) PC.start(a.item);
    if (a.edge) QP.edge = Math.max(0, (QP.edge || 0) - 1);
    closeModal();
    if (!mods[a.k]) { tab('home'); } else { curTab = a.k; stack = []; mark(a.k); mods[a.k].home(); }
    a.go();
  }
  // today's plan (pace.js): runs the items in order, then stops
  function startToday() {
    if (!PC.next()) return quickPlay();
    QP.active = true; QP.today = true; QP.only = null; QP.limitNoted = false; QP.blocks = {}; QP.n = 0; QP.last = null; QP.lastLabel = ''; QP.edge = 0;
    qpLaunch(planPick(PC.next()));
  }
  function startBet() { var it = PC.next(); if (it) HS.offer(it, startToday); } // "Bet on it": The House sets a line first
  // ---------- switching: jump to any subject from anywhere. What you were doing keeps its place in the plan ----------
  var SWITCH = [['mkt', 'mkt', 'Markets'], ['chess', 'chess', 'Chess'], ['poker', 'poker', 'Poker'], ['xq', 'xq', 'Xiangqi'], ['words', 'words', 'Words'], ['math', 'math', 'Quick Math'], ['street', 'street', 'Street Smarts'], ['quotes', 'quotes', 'Quotes'], ['games', 'cards', 'Games']];
  function switchSheet() {
    var today = QP.today || (!QP.active && PC.next()), it = QP.today ? PC.cur() : PC.next(), here = QP.active ? (QP.today ? (it || {}).k : QP.last) : '';
    var sh = modal('<div class="grab"></div><h2>Switch to</h2>' + (today && it ? '<p class="mute">' + esc(it.label) + ' keeps its place.</p>' : '') + '<div class="swgrid">' + SWITCH.map(function (s) { return '<button data-sw="' + s[0] + '"' + (s[0] === here ? ' aria-current="true"' : '') + '>' + tile(s[1]) + '<span>' + s[2] + '</span></button>'; }).join('') + '</div>' +
      (today && it && !it.extra ? '<button class="btn ghost sm" id="swskip">Skip it for today</button>' : QP.active ? '<button class="btn ghost sm" id="swstop">Stop here</button>' : ''));
    $$('[data-sw]', sh).forEach(function (b) { b.onclick = function () { jump(b.dataset.sw, today); }; });
    $('#swstop', sh).onclick = function () { qpStop(); tab('home'); };
    $('#swskip', sh).onclick = function () {
      var run = QP.today, nx = PC.swap(), lost = HS.settle(); if (nx === it) toast('That’s the last one for today');
      if (lost) { endRun(); var ls = modal(lost + '<button class="btn primary big" id="lsd">Fair enough</button>', false); $('#lsd', ls).onclick = function () { closeModal(); tab('home'); }; }
      else if (run && nx) qpLaunch(planPick(nx)); else { closeModal(); redraw(); }
    };
  }
  function jump(k, today) {
    if (k === 'games') { endRun(); return tab('games'); }
    if (today) { QP.active = QP.today = true; QP.only = null; QP.blocks = QP.blocks || {}; QP.n = QP.n || 0; return qpLaunch(planPick(PC.jump(k))); }
    if (mods[k]) return quickPlay(false, k);
    endRun(); tab('home'); ({ words: LAUNCH.vocab, math: LAUNCH.math, street: ST.quiz, quotes: LAUNCH.ask })[k]();
  }
  // the logo as a progress picture: one facet lights up for each bit of today's plan. before: how much was lit already, so the new ones light in front of you
  var FACETS = Array.prototype.map.call(document.querySelectorAll('#splash path'), function (p) { return [p.getAttribute('fill'), p.getAttribute('d'), p.getAttribute('class') === 'eye']; });
  function knight(size, full, before) {
    var n = FACETS.length - 1, lit = Math.round(n * full), old = before === undefined ? lit : Math.round(n * before);
    return '<svg class="knight' + (full >= 1 ? ' full' : '') + '" viewBox="7 -4 84 102" width="' + Math.round(size * .82) + '" height="' + size + '" aria-hidden="true">' + FACETS.map(function (f, i) { return f[2] ? '<path class="eye" d="' + f[1] + '"/>' : '<path d="' + f[1] + '"' + (i < lit ? ' style="fill:' + f[0] + (i >= old ? ';--f:' + f[0] + ';animation:lit .5s ' + (250 + (i - old) * 60) + 'ms both' : '') + '"' : '') + '/>'; }).join('') + '</svg>';
  }
  function dayFull(but) { var a = PC.items(); return a.length ? a.reduce(function (s, i) { return s + (i === but ? 0 : PC.part(i)); }, 0) / a.length : 0; }
  function weekDots() { // the last 7 days: filled if you trained
    var log = S.dayLog || {}, h = ''; for (var i = 6; i >= 0; i--) { var d = addDays(new Date(), -i); h += '<span class="' + (log[dayKey(d)] ? 'on' : '') + (i ? '' : ' now') + '"><i></i>' + 'SMTWTFS'.charAt(d.getDay()) + '</span>'; } return '<div class="dots" aria-hidden="true">' + h + '</div>';
  }
  function endRun() { QP.active = false; QP.today = false; QP.only = null; FADE.run = 0; S.qpOn = 0; S.qpOnly = null; if (typeof PC !== 'undefined') PC.stop(); save(); closeModal(); }
  function quickPlay(edge, only) {
    QP.today = false; PC.stop();
    S.qpOn = 1; S.qpOnly = only || null; save();
    QP.active = true; QP.only = only || null; QP.limitNoted = false; QP.blocks = {}; QP.n = 0; QP.last = null; QP.lastLabel = ''; QP.edge = edge ? 4 : 0;
    qpLaunch(qpPick());
  }
  // section Play now: one button at the top of Chess / Xiangqi / Poker / Markets
  function playNow(k) { quickPlay(false, k); }
  function playNowEnd() { endRun(); }
  // the top of Chess, Xiangqi, Poker and Markets: name, one button, and at most three rows. Everything after it folds under "Everything in ..."
  // o: { sub: one short line, bar: percent to the next level, rep: the coach's first report, rows: extra cells }
  function sectionTop(k, o) {
    var on = QP.active && QP.only === k;
    return '<div class="sectop"><h1>' + qname(k) + '</h1><p class="mute">' + o.sub + '</p>' + (o.bar === undefined ? '' : '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, o.bar)) + '%"></i></div>') + '</div>' +
      '<button class="btn primary big" id="playnow">' + (on ? 'Keep playing' : 'Play now') + '</button>' +
      '<div class="group" id="secrows">' + (o.rows || '') + cell('id="repgo"', k, o.rep.action, '').replace('</span></span><svg class="chev"', '</span><span class="s wrapt">' + o.rep.text + '</span></span><svg class="chev"') + baselineBtn(k) + '</div>';
  }
  function wirePlayNow(v, k) { var b = $('#playnow', v); if (b) b.onclick = function () { if (QP.active && QP.only === k) qpNext(); else playNow(k); }; var bt = v.querySelector('#bltest'); if (bt) bt.onclick = function () { mods[k].baseline(); }; foldRest(v, k); var ba = v.querySelector('#blagain'); if (ba) ba.onclick = function () { baselineReport(k); }; }
  // everything below the section's first rows folds away. It stays open while you go in and out of its pages, and closes with the app
  var pickOpen = {};
  function foldRest(v, k) {
    var from = ($('#secrows', v) || {}).nextElementSibling; if (!from) return;
    var d = document.createElement('details'); d.className = 'more pickself'; if (pickOpen[k]) d.open = true;
    d.innerHTML = '<summary>Everything in ' + qname(k) + CHEV + '</summary>' + LN.link(k) + baselineLink(k);
    v.insertBefore(d, from); LN.wireLink(d, k);
    while (d.nextSibling) d.appendChild(d.nextSibling);
    d.addEventListener('toggle', function () { pickOpen[k] = d.open; });
  }
  function qpNext() { qpLaunch(qpPick()); }
  function edgeCheck() { closeModal(); QP.only = null; S.qpOnly = null; if (QP.active) { QP.edge = 4; qpNext(); } else quickPlay(true); }
  function qpStop() { endRun(); reheader(); }
  var QP_WAIT = 4000; // ms before the next block starts by itself
  function planDone(done) {
    var x = PC.summary(), bet = HS.settle(), sk = streak(), it = PC.cur(), before = it && !it.extra ? dayFull(it) : 0; endRun();
    var sheet = modal('<div class="fin">' + (bet ? '<p class="hsn ' + (/hsres dn/.test(bet) ? 'dn' : 'up') + '">' + esc(HS.said()) + '</p>' : '') + knight(150, 1, before) +
      '<h2 class="finv">' + (sk >= 2 ? sk + ' days in a row' : 'Done for today') + '</h2>' + weekDots() +
      '<p class="mute">' + x.answers + ' answers' + (x.right === null ? '' : ', ' + x.right + '% right') + '. ' + (x.tomorrow ? 'Tomorrow starts with ' + x.tomorrow + ' review' + (x.tomorrow === 1 ? '' : 's') + '.' : 'Tomorrow has the next step.') + '</p></div>' +
      '<button class="btn primary big" id="pdd">Done</button>' + (PC.over() ? '' : HS.canLast() ? '<button class="btn big" id="pdl">Last call: ' + HS.usd(HS.lastStake()) + ' on one question</button>' : '<button class="btn ghost" id="pdk">Keep going</button>'), false);
    $('#pdd', sheet).onclick = function () { closeModal(); tab('home'); };
    $('#pdl', sheet).onclick = function () { closeModal(); HS.lastCall(); };
    $('#pdk', sheet).onclick = function () { closeModal(); quickPlay(); };
    if (!/hsres dn/.test(bet)) celebrate('level'); // no money rain on top of a lost bet
  }
  function qpBlockDone(done, left) {
    if (QP.today && !PC.next()) return planDone(done);
    if (typeof EG !== 'undefined' && EG.fullDay(answersToday())) {
      var fs = modal('<div class="grab"></div><span class="eyebrow">Quick play</span><h2>That’s a full day</h2><p>' + answersToday() + ' answers today. Stopping here helps it stick, and makes tomorrow easy to start. Short, steady days keep your edge better than one huge one.</p><div class="btns"><button class="btn" id="fdk">Keep going</button><button class="btn primary" id="fds">Stop for today</button></div>', false);
      $('#fds', fs).onclick = function () { qpStop(); tab('home'); };
      $('#fdk', fs).onclick = function () { qpBlockDone(done, left); };
      return;
    }
    var a = qpPick();
    if (QP.today) { // one thing finished: say what you did, then wait. Nothing starts by itself
      var it = PC.cur(), bet = HS.settle(), r = PC.recap(it);
      var bs = modal('<div class="fin">' + knight(104, dayFull(), it && !it.extra ? dayFull(it) : undefined) + (bet || '<h2 class="finv">' + r[0] + '</h2><p class="mute">' + r[1] + '</p>') + '</div>' +
        '<div class="group"><div class="cell">' + tile(a.item.k) + '<span class="grow"><span class="s">Next</span><span class="t">' + esc(a.label) + '</span></span></div></div><button class="btn primary big" id="qgo">Continue</button>' +
        '<div class="links">' + (HS.canBet(a.item) ? '<button class="btn ghost sm" id="qbet">Bet on it</button>' : '') + '<button class="btn ghost sm" id="qsw">Switch</button><button class="btn ghost sm" id="qstay">Finish later</button></div>', false);
      $('#qgo', bs).onclick = function () { qpLaunch(a); }; $('#qbet', bs).onclick = function () { HS.offer(a.item, function () { qpLaunch(a); }); };
      $('#qsw', bs).onclick = switchSheet; $('#qstay', bs).onclick = function () { endRun(); tab('home'); };
      return;
    }
    var sheet = modal('<span class="eyebrow">' + qname(QP.only || QP.last) + ' block done</span><h2>Next: ' + esc(a.label) + '</h2>' + (a.why ? '<p class="mute small">' + a.why + '</p>' : '') +
      '<div class="bar" aria-hidden="true"><i id="qbar" style="width:0%;transition:width ' + QP_WAIT + 'ms linear"></i></div><p class="small mute" id="qcd">Starting by itself in a few seconds.</p>' +
      '<div class="btns"><button class="btn primary" id="qgo">Go now</button><button class="btn" id="qstay">' + (left ? 'Stay here' : 'Keep doing this') + '</button></div><button class="btn ghost" id="qstop">Stop</button>', false);
    var auto = setTimeout(function () { if (QP.active && document.body.contains(sheet)) qpLaunch(a); }, QP_WAIT);
    requestAnimationFrame(function () { requestAnimationFrame(function () { var b = $('#qbar', sheet); b.style.width = '100%'; }); });
    $('#qgo', sheet).onclick = function () { clearTimeout(auto); qpLaunch(a); };
    $('#qstay', sheet).onclick = function () { clearTimeout(auto); QP.count = 0; QP.start = Date.now(); closeModal(); done(); };
    $('#qstop', sheet).onclick = function () { clearTimeout(auto); qpStop(); done(); };
  }
  var toastT = null;
  function toast(msg) {
    var t = document.getElementById('qtoast'); if (!t) { t = document.createElement('div'); t.id = 'qtoast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(60px + env(safe-area-inset-top,0px));z-index:70;background:var(--panel);color:var(--fg);border:1px solid var(--accent);border-radius:99px;padding:7px 14px;font:600 13px var(--body);box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:calc(100% - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none'; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }

  // ---------- celebration: "edge rain" — gold knights, spades, 炮 and green candles ----------
  var rainT = null;
  // ---------- celebration: tumbling dollar bills, spinning poker chips, gold chess pieces, xiangqi discs ----------
  var sprites = null;
  function makeSprites() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    function cnv(w, h, draw) { var c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr; var x = c.getContext('2d'); x.scale(dpr, dpr); draw(x, w, h); return { c: c, w: w, h: h }; }
    // Markets: dollar bills
    function bill(face) {
      return cnv(64, 30, function (x, w, h) {
        var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#7fc39a'); g.addColorStop(.5, '#a8dcb7'); g.addColorStop(1, '#6fb48b');
        x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, 3) : x.rect(0, 0, w, h); x.fill();
        x.strokeStyle = '#2f6b47'; x.lineWidth = 1.4; x.strokeRect(2.5, 2.5, w - 5, h - 5);
        x.fillStyle = '#d9f0df'; x.beginPath(); x.ellipse(w / 2, h / 2, 9, 10, 0, 0, 6.29); x.fill();
        x.strokeStyle = '#2f6b47'; x.lineWidth = 1; x.stroke();
        x.fillStyle = '#245a3a'; x.font = '800 13px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', w / 2, h / 2 + 1);
        x.font = '800 7px system-ui,sans-serif'; x.fillText(face, 9, 8); x.fillText(face, w - 9, h - 7);
      });
    }
    // Poker: casino chips with edge stripes and a value
    function chip(col, edge, val, ink) {
      return cnv(32, 32, function (x) {
        x.fillStyle = col; x.beginPath(); x.arc(16, 16, 15, 0, 6.29); x.fill();
        x.fillStyle = edge; for (var k = 0; k < 6; k++) { x.save(); x.translate(16, 16); x.rotate(k * Math.PI / 3); x.fillRect(-2.6, -15, 5.2, 5); x.restore(); }
        x.strokeStyle = edge; x.lineWidth = 1.2; x.setLineDash([2.2, 2.2]); x.beginPath(); x.arc(16, 16, 9.5, 0, 6.29); x.stroke(); x.setLineDash([]);
        x.fillStyle = ink; x.font = '800 9px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(val, 16, 16.5);
      });
    }
    // Xiangqi: round wooden discs with the character
    function disc(ch, red) {
      return cnv(32, 32, function (x) {
        var g = x.createRadialGradient(12, 11, 2, 16, 16, 16); g.addColorStop(0, '#fbeccb'); g.addColorStop(1, '#d9b779');
        x.fillStyle = g; x.beginPath(); x.arc(16, 16, 15, 0, 6.29); x.fill();
        x.strokeStyle = '#7a5525'; x.lineWidth = 1.2; x.stroke();
        x.strokeStyle = red ? '#b3261e' : '#1d1d1d'; x.lineWidth = 1; x.beginPath(); x.arc(16, 16, 12, 0, 6.29); x.stroke();
        x.fillStyle = red ? '#b3261e' : '#1d1d1d'; x.font = '700 16px "Noto Serif SC","Songti SC","PingFang SC",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 16, 17);
      });
    }
    var sp = {
      bills: [bill('100'), bill('50'), bill('20')],
      chips: [chip('#c73a3a', '#f4efe6', '5', '#fff'), chip('#2f6fd0', '#f4efe6', '10', '#fff'), chip('#1f8a5b', '#f4efe6', '25', '#fff'), chip('#1b1b1f', '#f0b545', '100', '#f0b545'), chip('#7b4bc4', '#f4efe6', '500', '#fff')],
      discs: [disc('炮', true), disc('帥', true), disc('車', false), disc('馬', false), disc('將', false), disc('兵', true)],
      pieces: []
    };
    // Chess: the app's own piece drawings, in gold, loaded as images (they join the rain once ready)
    try {
      if (typeof CZ !== 'undefined' && CZ.pieceSVG) ['n', 'q', 'k', 'r', 'b'].forEach(function (t) {
        var svg = CZ.pieceSVG(t, 'w').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" ').replace(/style="width:84%;height:84%;display:block;overflow:visible"/, '')
          .replace(/fill="#f8f4ea"/g, 'fill="#f0b545"').replace(/stroke="#2a231d"/g, 'stroke="#6b470c"').replace(/fill="#2a231d"/g, 'fill="#6b470c"');
        var img = new Image(); img.onload = function () { sp.pieces.push(cnv(34, 34, function (x) { x.drawImage(img, 0, 0, 34, 34); })); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    } catch (e) {}
    return sp;
  }
  setTimeout(function () { try { if (!sprites) sprites = makeSprites(); } catch (e) {} }, 1500);
  function celebrate(kind) {
    if (S.fx === false) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try { if (!sprites) sprites = makeSprites(); } catch (e) { return; }
    var old = $('#fx'); if (old) old.remove();
    var cv = document.createElement('canvas'); cv.id = 'fx'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:60;pointer-events:none';
    document.body.appendChild(cv);
    var W = innerWidth, H = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    var big = kind === 'level', N = big ? 80 : 55, P = [];
    for (var i = 0; i < N; i++) {
      // one theme per discipline, mixed: bills (markets), chips (poker), gold chess pieces, xiangqi discs
      var r = Math.random(), type = r < .34 ? 'bill' : r < .62 ? 'chip' : r < .82 && sprites.pieces.length ? 'piece' : 'disc';
      var pool = type === 'bill' ? sprites.bills : type === 'chip' ? sprites.chips : type === 'piece' ? sprites.pieces : sprites.discs;
      P.push({ t: type, sp: pool[(Math.random() * pool.length) | 0], x: Math.random() * W, y: -40 - Math.random() * H * (big ? 1 : .8),
        v: type === 'bill' ? 1.4 + Math.random() * 1.6 : 2.4 + Math.random() * 2.4, // bills float, coins drop
        rot: Math.random() * 6.28, vr: (Math.random() - .5) * (type === 'bill' ? .05 : .12), ph: Math.random() * 6.28, vp: .06 + Math.random() * .08,
        sway: 18 + Math.random() * 26, sc: .8 + Math.random() * .5 });
    }
    var t0 = performance.now();
    function frame(t) {
      var el = (t - t0) / 1000; ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = el > 2.8 ? Math.max(0, 1 - (el - 2.8) / 0.6) : 1;
      for (var i = 0; i < P.length; i++) {
        var p = P[i], sp = p.sp; p.y += p.v; p.rot += p.vr; p.ph += p.vp;
        var x = p.x + Math.sin(p.ph * .7) * (p.t === 'bill' ? p.sway : 6);
        ctx.save(); ctx.translate(x, p.y); ctx.rotate(p.rot);
        // bills tumble end over end, coins spin edge-on: fake 3D with a squash
        if (p.t === 'bill') ctx.scale(p.sc, p.sc * (0.25 + 0.75 * Math.abs(Math.cos(p.ph))));
        else if (p.t === 'chip' || p.t === 'disc') ctx.scale(p.sc * (0.15 + 0.85 * Math.abs(Math.cos(p.ph * 1.3))), p.sc);
        else ctx.scale(p.sc, p.sc);
        ctx.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
        ctx.restore();
      }
      if (el < 3.4) rainT = requestAnimationFrame(frame); else cv.remove();
    }
    cancelAnimationFrame(rainT); rainT = requestAnimationFrame(frame);
  }
  // ---------- modal ----------
  function modal(html, onBackdrop) {
    var m = $('#modal'), open = !!m.innerHTML || closing, lock = onBackdrop === false; $$('.sheetout').forEach(function (x) { x.remove(); });
    m.innerHTML = '<div class="modal' + (open ? '' : ' in') + (lock ? ' lock' : '') + '" id="mbg"><div class="sheet" role="dialog" aria-modal="true">' + html + '</div></div>';
    $('#mbg').onclick = function (e) { if (e.target.id === 'mbg' && !lock) closeModal(); };
    if (!lock) dragSheet($('.sheet', m));
    return $('.sheet', m);
  }
  var closing = false; // true until the end of the tap that closed a sheet, so one sheet replacing another doesn't bounce
  function closeModal(from) {
    var m = $('#modal'), bg = m.firstChild; m.innerHTML = ''; if (!bg || still.matches || document.hidden) return;
    var g = bg.cloneNode(true); g.removeAttribute('id'); $$('[id]', g).forEach(function (x) { x.removeAttribute('id'); }); g.className = 'modal sheetout'; g.setAttribute('aria-hidden', 'true');
    if (from > 0) g.style.setProperty('--from', from + 'px'); document.body.appendChild(g); closing = true; setTimeout(function () { closing = false; }, 0); setTimeout(function () { g.remove(); }, 260);
  }
  function dragSheet(sh) {
    var y0 = null, dy = 0, at = 0;
    sh.addEventListener('touchstart', function (e) { y0 = sh.scrollTop <= 0 && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ? e.touches[0].clientY : null; dy = 0; at = Date.now(); }, { passive: true });
    sh.addEventListener('touchmove', function (e) { if (y0 === null) return; dy = e.touches[0].clientY - y0; if (dy <= 0) { sh.style.transform = ''; if (dy < -6) y0 = null; return; } if (dy < 9 && !sh.style.transform) return; /* a finger that slips a little is still a tap */ e.preventDefault(); sh.style.transition = 'none'; sh.style.transform = 'translateY(' + dy + 'px)'; }, { passive: false });
    function end() { if (y0 === null) return; y0 = null; if (dy > 110 || (dy > 30 && dy / (Date.now() - at) > .6)) return closeModal(dy); sh.style.transition = 'transform .25s ' + EASE; sh.style.transform = ''; }
    sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end);
  }

  // ---------- coach card ----------
  var GRADES = {
    best: ['good', 'Best move'], great: ['good', 'Great'], good: ['ok', 'Good'],
    inacc: ['warn', 'Inaccuracy'], mistake: ['warn', 'Mistake'], blunder: ['bad', 'Blunder'],
    right: ['good', 'Correct'], half: ['ok', 'Half credit'], wrong: ['bad', 'Not quite'], info: ['ok', 'Coach']
  };
  // "I don't know": an honest skip. It counts as a miss (so the question comes back later), shows the answer, and teaches it.
  var idkAt = 0;
  function idkBtn(attr) { return '<button class="btn opt idk" data-' + attr + '="-9">I don’t know</button>'; }
  document.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('.idk')) idkAt = Date.now(); }, true);
  // Oct 17: the Home counter counts every graded answer in every game (it used to count only Markets quiz questions)
  var tallyAt = 0;
  function tally() {
    if (!S || Date.now() - tallyAt < 400) return false; tallyAt = Date.now();
    var dk = dayKey(new Date()); if (!S.daily || S.daily.d !== dk) S.daily = { d: dk, n: 0 };
    S.daily.n++; logDay(); if (typeof WZ !== 'undefined' && WZ.sageTick) WZ.sageTick(); save(); return true;
  }
  // Quick play runs until you stop it, so the app watches for fading focus: 3 real misses in a row
  // ("I don't know" doesn't count; new material is allowed to be hard). After one offer, quiet for 10 answers.
  var FADE = { run: 0, quiet: 0 }, FADE_RUN = 3, FADE_QUIET = 10;
  function fadeNote(grade) {
    if (!QP.active) { FADE.run = 0; return ''; }
    if (FADE.quiet > 0) FADE.quiet--;
    var idk = Date.now() - idkAt < 800;  // this answer was an "I don't know" tap
    if ({ wrong: 1, mistake: 1, blunder: 1 }[grade] && !idk) FADE.run++;
    else if ({ right: 1, best: 1, great: 1, good: 1 }[grade]) FADE.run = 0;
    if (FADE.run < FADE_RUN || FADE.quiet > 0) return '';
    FADE.run = 0; FADE.quiet = FADE_QUIET;
    return '<div class="qpfade"><p class="small"><b>' + FADE_RUN + ' misses in a row.</b> That is often tired focus, not the material. A short break now helps it stick.</p><div class="btns"><button class="btn sm primary" type="button" data-qpt="stop">Take a break</button><button class="btn sm" type="button" data-qpt="go">Keep going</button></div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-qpt]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var box = b.closest('.qpfade');
    if (b.dataset.qpt === 'stop') { qpStop(); tab('home'); } else if (box) box.remove();
  }, true);
  // which subject a graded answer belongs to: the tab for the four games, the screen for the daily games
  var SUBJ_BY_TITLE = { 'Vocabulary': 'words', 'Words to know': 'words', 'Words to Know': 'words', 'Question me': 'quotes', 'Quick Math': 'math', 'Street Smarts': 'street' };
  function setSubj(k) { var top = stack[stack.length - 1]; if (top) top.subj = k; } // mixed rounds (mastery, monthly test) say which subject each question is
  var subjOver = '';
  function coachFor(k, grade, text, extra) { subjOver = k; try { return coachHTML(grade, text, extra); } finally { subjOver = ''; } } // pop-ups grade into their own subject
  function subjNow() { if (subjOver) return subjOver; var top = stack[stack.length - 1]; if (top && top.subj) return top.subj; if (['chess', 'xq', 'poker', 'mkt'].indexOf(curTab) >= 0) return curTab; return top ? SUBJ_BY_TITLE[top.title] || '' : ''; }
  // Oct 18 "better shuffle, tons of repeats": one anti-repeat memory for every question source, saved with progress.
  // S.recent[key] = the last ids asked from that source; freshPick() skips them until the pool runs low.
  function recentHas(key, id) { var r = S.recent && S.recent[key]; return !!r && r.indexOf(id) >= 0; }
  function recentAdd(key, id, max) {
    S.recent = S.recent || {}; var r = S.recent[key] = (S.recent[key] || []).filter(function (x) { return x !== id; });
    r.push(id); if (r.length > (max || 40)) r.splice(0, r.length - (max || 40));
  }
  function freshPick(key, list, idOf, max) { // random item not asked lately; remembers up to ~70% of the pool (capped at max)
    if (!list.length) return null;
    var cap = Math.max(1, Math.min(max || 60, Math.floor(list.length * 0.7))), pool = list.filter(function (x) { return !recentHas(key, String(idOf(x))); });
    if (!pool.length) pool = list;
    var x = pool[Math.floor(Math.random() * pool.length)]; recentAdd(key, String(idOf(x)), cap); return x;
  }
  function answersToday() { return S && S.daily && S.daily.d === dayKey(new Date()) ? S.daily.n : 0; }
  // Oct 18 (Alain: moving a piece shouldn't count toward the daily goal "unless it's just the correct move"):
  // board moves go through coachMove — only a correct move you found yourself (best/great in games, right in drills and puzzles,
  // no indicator, hint or learn-mode highlight) counts as an answer; other moves still get graded but don't count.
  var moveMode = '';
  function coachMove(grade, text, extra, helped) { moveMode = helped ? 'helped' : ({ best: 1, great: 1, right: 1 }[grade] ? 'count' : 'skip'); try { return coachHTML(grade, text, extra); } finally { moveMode = ''; } }
  // during a game: a full note only for a move worth fixing. A good move gets its grade, and the reason folds away
  function coachPlay(grade, text, helped, count) { var ok = { best: 1, great: 1, good: 1 }[grade], show = count ? coachHTML : coachMove; return ok ? show(grade, '', '<details class="why"><summary>Why</summary><span>' + text + '</span></details>', helped) : show(grade, text, null, helped); }
  function gameOver(k, t, f) { if (typeof PC !== 'undefined') PC.played(k, { t: t, f: f }); } // a board game ended: the plan's Play item is done
  // what to look at this turn: folded, and it stays the way you leave it
  function tips(html) { return '<details class="more pickself tips"' + (S.tips ? ' open' : '') + '><summary>What to look at' + CHEV + '</summary>' + html + '</details>'; }
  document.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('tips')) S.tips = e.target.open ? 1 : 0; }, true);
  function coachNote(grade, text, extra) { return coachMove(grade, text, extra, true); } // summaries (round done, line learned, biggest swing): shown, never counted
  function coachHTML(grade, text, extra) {
    var counted = grade && grade !== 'info' && (moveMode === 'skip' || moveMode === 'helped' ? 'nocount' : tally());
    if (counted && moveMode !== 'helped' && typeof EG !== 'undefined') { var sj = subjNow(), cr = { right: 1, best: 1, great: 1, good: 1, inacc: 0.5, half: 0.5 }[grade] || 0; EG.note(sj, cr); if (typeof PC !== 'undefined') PC.note(sj, cr); }
    var fade = counted === true ? fadeNote(grade) : '';
    var g = GRADES[grade] || GRADES.info;
    if (grade === 'wrong' && Date.now() - idkAt < 1500) g = ['ok', 'Here’s how it works'];
    return '<div class="coach ' + g[0] + '" data-g="' + grade + '"><div class="h"><span class="pill ' + g[0] + '">' + g[1] + '</span>' + (extra || '') + '</div>' + (text ? '<p>' + text + '</p>' : '') + (grade !== 'info' && text ? '<button class="btn sm ghost simp" type="button">Explain it simpler</button><div class="simpout small" hidden></div>' : '') + fade + '</div>';
  }

  // ---------- "explain like I'm 5": rewrite any coach note in kid-simple words ----------
  var sampleFn = null, simpCache = {};
  try { simpCache = JSON.parse(localStorage.getItem('edgelab.simp') || '{}'); } catch (e) {}
  function simpKey(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return 'k' + h; }
  function simplify(card) {
    var out = card.querySelector('.simpout'), btn = card.querySelector('.simp'), p = card.querySelector('p');
    if (!out || !p || !sampleFn) return;
    var txt = p.innerText.trim(), key = simpKey(txt);
    out.hidden = false; btn.hidden = true;
    if (simpCache[key]) { out.innerHTML = '<b>In simple words:</b> ' + esc(simpCache[key]); return; }
    out.textContent = 'Thinking…';
    var prompt = 'Explain this to a 5-year-old. It comes from a learning app about chess, Chinese chess (xiangqi), poker and the stock market.\n' +
      'Rules: 2 to 4 short sentences. Everyday words only. Use one comparison from everyday life (toys, snacks, a playground, sports, a lemonade stand). Keep the key point and any number that matters. If you must use a game word, explain it in a few words. No intro, no emojis, plain text only.\n\nExplanation:\n' + txt;
    sampleFn(prompt, { modelTier: 'quick', onText: function (o) { out.innerHTML = '<b>In simple words:</b> ' + esc(o.text); } }).then(function (r) {
      out.innerHTML = '<b>In simple words:</b> ' + esc(r.text);
      simpCache[key] = r.text; var ks = Object.keys(simpCache); if (ks.length > 300) delete simpCache[ks[0]];
      try { localStorage.setItem('edgelab.simp', JSON.stringify(simpCache)); } catch (e) {}
    }, function (e) {
      if (e && e.code === 'not_granted') { document.body.classList.remove('can-simp'); out.textContent = 'Simple explanations need permission to ask Claude. You can allow it from the page’s permissions menu.'; }
      else { out.textContent = 'Couldn’t simplify right now. Try again in a moment.'; btn.hidden = false; }
    });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.simp'); if (b) simplify(b.closest('.coach')); });
  // auto mode: simplify new coach notes as they appear
  var simpObs = new MutationObserver(function (muts) {
    var mode = S && S.simple; if (!sampleFn || !mode || mode === 'off') return;
    muts.forEach(function (m) { m.addedNodes.forEach(function (n) {
      if (!n.querySelectorAll) return;
      var cards = (n.classList && n.classList.contains('coach') ? [n] : []).concat(Array.prototype.slice.call(n.querySelectorAll('.coach')));
      cards.forEach(function (c) { var g = c.getAttribute('data-g'); if (!c.querySelector('.simp')) return; if (mode === 'always' || ['wrong', 'mistake', 'blunder', 'inacc'].indexOf(g) >= 0) simplify(c); });
    }); });
  });

  // ---------- adaptive helpers ----------
  // ---------- real ratings (Oct 18, Alain: "I want real ratings") ----------
  // Glicko-1, like Lichess's older system: a rating r and a deviation rd (how sure we are). Every rated game and puzzle moves it,
  // weighted by the opponent's strength; rd shrinks as you play and grows slowly when you don't. Shown as r with a likely range r ± 2·rd.
  // Puzzles count at reduced weight; games with any help (hint, take-back, best-move indicator, guided) don't count.
  var GQ = Math.LN10 / 400;
  function gRD(rd) { return 1 / Math.sqrt(1 + 3 * GQ * GQ * rd * rd / (Math.PI * Math.PI)); }
  function rating(game, seed) {
    S.rating = S.rating || {}; var x = S.rating[game];
    if (!x) { var s0 = seed ? seed() : { r: 800, rd: 350 }; x = S.rating[game] = { r: s0.r, rd: s0.rd || 350, games: 0, puzzles: 0, t: Date.now(), hist: [], from: s0.from || '' }; save(); }
    var days = Math.max(0, (Date.now() - x.t) / 864e5); x.rdNow = Math.min(350, Math.sqrt(x.rd * x.rd + 100 * days)); // +10 rd per sqrt(day) idle
    return x;
  }
  function rate(game, oppR, score, opt) {
    opt = opt || {}; var x = rating(game, opt.seed), w = opt.weight || 1, rd = x.rdNow, g = gRD(opt.oppRD || 60);
    var E = 1 / (1 + Math.pow(10, -g * (x.r - oppR) / 400)), info = w * GQ * GQ * g * g * E * (1 - E), denom = 1 / (rd * rd) + info;
    var before = x.r; x.r = Math.max(100, Math.min(3000, x.r + (GQ / denom) * g * (score - E) * w)); x.rd = Math.max(45, Math.sqrt(1 / denom)); x.t = Date.now();
    if (w >= 1) x.games++; else x.puzzles++;
    var delta = Math.round(x.r) - Math.round(before);
    x.hist = (x.hist || []).concat([{ d: dayKey(new Date()), r: Math.round(x.r), dl: delta, why: opt.why || '' }]).slice(-60); save();
    return { before: Math.round(before), after: Math.round(x.r), delta: delta };
  }
  function ratingInfo(game, seed) { var x = rating(game, seed), rd = x.rdNow; return { r: Math.round(x.r), lo: Math.max(100, Math.round(x.r - 2 * rd)), hi: Math.round(x.r + 2 * rd), rd: rd, games: x.games, puzzles: x.puzzles, prov: x.games < 10 || rd > 110, conf: rd > 150 ? 'rough' : rd > 90 ? 'fair' : 'good', from: x.from }; }
  function setRating(game, r, rd, from) { var x = rating(game); x.r = r; x.rd = rd; x.t = Date.now(); x.from = from || ''; x.hist = (x.hist || []).concat([{ d: dayKey(new Date()), r: r, dl: 0, why: from || 'set' }]).slice(-60); save(); }
  function elo(r, opp, score, k) { var e = 1 / (1 + Math.pow(10, (opp - r) / 400)); return Math.round(r + (k || 32) * (score - e)); }

  // ---------- home ----------
  function levelStats() {
    var c = S.chess, x = S.xq, p = S.poker, m = S.mkt;
    return [
      ['Chess rating', typeof CZ !== 'undefined' ? CZ.estElo().elo : '—'], ['Chess puzzles', c.rating || 800],
      ['Xiangqi bot', 'Lv ' + (x.level || 1)], ['Poker', 'Lv ' + (p.level || 1)], ['Markets', 'Lv ' + (m.level || 1)]
    ].map(function (a) { return '<div class="stat"><span class="v">' + a[1] + '</span><span class="k">' + a[0] + '</span></div>'; }).join('');
  }
  // Settings live behind one button on Home, so nothing big gets tapped by accident.
  // Reset sits folded at the bottom and still asks to confirm (a safety copy is kept under Backups).
  function screen0() { return window.screen.width + '×' + window.screen.height + ', view ' + innerWidth + '×' + innerHeight + (navigator.standalone ? ', app' : ''); }
  function settingsScreen() {
    screen('Settings', function (v) {
      v.innerHTML = '<h1>Settings</h1><div class="group">' + cell('id="ss0"', 'pace', 'Daily goal', '', PC.minutes() + ' min') + cell('id="ss5"', 'path', 'Daily limit', 'A warning, never a lock', PC.st().limit ? PC.st().limit + ' min' : 'Off') + cell('id="ss1"', 'edge', 'Sessions, breaks and look') + cell('id="ss3"', 'think', 'Celebrations', '', S.fx === false ? 'Off' : 'On') + cell('id="ss4"', 'house', 'The House', 'Play-money bets on your plan', HS.on() ? 'On' : 'Off') + '</div>' +
        '<div class="group">' + cell('id="ss2"', 'cloud', 'Backups', 'Daily copies, GitHub, backup code') + '</div>' +
        '<div><div class="group"><button class="cell" id="reset" style="color:var(--bad);justify-content:center">Reset all progress…</button></div><p class="foot">Starts every subject over. A safety copy is saved first, so you can restore it from Backups.</p></div>' +
        '<p class="foot" style="text-align:center"><span id="cs">' + (cloudStatus === 'ok' ? 'Progress synced to your account.' : saveFail ? 'This phone’s storage is full, so saving failed. Open Backups.' : 'Progress saves on this phone.') + '</span> Market questions are for learning, not investment advice.<br>Edge Lab ' + esc(((document.querySelector('script[src*="core.js"]') || {}).src || '').split('v=')[1] || '') + '<br><span style="font-size:11px">Screen ' + screen0() + '</span></p>';
      $('#ss0', v).onclick = PC.goalScreen; $('#ss5', v).onclick = PC.limitScreen;
      $('#ss1', v).onclick = sessionSheet;
      $('#ss2', v).onclick = backupScreen; $('#ss4', v).onclick = HS.screen;
      $('#ss3', v).onclick = function () { S.fx = S.fx === false; save(); if (S.fx) celebrate('level'); draw(); };
      $('#reset', v).onclick = function () {
        modal('<h2>Reset all progress?</h2><p class="mute">Levels, ratings and stats go back to the start. A safety copy is kept under Backups, so you can undo this.</p><div class="btns"><button class="btn" id="no">Keep my progress</button><button class="btn" id="yes" style="color:var(--bad);border-color:var(--bad)">Reset</button></div>');
        $('#no').onclick = closeModal;
        $('#yes').onclick = function () { snapshot(true, 'before reset'); S = defaults(); App.S = S; save(); if (cloudDoc) cloudPush(); closeModal(); tab('home'); };
      };
    });
  }
  var TILE = { mkt: 'mkt', chess: 'chess', poker: 'poker', xq: 'xq', words: 'words', spell: 'spell', math: 'math', quotes: 'quote', street: 'street', think: 'think', books: 'books', pace: 'pace', house: 'house', cards: 'cards', catan: 'catan', spade: 'spade', heart: 'heart', crown: 'crown', dice: 'dice', bgam: 'bgam', gin: 'gin', bridge: 'bridge', stones: 'stones', bomb: 'bomb', sudoku: 'sudoku', solit: 'solit', cloud: 'cloud', path: 'path', edge: 'edge' };
  function tile(k) { return '<span class="tile t-' + k + '" aria-hidden="true"><svg viewBox="0 0 24 24" width="19" height="19"><use href="#i-' + (TILE[k] || 'mkt') + '"/></svg></span>'; }
  function cell(id, k, t, s, end) { return '<button class="cell" ' + id + '>' + tile(k) + '<span class="grow"><span class="t">' + t + '</span>' + (s ? '<span class="s">' + s + '</span>' : '') + '</span>' + (end ? '<span class="end">' + end + '</span>' : '') + CHEV + '</button>'; }
  var CHEV = '<svg class="chev" viewBox="0 0 8 13" width="8" height="13" aria-hidden="true"><path d="M1.5 1.5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var homeDay = '';
  function first(t) { return (/^.*?[.!?](?=\s|$)/.exec(t) || [t])[0]; } // just the first sentence
  function home() {
    root('Today', function (v) {
      var its = PC.items(), nx = PC.next(), done = its.filter(PC.isDone).length, left = its.filter(function (i) { return !PC.isDone(i); }).reduce(function (a, i) { return a + Math.max(1, Math.round(i.mins * (1 - PC.part(i)))); }, 0), sk = streak(), x = PC.summary();
      homeDay = dayKey(new Date()); if (HS.settle()) setTimeout(function () { toast(HS.said()); }, 0);
      v.innerHTML = '<div class="large"><div class="grow"><p class="foot" style="padding:0">' + new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) + '</p><h1>Today</h1></div>' + (sk >= 2 ? '<span class="streak">' + sk + ' days in a row</span>' : '') + '</div>' + quoteHTML() +
        '<section class="hero"><button class="planrow" id="plan" aria-label="See today’s plan">' + knight(nx ? 72 : 110, dayFull()) + '<span class="grow"><b>' + (nx ? done + ' of ' + its.length + ' done' : 'Done for today') + '</b><span>' + (nx ? 'About ' + left + ' min left' : 'See what you did') + '</span></span>' + CHEV + '</button>' +
        (nx ? '<div class="row" style="flex-wrap:nowrap;gap:14px">' + tile(nx.k) + '<div class="grow"><h2>' + esc(nx.label) + '</h2><p class="mute">' + esc(first(nx.why)) + '</p></div></div>' +
            '<button class="btn primary big" id="go">' + (nx.n || nx.s >= 20 || done ? 'Continue' : 'Start') + '</button><div class="links">' + (HS.canBet(nx) ? '<button class="btn ghost sm" id="bet">Bet on it</button>' : '') + '<button class="btn ghost sm" id="swap">Switch</button></div>'
          : '<div><p class="mute">' + x.answers + ' answers' + (x.right === null ? '' : ', ' + x.right + '% right') + '. ' + (x.tomorrow ? 'Tomorrow starts with ' + x.tomorrow + ' review' + (x.tomorrow === 1 ? '' : 's') + '.' : 'Tomorrow has the next step.') + '</p></div><button class="btn big" id="more">Keep going</button><div class="links"><button class="btn ghost sm" id="swap">Pick something</button></div>') + '</section>' +
        (PC.over() ? '<p class="foot">' + Math.floor(PC.used()) + ' minutes today. Your limit is ' + PC.st().limit + '. The rest keeps until tomorrow.</p>' : '') +
        (saveFail ? '<p class="foot">This phone’s storage is full, so saving failed. Open Settings, Backups.</p>' : '') +
        (progressScore(S) === 0 ? '<div class="group">' + cell('id="rsc"', 'cloud', 'Moving from another device?', 'Paste your backup code') + '</div>' : '');
      $('#go', v).onclick = startToday; $('#bet', v).onclick = startBet; $('#more', v).onclick = function () { quickPlay(); }; $('#swap', v).onclick = switchSheet; $('#plan', v).onclick = planSheet;
      $('#rsc', v).onclick = backupScreen;
      $('#qod', v).onclick = function () { var m = $('#qodm', v); m.hidden = !m.hidden; };
      if (typeof EG !== 'undefined' && !$('#modal').innerHTML) EG.welcome(edgeCheck);
    });
  }
  function planSheet() { // the whole plan. Tap anything to do it now
    var its = PC.items(), sh = modal('<div class="grab"></div><h2>Today’s plan</h2><div class="group">' + its.map(function (i, j) {
      var d = PC.isDone(i); return '<button class="cell' + (d ? ' done' : '') + '" data-it="' + j + '"' + (d ? ' disabled' : '') + '><span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="grow"><span class="t">' + esc(i.label) + '</span></span><span class="end">' + (d ? 'Done' : i.mins + ' min') + '</span></button>';
    }).join('') + '</div>');
    $$('[data-it]', sh).forEach(function (b) { b.onclick = function () { QP.active = QP.today = true; QP.only = null; QP.blocks = {}; QP.n = 0; qpLaunch(planPick(its[+b.dataset.it])); }; });
  }
  function redraw() { var y = $('#main').scrollTop; tab(curTab); $('#main').scrollTop = y; }
  // ---------- the S&P 500 benchmark chart (Progress screen) ----------
  function sparkPath() {
    try {
      var px = (MKT_DATA.monthly.px.SPY || []).filter(function (x) { return x != null; }).slice(-48);
      if (px.length < 8) return '';
      var lo = Math.min.apply(null, px), hi = Math.max.apply(null, px), n = px.length;
      var pts = px.map(function (v, i) { return [(i / (n - 1) * 100).toFixed(2), (36 - (v - lo) / (hi - lo || 1) * 30).toFixed(2)]; });
      var line = 'M' + pts.map(function (p) { return p.join(','); }).join(' L');
      var chg = (px[n - 1] / px[0] - 1) * 100;
      return '<div class="hband" id="spx" role="button" style="cursor:pointer"><div class="hcap mono"><span>S&amp;P 500 · last 4 years (tap to read)</span><span class="' + (chg >= 0 ? 'up' : 'dn') + '">' + (chg >= 0 ? '+' : '') + chg.toFixed(0) + '%</span></div><svg class="hspark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs><path d="' + line + ' L100,40 L0,40 Z" fill="url(#hg)"/><path d="' + line + '" fill="none" stroke="var(--accent)" stroke-width="1.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg></div>';
    } catch (e) { return ''; }
  }
  // what the hero chart means, in plain words (tap the chart)
  function spxSheet() {
    var px = (MKT_DATA.monthly.px.SPY || []).filter(function (x) { return x != null; }).slice(-48), chg = Math.round((px[px.length - 1] / px[0] - 1) * 100), d = MKT_DATA.monthly.dates || [];
    var sheet = modal('<div class="grab"></div><h2>S&amp;P 500, last 4 years</h2><p>The line is the price of the S&amp;P 500 (through SPY, the fund that tracks it), one point per month for the last 48 months. The ' + (chg >= 0 ? '+' : '') + chg + '% is how much it changed over those 4 years: $100 in it then would be about $' + (100 + chg) + ' now, before dividends.</p><p class="small mute">It’s there as your benchmark: the S&amp;P 500 is the market average that ToneBot and every trading idea you learn has to beat. The data refreshes every Sunday' + (d.length ? ' (latest month: ' + esc(String(d[d.length - 1])) + ')' : '') + '.</p><button class="btn primary" id="spok" style="width:100%">Got it</button>', true);
    $('#spok', sheet).onclick = closeModal;
  }
  // quote of the day: a real, sourced line from sages.js, the same one all day
  function quoteHTML() {
    if (typeof SAGES === 'undefined') return '';
    var d = new Date(), q = SAGES[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 7 % SAGES.length];
    return '<button class="qod" id="qod" aria-label="Quote of the day, tap for its meaning"><span class="qq">“' + esc(q[0]) + '”</span><span class="qh">' + esc(q[1]) + ', <cite>' + esc(q[3]) + '</cite></span><span class="qm" id="qodm" hidden>' + esc(q[5]) + '</span></button>';
  }
  // ---------- where you need work: your 3 weakest spots across everything, from what you've missed ----------
  // Each area's coach report already ranks its own weak spots (sev 0..1); this ranks them against each other, one per area.
  var FOCUS_NAME = { chess: 'Chess', xq: 'Xiangqi', poker: 'Poker', mkt: 'Markets', words: 'Words', duel: 'Word Duel', tb: 'ToneBot' }, focusCache = [];
  function focusList(max) {
    var all = [];
    function add(k, fn) { var items = []; try { items = fn() || []; } catch (e) {} items.forEach(function (r) { if (r && r.go && r.sev >= 0.2) all.push({ k: k, r: r }); }); }
    ['chess', 'xq', 'poker', 'mkt'].forEach(function (k) { if (mods[k] && mods[k].report) add(k, mods[k].report); });
    // Xiangqi's characters note counts what you haven't learned yet, not what you missed: only once you've tried them
    all = all.filter(function (x) { return !(x.k === 'xq' && x.r.action === 'Characters' && !Object.keys((S.xq || {}).han || {}).length); });
    if (typeof GL !== 'undefined' && GL.report) add('words', GL.report);
    if (typeof WZ !== 'undefined' && WZ.report) add('duel', WZ.report);
    if (typeof TB !== 'undefined' && TB.report) add('tb', TB.report);
    all.sort(function (a, b) { return b.r.sev - a.r.sev; });
    var seen = {}, out = [];
    all.forEach(function (x) { if (!seen[x.k] && out.length < (max || 3)) { seen[x.k] = 1; out.push(x); } });
    return out;
  }
  function focusHTML() {
    focusCache = focusList();
    return '<div><h3 class="gh">Where you need work</h3><div class="group">' + (focusCache.length
      ? focusCache.map(function (x, i) { return '<button class="cell" data-wk="' + i + '">' + tile(x.k === 'duel' ? 'words' : x.k === 'tb' ? 'mkt' : x.k) + '<span class="grow"><span class="t">' + FOCUS_NAME[x.k] + ': ' + esc(x.r.action) + '</span><span class="s wrapt">' + x.r.text + '</span></span>' + CHEV + '</button>'; }).join('')
      : '<p class="cell mute">Nothing stands out yet. After a few dozen answers, your 3 weakest spots show up here.</p>') + '</div></div>';
  }
  // levels, hours and the benchmark: on the Progress screen, below your pace
  function levelsHTML() { return '<div class="group" style="padding:14px 16px"><div class="stats">' + levelStats() + '</div></div>'; }
  function statsHTML() {
    return '<div><h3 class="gh">Hours trained</h3><div class="group">' + [['mkt', 'Markets'], ['chess', 'Chess'], ['poker', 'Poker'], ['xq', 'Xiangqi']].map(function (t) { var h = hoursOf(t[0]); return '<div class="cell"><span style="width:72px">' + t[1] + '</span><div class="bar grow"><i style="width:' + Math.min(100, h / HOUR_GOAL * 100) + '%"></i></div><span class="end" style="width:52px;text-align:right">' + (h < 1 ? Math.round(h * 60) + ' min' : h.toFixed(1) + ' h') + '</span></div>'; }).join('') + '</div><p class="foot">Each bar fills at ' + HOUR_GOAL + ' hours, roughly what each subject’s lessons take.</p></div>' +
      '<div class="group">' + sparkPath() + '</div>';
  }
  function wireStats(v) { $('#spx', v).onclick = spxSheet; $$('[data-wk]', v).forEach(function (b) { b.onclick = function () { focusCache[+b.dataset.wk].r.go(); }; }); }
  // every game in one place. A game file adds itself with App.game({ k: icon, group, name, go, state() }), so a new one needs no change here
  var GAMES = []; function game(g) { GAMES.push(g); }
  function gamesScreen() {
    screen('Games', function (v) {
      var list = [{ k: 'xq', group: 'Board', name: 'Xiangqi', go: function () { tab('xq'); } }, { k: 'poker', group: 'Cards', name: 'Poker', go: function () { tab('poker'); } }, { k: 'house', group: 'More', name: 'The House', go: HS.screen }].concat(GAMES, [['math', 'Quick Math', 'math'], ['street', 'Street Smarts', 'street'], ['think', 'Outside the Box', 'think'], ['edge', 'Endless mix', 'mix']].map(function (q) { return { k: q[0], group: 'Quick', name: q[1], go: LAUNCH[q[2]], state: q[2] === 'street' && due(ST.due) ? function () { return 'again'; } : null }; })), used = {};
      function icon(g) { var i = list.indexOf(g), m = g.state ? g.state() : ''; used[m] = 1; return '<button class="gicon" data-g="' + i + '">' + tile(g.k) + '<span class="gn">' + g.name + '</span>' + (m ? '<span class="gm">' + (m === 'open' ? 'open' : 'replay') + '</span>' : '') + '</button>'; }
      var body = [['Board', 'Board games'], ['Cards', 'Card games'], ['More', 'Dice and puzzles'], ['Quick', 'Two minutes']].map(function (gr) { return '<div><h3 class="gh">' + gr[1] + '</h3><div class="gicons">' + list.filter(function (g) { return g.group === gr[0]; }).sort(function (a, b) { return place(a) - place(b); }).map(icon).join('') + '</div></div>'; }).join('');
      v.innerHTML = '<h1>Games</h1><section class="hero"><div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:14px">' + tile('chess') + '<div class="grow"><h2>Chess</h2><p class="mute">Lessons, puzzles, openings and bots, at your level.</p></div></div><button class="btn primary big" id="gchess">Open chess</button></section>' + body +
        '<p class="foot">' + (used.open ? '“Open” is a game you haven’t finished. ' : '') + (used.again ? '“Replay” has moves waiting that you got wrong before. ' : '') + 'Every game works offline and sets its own level.</p>';
      $('#gchess', v).onclick = function () { tab('chess'); };
      $$('[data-g]', v).forEach(function (b) { b.onclick = list[+b.dataset.g].go; });
    });
  }
  var ORDER = ['Catan', 'Go', 'Backgammon', 'Xiangqi', 'Blackjack', 'Poker', 'Spades', 'Hearts', 'Bridge', 'Gin rummy', 'Daihinmin', 'Tien Len', 'Liar’s dice', 'Sudoku', 'Solitaire', 'The House']; // a game that isn't in here goes last in its group
  function place(g) { var i = ORDER.indexOf(g.name); return i < 0 ? 99 : i; }
  function due(f) { try { return f() || 0; } catch (e) { return 0; } } // how many are waiting for review, or 0 if that part has nothing yet
  var LAUNCH = { vocab: function () { WZ.vocab(); }, words: function () { GL.drill(); }, wisdom: function () { WZ.wisdomScreen(); }, ask: function () { WZ.sageQuiz(); }, library: function () { WZ.quoteLibrary(); }, books: function () { WZ.library(); }, think: function () { TH.quiz(); }, math: function () { MM.drill(); }, street: function () { ST.home(); }, mix: function () { quickPlay(); }, spell: function () { SP.screen(); } };
  function wireGames(v) { $$('[data-game]', v).forEach(function (b) { b.onclick = LAUNCH[b.dataset.game]; }); }
  // the Words tab: vocabulary and quotes. The big button is whatever has the most waiting for review
  function wordsScreen() {
    screen('Words', function (v) {
      var w = due(GL.dueCount), d = due(WZ.dueCount), q = due(WZ.sageCount) ? due(WZ.sageDue) : 0, got = due(WZ.sageCount), sp = due(SP.due);
      var top = [[q, 'ask', 'quotes', 'Review your quotes', 'Who said it, what it means and when to use it.'], [d, 'vocab', 'words', 'Review your vocabulary', 'Words you’ve met before, just as you’re about to forget them.'], [w, 'words', 'words', 'Learn the words you need', 'The terms behind markets, chess and poker.'], [sp, 'spell', 'spell', 'Review your spelling', 'Words you missed before. Hear them, then type them.']].sort(function (a, b) { return b[0] - a[0]; })[0];
      if (!top[0]) top = [0, 'vocab', 'words', 'Learn a few new words', 'Nothing is waiting for review, so this is a good time for new ones.'];
      v.innerHTML = '<h1>Words</h1><section class="hero"><div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:14px">' + tile(top[2]) + '<div class="grow"><h2>' + top[3] + '</h2><p class="mute">' + top[4] + (top[0] ? ' ' + top[0] + ' waiting.' : '') + '</p></div></div><button class="btn primary big" data-game="' + top[1] + '">Start</button></section>' +
        '<div><h3 class="gh">Words</h3><div class="group">' + cell('data-game="vocab"', 'words', 'Word Duel', d ? d + ' to review' : 'Stronger vocabulary, one duel at a time') + cell('data-game="words"', 'words', 'Words to Know', w ? w + ' to learn' : 'The terms your subjects use') + cell('data-game="spell"', 'spell', 'Spelling', SP.sub()) + '</div></div>' +
        '<div><h3 class="gh">Quotes</h3><div class="group">' + cell('data-game="wisdom"', 'quotes', 'Metaphor Match', q ? q + ' to review' : got + ' of ' + WZ.sageTotal + ' earned') + cell('data-game="library"', 'quotes', 'Quote library', 'All ' + WZ.sageTotal + ', with their sources') + cell('data-game="books"', 'books', 'Audiobooks') + '</div></div>';
      wireGames(v);
    });
  }

  // ---------- engine bridge (web worker, sync fallback) ----------
  var worker = null, pend = {}, wid = 0, workerDead = false;
  function getWorker() {
    if (worker || workerDead) return worker;
    try {
      worker = new Worker('worker.js?v=14');
      worker.onmessage = function (e) { var p = pend[e.data.id]; if (!p) return; delete pend[e.data.id]; if (e.data.err) p.rej(new Error(e.data.err)); else p.res(e.data.res); };
      worker.onerror = function () { workerDead = true; try { worker.terminate(); } catch (e) {} worker = null; for (var k in pend) { pend[k].rej(new Error('worker')); } pend = {}; };
    } catch (e) { workerDead = true; worker = null; }
    return worker;
  }
  function syncEngine(m) {
    if (m.game === 'chess') { var g = new Chess(m.fen); return m.op === 'best' ? ENG.bestTimed(g, m.depth, m.noise, m.ms) : ENG.rootScoresTimed(g, m.depth, m.ms); }
    var s = { b: m.b, turn: m.turn, hist: [], ply: m.ply || 0 };
    return m.op === 'best' ? XQE.bestTimed(s, m.depth, m.noise, m.ms) : XQE.rootScoresTimed(s, m.depth, m.ms);
  }
  // engine(msg) -> Promise. msg: {game:'chess'|'xq', op:'best'|'root', depth, noise, ms, fen | b,turn,ply}
  function engine(m) {
    var w = getWorker();
    if (!w) return new Promise(function (res) { setTimeout(function () { res(syncEngine(m)); }, 20); });
    return new Promise(function (res, rej) {
      var id = ++wid; pend[id] = { res: res, rej: rej }; m.id = id;
      w.postMessage(m);
      setTimeout(function () { if (pend[id]) { delete pend[id]; try { res(syncEngine(m)); } catch (e) { rej(e); } } }, (m.ms || 1000) + 4000);
    }).catch(function () { return syncEngine(m); });
  }

  // Look: the iPhone look is the default; Mission console (future.css) is one tap away in Settings. Saved with progress.
  function applySkin() {
    if (S.lookV !== 78) { S.lookV = 78; S.skin = 'app'; } // the look changed in v78: everyone starts on the new one, once
    var k = S.skin === 'future'; if (k) document.documentElement.setAttribute('data-skin', 'future'); else document.documentElement.removeAttribute('data-skin');
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', k ? '#0a0f2e' : '#000000');
  }
  function boot() {
    setTimeout(getWorker, 1500); // the chess and xiangqi engine loads after Home is up, so it never slows the opening; a game started sooner loads it itself
    setTimeout(cloudInit, 0);
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    if (window.claude && window.claude.use) window.claude.use('sample').then(function (f) { if (f) { sampleFn = f; document.body.classList.add('can-simp'); } }, function () {});
    simpObs.observe(document.body, { childList: true, subtree: true });
    load();
    App.S = S;
    applySkin();
    S.qpOn = 0; S.qpOnly = null; // the plan remembers where you were, so nothing needs resuming
    $$('#tabs button').forEach(function (b) { b.onclick = function () { if (QP.active && (QP.today || QP.only && b.dataset.tab !== QP.only)) endRun(); noSlide = true; tab(b.dataset.tab); noSlide = false; settle(); };  });
    setInterval(tick, 1000);
    setInterval(function () { if (cloudDoc) cloudPush(); }, 60000);
    setTimeout(ghCheckOnOpen, 2500);
    sessionNewDay(); setInterval(sessionNewDay, 60000);
    document.addEventListener('visibilitychange', function () {
      lastTick = Date.now(); if (document.hidden) return; PC.mark();
      if (curTab === 'home' && stack.length <= 1 && !$('#modal').innerHTML && homeDay !== dayKey(new Date())) tab('home'); // opened again on a new day: new plan
    });
    $('#main').addEventListener('scroll', function () { $('#top').classList.toggle('scrolled', this.scrollTop > 6); $('#top').classList.toggle('titled', this.scrollTop > 44); }, { passive: true });
    // the keyboard is up: hide the tab bar, like an app does
    document.addEventListener('focusin', function (e) { if (/^(TEXTAREA|INPUT)$/.test(e.target.tagName) && !/^(checkbox|radio|file|range)$/.test(e.target.type)) document.body.classList.add('typing'); });
    document.addEventListener('focusout', function () { document.body.classList.remove('typing'); });
    // answer boxes (data-ans): on an iPhone, a box that disappears while its keyboard is open can leave its text in the next one. A new box holding exactly the last answer, before any key was pressed in it, is that leftover: empty it
    var lastBox = null, lastText = '';
    function leftover(b) { if (b.hasAttribute && b.hasAttribute('data-ans') && !b.keyed && b !== lastBox && b.value && b.value === lastText) b.value = ''; }
    document.addEventListener('focusin', function (e) { [0, 60, 300].forEach(function (ms) { setTimeout(function () { leftover(e.target); }, ms); }); });
    document.addEventListener('keydown', function (e) { var b = e.target; if (b.hasAttribute && b.hasAttribute('data-ans')) { leftover(b); b.keyed = true; } }, true);
    document.addEventListener('input', function (e) { var b = e.target; if (!b.hasAttribute || !b.hasAttribute('data-ans')) return; leftover(b); if (b.value) { lastBox = b; lastText = b.value; } }, true);
    document.addEventListener('touchstart', function () {}, { passive: true }); // lets buttons show their pressed state on iPhone
    swipeBack();
    var h = (location.hash || '').slice(1);
    tab(mods[h] ? h : 'home'); settle();
  }

  return {
    backupScreen: backupScreen, idkBtn: idkBtn, coachFor: coachFor, baselineSave: baselineSave, baselineReport: baselineReport, baselines: baselines, staircase: staircase, coachMove: coachMove, coachNote: coachNote, rating: rating, rate: rate, ratingInfo: ratingInfo, setRating: setRating, freshPick: freshPick, recentHas: recentHas, recentAdd: recentAdd, ghGetJSON: ghGetJSON, ghConnected: function () { return !!(GH.cfg && GH.cfg.token); }, readCode: readCode, makeCode: makeCode, snapshot: snapshot, validState: validState,
    botGame: botGame, gameOver: gameOver, coachPlay: coachPlay, tips: tips, fill: fill, tile: tile, weakSpots: function () { return focusList(9); }, weakHTML: focusHTML, statsHTML: statsHTML, levelsHTML: levelsHTML, wireStats: wireStats, baseline: baseline, startToday: startToday, reheader: reheader, planReady: function () { return !!(QP.active && QP.today && PC.curDone()); }, S: null, save: save, esc: esc, say: say, sayBtn: sayBtn, $: $, $$: $$, reg: reg, tab: tab, screen: screen, root: root, back: back,
    modal: modal, closeModal: closeModal, coachHTML: coachHTML, checkpoint: checkpoint, elo: elo, boot: boot,
    game: game, st: function (name) { return App.S[name]; }, engine: engine, celebrate: celebrate, quickPlay: quickPlay, playNow: playNow, sectionTop: sectionTop, cell: cell, wirePlayNow: wirePlayNow, edgeCheck: edgeCheck, setSubj: setSubj, toast: toast, qpActive: function () { return QP.active; }, hoursOf: hoursOf, HOUR_GOAL: HOUR_GOAL, activeDays: function () { return Object.keys(S.dayLog || {}).length; }, addDays: addDays, dayKey: dayKey, streak: function () { return streak(); }, totalHours: function () { var h = S.hours || {}; return Object.keys(h).reduce(function (a, k) { return a + h[k]; }, 0) / 3600000; }, X: function () { return (typeof EXTRA !== 'undefined') ? EXTRA : {}; }
  };
})();
