/* Console mode for CMS Toons: Convergence.
   Active only when the page is opened as index.html?console=1 inside the CMS console (/games/).
   The console sends button presses with postMessage: {cms:'btn', k:'up'|'down'|'left'|'right'|'a'|'b'|'x'|'y'|'l'|'r'|'start'|'select', down:true|false}.
   Uses the globals from game.js (start, phase, paused, keys, names, fighters). */
(function () {
  if (!/[?&]console=1\b/.test(location.search)) return;
  document.documentElement.classList.add('console');

  var css = document.createElement('style');
  css.textContent = [
    'html.console,html.console body{background:#000;overflow:hidden;height:100%}',
    'html.console body>header,html.console .title,html.console .setup,html.console .controls,html.console #status,html.console body>footer{display:none!important}',
    'html.console main{width:100%;height:100%;margin:0;padding:0;display:block}',
    'html.console .stage,html.console .screen{display:block;height:100%;border:0;border-radius:0;background:#000}',
    'html.console canvas{width:100%;height:100%;object-fit:contain;aspect-ratio:auto}',
    '#cx{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;color:#f7f4ef;pointer-events:none}',
    '#cx[hidden]{display:none}',
    'html.console.menu canvas{visibility:hidden}',
    '#cx .menu{position:absolute;inset:0;background:linear-gradient(90deg,#0b0b0d 0,#0b0b0d 44%,#0b0b0dcc 58%,#0b0b0d55 100%),var(--arena,none) center/cover;display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);align-items:center;padding:3.2vh 4vw}',
    '#cx h1{font:400 9vh/1 Anton,Impact,sans-serif;letter-spacing:.02em;margin:0 0 .4vh;text-transform:uppercase}',
    '#cx .k{font-size:3vh;font-weight:800;letter-spacing:.18em;color:#f1c857;text-transform:uppercase}',
    '#cx ul{list-style:none;margin:2vh 0 0;padding:0;display:grid;gap:.6vh}',
    '#cx li{display:grid;grid-template-columns:10vw 1fr;align-items:center;font-size:4.6vh;font-weight:700;padding:.8vh 1.4vw;border-radius:1.2vh;border:.25vh solid transparent}',
    '#cx li span{font-size:2.9vh;font-weight:800;letter-spacing:.14em;color:#c3bdba;text-transform:uppercase}',
    '#cx li b{display:flex;justify-content:space-between;align-items:center;font-weight:700}',
    '#cx li b i{font-style:normal;color:#f1c857;opacity:0;font-size:3.4vh}',
    '#cx li.on{background:#18171a;border-color:#f1c857}',
    '#cx li.on b i{opacity:1}',
    '#cx li.go{grid-template-columns:1fr;text-align:center;margin-top:1.2vh;background:#262428;font:400 5.4vh/1 Anton,Impact,sans-serif;letter-spacing:.08em;padding:1.6vh}',
    '#cx li.go.on{background:#f1c857;color:#121014}',
    '#cx .vs{display:flex;justify-content:center;align-items:flex-end;gap:4vw;height:100%;padding-bottom:6vh;position:relative}',
    '#cx .vs figure{margin:0;text-align:center}',
    '#cx .vs img{height:50vh;image-rendering:pixelated;filter:drop-shadow(0 1.4vh 1.2vh #000c)}',
    '#cx .vs figure:last-child img{transform:scaleX(-1)}',
    '#cx .vs figcaption{font-size:3.6vh;font-weight:800;margin-top:1vh;text-shadow:0 .3vh .6vh #000}',
    '#cx .vs em{position:absolute;top:40%;left:50%;transform:translate(-50%,-50%);font:400 9vh/1 Anton,Impact,sans-serif;color:#f1c857;font-style:normal;text-shadow:0 .6vh 0 #000}',
    '#cx .help{grid-column:1/-1;font-size:3vh;color:#c3bdba;margin-top:1.2vh}',
    '#cx .help b{color:#f1c857}',
    '#cx .box{background:#0b0b0df0;border:.3vh solid #383336;border-radius:2vh;padding:4vh 6vw;text-align:center;min-width:46vw}',
    '#cx .box ul{margin-top:3vh}',
    '#cx .box li{grid-template-columns:1fr;text-align:center;font-size:3.6vh}',
    '#cx .tip{position:absolute;bottom:4vh;left:0;right:0;text-align:center;font-weight:800;letter-spacing:.16em;font-size:2.6vh;color:#f1c857;animation:cxb 1s steps(2) infinite}',
    '@keyframes cxb{50%{opacity:0}}'
  ].join('\n');
  document.head.appendChild(css);

  var $ = function (id) { return document.getElementById(id); };
  var gameKey = { l: 'block', r: 'chaos', up: 'up', down: 'down', left: 'left', right: 'right', a: 'a', b: 'b', x: 'x', y: 'y' };
  var rows = [['p1', 'Fighter'], ['p2', 'Rival'], ['arena', 'Arena'], ['mode', 'Mode'], ['diff', 'CPU'], [null, 'FIGHT']];
  var view = 'menu', sel = 5, pauseSel = 0;
  var cx = document.createElement('div'); cx.id = 'cx'; document.body.appendChild(cx);

  function opt(id) { var s = $(id); return s.options[s.selectedIndex].text; }
  function spin(id, d) { var s = $(id); var n = s.options.length; s.selectedIndex = (s.selectedIndex + d + n) % n; }
  function sprite(id) { return 'assets/' + $(id).value + '-0.png'; }

  var files = ['neighborhood', 'market', 'nexus'];
  function render() {
    document.documentElement.classList.toggle('menu', view === 'menu');
    cx.style.setProperty('--arena', 'url(assets/' + (files[+$('arena').value] || files[0]) + '.jpg)');
    if (view === 'game') { cx.hidden = true; return; }
    cx.hidden = false;
    if (view === 'menu') {
      cx.innerHTML = '<div class="menu"><div><div class="k">CMS Toons</div><h1>Convergence</h1><ul>' +
        rows.map(function (r, i) {
          var on = i === sel ? ' on' : '';
          if (!r[0]) return '<li class="go' + on + '">' + r[1] + '</li>';
          return '<li class="' + on + '"><span>' + r[1] + '</span><b><i>◀</i>' + opt(r[0]) + '<i>▶</i></b></li>';
        }).join('') + '</ul></div>' +
        '<div class="vs"><figure><img src="' + sprite('p1') + '" alt=""><figcaption>' + opt('p1') + '</figcaption></figure><em>VS</em>' +
        '<figure><img src="' + sprite('p2') + '" alt=""><figcaption>' + opt('p2') + '</figcaption></figure></div>' +
        '<div class="help"><b>A B</b> kicks · <b>X Y</b> punches · <b>L</b> block · <b>R</b> chaos · <b>START</b> pause</div></div>';
    } else if (view === 'pause') {
      cx.innerHTML = '<div class="box"><div class="k">Paused</div><ul>' +
        ['Resume', 'Quit to menu'].map(function (t, i) { return '<li class="' + (i === pauseSel ? 'on' : '') + '">' + t + '</li>'; }).join('') + '</ul></div>';
    } else if (view === 'over') {
      cx.innerHTML = '<div class="tip">PRESS A TO CONTINUE</div>';
    }
  }

  function toMenu() { keys.clear(); paused = false; phase = 'menu'; fighters = []; view = 'menu'; sel = 5; render(); }

  function press(k) {
    if (view === 'menu') {
      if (k === 'up') sel = (sel + rows.length - 1) % rows.length;
      else if (k === 'down') sel = (sel + 1) % rows.length;
      else if (rows[sel][0] && (k === 'left' || k === 'right' || k === 'a')) spin(rows[sel][0], k === 'left' ? -1 : 1);
      else if ((k === 'a' && !rows[sel][0]) || k === 'start') { keys.clear(); start(); view = 'game'; }
      render(); return;
    }
    if (view === 'pause') {
      if (k === 'up' || k === 'down') pauseSel = 1 - pauseSel;
      else if (k === 'b' || k === 'start' || (k === 'a' && pauseSel === 0)) { paused = false; view = 'game'; }
      else if (k === 'a' && pauseSel === 1) { toMenu(); return; }
      render(); return;
    }
    if (view === 'over') { if (k === 'a' || k === 'start') toMenu(); return; }
    if (view === 'game' && k === 'start') { keys.clear(); paused = true; pauseSel = 0; view = 'pause'; render(); }
  }

  function input(k, down) {
    if (view === 'game' && gameKey[k]) { if (down) keys.add(gameKey[k]); else keys.delete(gameKey[k]); }
    if (down) press(k);
  }

  addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || e.data.cms !== 'btn') return;
    input(e.data.k, !!e.data.down);
  });
  (function watch() { if (view === 'game' && phase === 'end') { keys.clear(); view = 'over'; render(); } requestAnimationFrame(watch); })();

  render();
  if (parent !== window) parent.postMessage({ cms: 'ready' }, location.origin);
})();
