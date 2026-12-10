/* Essence of Hydraulics: the page. Home (#) lists the courses; #<chapter> plays one chapter.
   The chapters (essence.js, catalog.js, ch-*.js) hold the drawings and the words; this file plays them:
   it slides the numbers from beat to beat, plays the recorded narration (audio/<chapter>-NN.mp3) or the
   browser's voice when a recording is missing, and lets the reader drag the drawing on "Your turn" beats. */
(function (root) {
  'use strict';
  var E = root.Essence, KEY = 'ht-essence-v1';
  var SPEEDS = [1, 1.25, 1.5, 1.75, 2];
  var DEFAULT_SPEED = 1.5;   /* the recordings are read at about 140 words a minute; 1.5x felt right when they were reviewed */

  /* ---------- logic (also used by essence/test.js) ---------- */
  function clipName(id, i) { return id + '-' + (i < 9 ? '0' : '') + (i + 1) + '.mp3'; }
  function nextSpeed(s) { var i = SPEEDS.indexOf(s); return SPEEDS[(i + 1) % SPEEDS.length]; }
  function pickVoice(list) {
    var VOICE_ORDER = [/natural/i, /neural/i, /premium|enhanced/i, /^(samantha|ava|allison|susan|zoe|evan|nathan|tom)\b/i, /google us english/i, /aria|jenny|guy/i, /samantha|karen|moira|daniel/i];
    var en = (list || []).filter(function (v) { return /^en[-_]/i.test(v.lang || ''); }), us = en.filter(function (v) { return /^en[-_]US/i.test(v.lang); }), pool = us.length ? us : en, i;
    function named(re) { return pool.filter(function (v) { return re.test(v.name || ''); })[0]; }
    for (i = 0; i < VOICE_ORDER.length; i++) if (named(VOICE_ORDER[i])) return named(VOICE_ORDER[i]);
    return pool[0] || null;
  }
  function sentences(text) { return String(text).replace(/([.!?]["')]*)\s+/g, '$1\u0001').split('\u0001').map(function (x) { return x.trim(); }).filter(Boolean); }
  var Logic = { clipName: clipName, nextSpeed: nextSpeed, pickVoice: pickVoice, sentences: sentences, SPEEDS: SPEEDS, DEFAULT_SPEED: DEFAULT_SPEED };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Logic; return; }
  root.EssenceLogic = Logic;

  /* ---------- state ---------- */
  var state = { voice: true, speed: DEFAULT_SPEED, seen: {}, last: '' };
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (raw && typeof raw === 'object') {
      if (typeof raw.voice === 'boolean') state.voice = raw.voice;
      if (SPEEDS.indexOf(raw.speed) >= 0) state.speed = raw.speed;
      if (raw.seen && typeof raw.seen === 'object') state.seen = raw.seen;
      if (typeof raw.last === 'string') state.last = raw.last;
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* ---------- tiny DOM helper ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'on') for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
      else n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  var $ = function (id) { return document.getElementById(id); };
  function minutes(ch) { return Math.max(1, Math.round(E.minutes(ch) / state.speed * 1.1)); }

  /* ---------- narration: one audio element (so iPhone lets it keep playing after the first tap),
     the recorded MP3 when there is one, otherwise the calmest voice the browser has ---------- */
  var Narrator = (function () {
    var synth = root.speechSynthesis, canTalk = typeof synth !== 'undefined' && typeof root.SpeechSynthesisUtterance === 'function', canFile = typeof root.Audio === 'function';
    var audio = canFile ? new root.Audio() : null, missing = {}, run = 0, gap = null, speedNow = 1;
    if (audio) { audio.preload = 'auto'; audio.setAttribute('playsinline', ''); }
    function stop() { run++; if (gap) { clearTimeout(gap); gap = null; } if (audio) { try { audio.pause(); } catch (e) {} } if (canTalk) { try { synth.cancel(); } catch (e) {} } }
    function talk(parts, speed, done) {
      if (!canTalk) { if (done) done(); return; }
      var mine = run, voice = pickVoice(synth.getVoices()), list = [];
      parts.forEach(function (p, i) { sentences(p).forEach(function (x, k) { list.push([x, k === 0 && i > 0 ? 900 : 260]); }); });
      (function next(i) {
        if (mine !== run) return;
        if (i >= list.length) { if (done) done(); return; }
        var u = new root.SpeechSynthesisUtterance(list[i][0]);
        if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
        u.rate = Math.min(2, 0.9 * speed); u.pitch = 0.94; u.volume = 1;
        u.onend = u.onerror = function () { if (mine !== run) return; gap = setTimeout(function () { next(i + 1); }, (list[i + 1] ? list[i + 1][1] : 0) / speed); };
        try { synth.speak(u); } catch (e) { if (done) done(); }
      })(0);
    }
    function play(url, parts, speed, done) {
      stop();
      if (!url || missing[url] || !audio) { talk(parts, speed, done); return; }
      var mine = run; speedNow = speed;
      audio.onended = function () { if (mine === run && done) done(); };
      audio.onerror = function () { missing[url] = 1; if (mine === run) talk(parts, speed, done); };
      audio.onplaying = function () { if (audio.playbackRate !== speedNow) audio.playbackRate = speedNow; };
      audio.src = url; audio.defaultPlaybackRate = speed; audio.playbackRate = speed;
      var pr = audio.play(); if (pr && pr.catch) pr.catch(function () {});
    }
    function rate(speed) { speedNow = speed; if (audio) { audio.defaultPlaybackRate = speed; audio.playbackRate = speed; } }
    /* a first tap unlocks sound on phones: play nothing, right away, inside the tap */
    function unlock() {
      if (audio && !audio.src) { try { audio.muted = true; var pr = audio.play(); if (pr && pr.catch) pr.catch(function () {}); audio.pause(); audio.muted = false; } catch (e) {} }
      if (canTalk) { try { synth.resume(); } catch (e) {} }
    }
    return { can: canTalk || canFile, play: play, stop: stop, rate: rate, unlock: unlock };
  })();

  /* ---------- side list of every course and chapter ---------- */
  function drawSide(cur) {
    var box = $('side'); box.textContent = '';
    box.appendChild(el('a', { class: 'e-sidehome' + (cur ? '' : ' on'), href: '#' }, ['All courses']));
    E.courses.forEach(function (c, ci) {
      var list = E.chapters.filter(function (x) { return x.course === c.id; });
      box.appendChild(el('p', { class: 'e-sideh' }, [el('span', { text: String(ci + 1) }), c.name]));
      box.appendChild(el('ol', { class: 'e-sidel' }, list.map(function (x) {
        return el('li', null, [el('a', { href: '#' + x.id, class: (cur === x ? 'on' : '') + (state.seen[x.id] ? ' seen' : '') }, [el('span', { class: 'e-n', text: String(x.n) }), el('span', { text: x.title })])]);
      })));
    });
  }

  /* ---------- home ---------- */
  function drawHome() {
    var out = $('out'); out.textContent = '';
    var seen = E.chapters.filter(function (c) { return state.seen[c.id]; }).length;
    var resume = E.byId(state.last) || E.chapters[0], firstNew = E.chapters.filter(function (c) { return !state.seen[c.id]; })[0];
    var go = state.last && firstNew ? firstNew : resume;
    out.appendChild(el('div', { class: 'e-hero' }, [
      el('p', { class: 'e-crumb', text: 'Drainage university · ' + E.chapters.length + ' short narrated chapters' }),
      el('h2', { text: 'Essence of Hydraulics' }),
      el('p', { class: 'e-lede', text: 'Every idea a drainage engineer uses, built from an empty board. Each chapter draws one picture a piece at a time, lets the equation fall out of it, asks "what if", then hands you the drawing to drag. Press play and watch. All numbers are made up for teaching.' }),
      el('div', { class: 'e-cta' }, [
        el('a', { class: 'e-btn e-primary', href: '#' + go.id, text: seen ? '▶ Continue: ' + go.title : '▶ Start with chapter 1' }),
        el('span', { class: 'e-progress', text: seen ? seen + ' of ' + E.chapters.length + ' watched' : 'About ' + E.chapters.reduce(function (a, c) { return a + minutes(c); }, 0) + ' minutes in all at ' + state.speed + '× speed' })
      ])
    ]));
    out.appendChild(el('div', { class: 'e-legend' }, [el('b', { text: 'Colors mean the same thing in every chapter' }), el('ul', null, E.legend.map(function (l) { return el('li', { class: 'c-' + l[0] }, [el('i'), l[1]]); }))]));
    E.courses.forEach(function (c, ci) {
      var list = E.chapters.filter(function (x) { return x.course === c.id; });
      out.appendChild(el('section', { class: 'e-course' }, [
        el('h3', null, [el('span', { class: 'e-cn', text: 'Course ' + (ci + 1) }), c.name]), el('p', { class: 'e-cblurb', text: c.blurb }),
        el('div', { class: 'e-grid' }, list.map(function (x) {
          return el('a', { class: 'e-ch' + (state.seen[x.id] ? ' seen' : ''), href: '#' + x.id }, [
            el('small', { text: 'Chapter ' + x.n + ' · ' + minutes(x) + ' min' + (state.seen[x.id] ? ' · watched' : '') }), el('b', { text: x.title }), el('span', { text: x.blurb })]);
        }))
      ]));
    });
    out.appendChild(el('p', { class: 'e-note' }, ['Each chapter goes with a topic in the ', el('a', { href: '../guide/', text: 'Drainage Design Guide' }), ', where the rules, sources and worked examples are. These chapters teach the idea; the guide and the manuals give the numbers you design with.']));
  }

  /* ---------- the player ---------- */
  var stopPlayer = null;
  function drawChapter(ch) {
    var out = $('out'); out.textContent = '';
    state.last = ch.id; save();
    var idx = E.chapters.indexOf(ch), nextC = E.chapters[idx + 1] || null, prevC = E.chapters[idx - 1] || null, N = ch.beats.length, crs = E.course(ch.course);
    var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + E.W + ' ' + E.H); svg.setAttribute('class', 'g-board g-ess'); svg.setAttribute('role', 'img'); svg.setAttribute('tabindex', '0'); svg.setAttribute('aria-label', ch.title);
    svg.setAttribute('data-ht-dark-ok', ''); svg.setAttribute('data-chalk-skip', '');
    var cap = el('p', { class: 'e-cap', 'aria-live': 'polite' }), where = el('span', { class: 'e-where' }), badge = el('span', { class: 'e-badge', hidden: true });
    var readout = el('div', { class: 'e-read' });
    var bigPlay = el('button', { type: 'button', class: 'e-big', id: 'ebig', 'aria-label': 'Play the chapter' }, [el('span', { class: 'e-bigi', text: '▶' }), el('b', { text: ch.title }), el('small', { text: 'Chapter ' + ch.n + ' · about ' + minutes(ch) + ' min' })]);
    var endBox = el('div', { class: 'e-end', hidden: true }, [
      nextC ? el('a', { class: 'e-btn e-primary', id: 'enextch', href: '#' + nextC.id, text: 'Next chapter: ' + nextC.title }) : el('a', { class: 'e-btn e-primary', href: '#', text: 'Back to all courses' }),
      el('a', { class: 'e-btn', href: '../guide/#' + ch.topic, text: 'Read the topic in the guide' })]);
    var bar = el('div', { class: 'e-bar' }, ch.beats.map(function (b, i) { return el('button', { type: 'button', 'aria-label': 'Step ' + (i + 1), on: { click: function () { jump(i); } } }); }));
    var bPlay = el('button', { type: 'button', class: 'e-ctl e-go', id: 'eplay', text: '▶ Play' });
    var bBack = el('button', { type: 'button', class: 'e-ctl', id: 'eback', 'aria-label': 'Back one step', text: '◀ Back' });
    var bNext = el('button', { type: 'button', class: 'e-ctl', id: 'enext', 'aria-label': 'Next step', text: 'Next ▶' });
    var bVoice = Narrator.can ? el('button', { type: 'button', class: 'e-ctl', id: 'evoice', 'aria-pressed': state.voice ? 'true' : 'false', text: state.voice ? 'Narration on' : 'Narration off' }) : null;
    var bSpeed = el('button', { type: 'button', class: 'e-ctl', id: 'espeed', title: 'Playback speed', text: state.speed + '×' });
    var bFull = el('button', { type: 'button', class: 'e-ctl', id: 'efull', 'aria-label': 'Full screen', text: '⛶ Full screen' });
    var at = -1, from = E.stateAt(ch, -1), to = from, cur = from, t0 = 0, dur = 1, playing = false, timer = null, token = 0, alive = true, raf = null, dragging = false, lastRead = '', started = false;
    function speed() { return state.speed; }
    function now() { return root.performance ? root.performance.now() : Date.now(); }
    function beat() { return ch.beats[at] || {}; }
    function settled() { return now() >= t0 + dur; }
    function paint() {
      var n = now(), f = calm ? 1 : Math.max(0, Math.min(1, (n - t0) / dur));
      cur = E.mix(from, to, E.ease(f));
      cur._t = calm ? 0 : n / 1000;
      cur._h = beat().explore && f >= 1 ? beat().explore : null;
      svg.innerHTML = ch.render(cur);
      var rd = ch.read(cur), key = JSON.stringify(rd);
      if (key !== lastRead) { lastRead = key; readout.textContent = ''; rd.forEach(function (r) { readout.appendChild(el('span', { class: 'c-' + r[2] }, [el('small', { text: r[0] }), el('b', { text: r[1] })])); }); }
      if (cur._h && !svg.classList.contains('grab')) svg.classList.add('grab'); else if (!cur._h && svg.classList.contains('grab')) svg.classList.remove('grab');
    }
    function loop() { if (!alive) return; paint(); if (!calm) raf = root.requestAnimationFrame(loop); }
    function hush() { if (timer) { clearTimeout(timer); timer = null; } token++; Narrator.stop(); }
    function readMs(text) { return Math.max(2600, text.split(/\s+/).length * 400); }
    function setPlay(txt) { bPlay.textContent = txt; }
    /* show beat i. A "what if" beat shows its question first, holds, then moves. */
    function go(i, instant) {
      hush(); at = i; started = true; bigPlay.hidden = true;
      var b = ch.beats[i], mine = token, sp = speed(), hold = b.ask && !instant ? 2400 / sp : 0, j;
      from = {}; for (j in cur) if (j.charAt(0) !== '_') from[j] = cur[j];
      to = E.stateAt(ch, i); if (b.explore && instant) from = to;
      dur = instant || calm ? 1 : (b.ms || 1600) / sp; t0 = now() + hold;
      for (j = 0; j < bar.children.length; j++) bar.children[j].className = j < i ? 'past' : j === i ? 'now' : '';
      where.textContent = 'Step ' + (i + 1) + ' of ' + N;
      badge.hidden = !(b.ask || b.explore); badge.textContent = b.explore ? 'Your turn' : 'What if';
      badge.className = 'e-badge' + (b.explore ? ' turn' : '');
      cap.textContent = hold ? b.ask : b.say;
      bBack.disabled = i < 1; bNext.disabled = i >= N - 1; endBox.hidden = i < N - 1;
      if (i >= N - 1 && !state.seen[ch.id]) { state.seen[ch.id] = 1; save(); drawSide(ch); }
      /* the narration (recording or voice) and the reading time both have to finish before the next beat */
      var voiced = playing && state.voice && Narrator.can && !instant, told = !voiced, timed = false, moved = false;
      function next() {
        if (moved || mine !== token || !alive || !playing || !told || !timed) return;
        moved = true; if (timer) { clearTimeout(timer); timer = null; }
        if (b.explore || i >= N - 1) { playing = false; setPlay(i >= N - 1 ? '↺ Play again' : '▶ Continue'); return; }
        go(i + 1);
      }
      if (voiced) Narrator.play('audio/' + clipName(ch.id, i), b.ask ? [b.ask, b.say] : [b.say], sp, function () { if (mine !== token) return; setTimeout(function () { told = true; next(); }, 500 / sp); });
      var wait = hold + (voiced ? dur : Math.max(dur, readMs(b.say) / sp));
      timer = setTimeout(function () {
        if (mine !== token || !alive) return;
        timed = true; next();
        if (!told) timer = setTimeout(function () { if (mine === token) { told = true; next(); } }, wait * 3 + 20000);   /* in case the end of the narration is never reported */
      }, wait);
      if (hold) setTimeout(function () { if (mine === token && alive) cap.textContent = b.say; }, hold);
      if (!playing) setPlay(i >= N - 1 ? '↺ Play again' : '▶ Play');
      if (calm) paint();
    }
    function play() {
      Narrator.unlock();
      playing = true; setPlay('❚❚ Pause');
      if (at >= N - 1) { cur = E.stateAt(ch, -1); go(0); return; }
      go(at < 0 ? 0 : beat().explore || settled() ? at + 1 : at);
    }
    function pause() { playing = false; hush(); setPlay('▶ Play'); t0 = Math.min(t0, now()); }
    function jump(i) { if (i < 0 || i >= N) return; cur = E.stateAt(ch, i - 1); go(i); }
    bPlay.addEventListener('click', function () { if (playing) pause(); else play(); });
    bigPlay.addEventListener('click', function () { play(); });
    bBack.addEventListener('click', function () { if (at > 0) jump(at - 1); });
    bNext.addEventListener('click', function () { if (at < N - 1) jump(at + 1); });
    if (bVoice) bVoice.addEventListener('click', function () { state.voice = !state.voice; save(); bVoice.textContent = state.voice ? 'Narration on' : 'Narration off'; bVoice.setAttribute('aria-pressed', state.voice ? 'true' : 'false'); if (!state.voice) Narrator.stop(); if (playing) go(at); });
    bSpeed.addEventListener('click', function () { state.speed = nextSpeed(state.speed); save(); bSpeed.textContent = state.speed + '×'; Narrator.rate(state.speed); });
    var card = el('div', { class: 'e-player', id: 'player' });
    function full(on) {
      var html = document.documentElement;
      if (on == null) on = !html.classList.contains('e-full');
      html.classList.toggle('e-full', on); bFull.textContent = on ? '✕ Close' : '⛶ Full screen';
      if (on && card.requestFullscreen && !document.fullscreenElement) { var pr = card.requestFullscreen(); if (pr && pr.catch) pr.catch(function () {}); }
      if (!on && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    }
    bFull.addEventListener('click', function () { full(); });
    function onFs() { if (!document.fullscreenElement && document.documentElement.classList.contains('e-full')) full(false); }
    document.addEventListener('fullscreenchange', onFs);
    /* explore: drag the yellow dot (or use the arrow keys) */
    function spot(ev) { var m = svg.getScreenCTM(); if (!m) return null; var q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY; return q.matrixTransform(m.inverse()); }
    function move(x, y) { var H = ch.handles[beat().explore]; H.set(to, x, y); from = to; t0 = 0; if (calm) paint(); }
    svg.addEventListener('pointerdown', function (ev) {
      if (!beat().explore || !settled()) return;
      var q = spot(ev), h = ch.handles[beat().explore].at(cur);
      if (!q || Math.abs(q.x - h[0]) > 90 || Math.abs(q.y - h[1]) > 90) return;
      dragging = true; try { svg.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); move(q.x, q.y);
    });
    svg.addEventListener('pointermove', function (ev) { if (!dragging) return; var q = spot(ev); if (q) move(q.x, q.y); ev.preventDefault(); });
    function drop() { dragging = false; }
    svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
    svg.addEventListener('keydown', function (ev) {
      var d = { ArrowUp: [0, -8], ArrowDown: [0, 8], ArrowLeft: [-12, 0], ArrowRight: [12, 0] }[ev.key];
      if (!d || !beat().explore || !settled()) return;
      var h = ch.handles[beat().explore].at(cur); ev.preventDefault(); ev.stopPropagation(); move(h[0] + d[0], h[1] + d[1]);
    });
    function keys(ev) {
      if (/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(document.activeElement.tagName) && ev.key === ' ') return;
      if (ev.key === ' ' || ev.key === 'k') { ev.preventDefault(); if (playing) pause(); else play(); }
      else if (ev.key === 'ArrowRight' && document.activeElement !== svg) { if (at < N - 1) jump(at + 1); }
      else if (ev.key === 'ArrowLeft' && document.activeElement !== svg) { if (at > 0) jump(at - 1); }
      else if (ev.key === 'f') full();
      else if (ev.key === 'Escape' && document.documentElement.classList.contains('e-full')) full(false);
    }
    document.addEventListener('keydown', keys);
    stopPlayer = function () {
      alive = false; playing = false; hush(); if (raf && root.cancelAnimationFrame) root.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', keys); document.removeEventListener('fullscreenchange', onFs);
      if (document.documentElement.classList.contains('e-full')) full(false);
      stopPlayer = null;
    };
    var script = el('details', { class: 'e-script' }, [el('summary', { text: 'Read the narration' }), el('ol', null, ch.beats.map(function (b) { return el('li', null, [b.ask ? el('b', { text: b.ask + ' ' }) : null, b.say]); }))]);
    out.appendChild(el('div', { class: 'e-head' }, [
      el('p', { class: 'e-crumb', text: (crs ? crs.name : '') + ' · chapter ' + ch.n + ' of ' + E.chapters.length }),
      el('h2', { text: ch.title }), el('p', { class: 'e-lede', text: ch.blurb })]));
    card.appendChild(bar);
    card.appendChild(el('div', { class: 'e-stage' }, [svg, bigPlay]));
    card.appendChild(readout);
    card.appendChild(el('div', { class: 'e-capbox' }, [el('div', { class: 'e-whererow' }, [where, badge]), cap, endBox]));
    card.appendChild(el('div', { class: 'e-ctls' }, [bBack, bPlay, bNext, el('span', { class: 'e-gap' }), bVoice, bSpeed, bFull]));
    out.appendChild(card);
    out.appendChild(el('div', { class: 'e-after' }, [
      prevC ? el('a', { class: 'e-btn', href: '#' + prevC.id, text: '← ' + prevC.title }) : el('a', { class: 'e-btn', href: '#', text: '← All courses' }),
      el('a', { class: 'e-btn', href: '../guide/#' + ch.topic, text: 'Topic in the guide' }),
      nextC ? el('a', { class: 'e-btn', href: '#' + nextC.id, text: nextC.title + ' →' }) : null]));
    out.appendChild(script);
    root.EssencePlayer = { go: function (i, instant) { cur = E.stateAt(ch, i - 1); go(i, instant); if (instant) { t0 = 0; paint(); } }, at: function () { return at; }, state: function () { return cur; }, n: N };
    where.textContent = N + ' steps'; cap.textContent = ch.blurb; bBack.disabled = true;
    loop();
  }

  /* ---------- routing ---------- */
  function show() {
    if (stopPlayer) stopPlayer();
    var id = decodeURIComponent(location.hash.replace(/^#\/?/, '')), ch = E.byId(id);
    drawSide(ch);
    document.documentElement.setAttribute('data-eview', ch ? 'chapter' : 'home');
    if (ch) drawChapter(ch); else drawHome();
    document.title = (ch ? ch.title + ' – ' : '') + 'Essence of Hydraulics';
    root.scrollTo(0, 0);
    document.documentElement.classList.remove('e-menu');
  }
  root.addEventListener('hashchange', show);
  $('menu').addEventListener('click', function () { document.documentElement.classList.toggle('e-menu'); });
  $('side').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) document.documentElement.classList.remove('e-menu'); });
  show();
})(typeof window !== 'undefined' ? window : globalThis);
