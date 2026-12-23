/* Keyboard help for people playing in a web browser on a computer.
   On a phone or tablet (and inside the Android app) this does nothing: the on-screen buttons are the controls.
   On a computer it pops up a small "KEYBOARD CONTROLS" box for the game that is open, then shrinks to a
   "KEYS" chip in the corner that brings the box back. To change what a game says, edit its lines in HELP below. */
(function () {
  'use strict';
  if (window.JoystikApp) return;
  if (window.matchMedia && matchMedia('(pointer:coarse)').matches) return;

  var MOVE = 'Arrows or WASD', LR = '\u2190 \u2192 or A D', UD = '\u2191 \u2193 or W S', MOUSE = 'Mouse';
  var P = ['P', 'Pause'];
  var HELP = {
    'aero-assault': [[MOVE, 'Fly'], ['Space', 'Gun'], ['X', 'Bomb'], ['Q', 'Flip'], ['E', 'Roll']],
    'agent-zero': [[MOVE, 'Move and turn'], ['Space', 'Fire'], ['X', 'Use'], ['Q / E', 'Step left / right']],
    'apex-grand-prix': [[LR, 'Steer'], ['Space', 'Gas'], ['X', 'Brake']],
    'barbarian-blade': [[MOVE, 'Move'], ['Space', 'Jump'], ['X', 'Swing']],
    'barnyard-brigade': [[MOVE, 'Move'], ['Space', 'Fire'], ['X', 'Aim'], ['C', 'Change gun']],
    'boot-camp-blitz': [[MOVE, 'Move'], ['Space', 'Fire'], ['X', 'Grenade']],
    'bounce-breaker': [[LR, 'Move the paddle'], ['Space', 'Launch the ball']],
    'bubble-blitz': [[MOUSE, 'Click the bubbles']],
    'check-these-pawns': [[MOUSE, 'Click a piece, then click where it goes']],
    'city-smash': [[MOVE, 'Move and climb'], ['Space', 'Punch'], ['X', 'Jump']],
    'claw-fury': [[MOVE, 'Move'], ['Space', 'Attack'], ['X', 'Jump'], ['C', 'Lunge'], ['V', 'Rage']],
    'commando-sights': [[MOVE, 'Aim'], ['Space', 'Fire'], ['X', 'Rocket'], ['G', 'Grenade']],
    'copter-pack': [[MOVE, 'Fly'], ['Space', 'Laser'], ['X', 'TNT']],
    'cube-pop': [[MOVE, 'Move'], ['Space', 'Pop']],
    'deep-core': [[MOVE, 'Move'], ['Space', 'Jump'], ['X', 'Fire'], ['C', 'Missile']],
    'diamond-dash': [[MOVE, 'Aim'], ['Space', 'Swing'], ['X', 'Curve ball']],
    'dirt-bowl': [[LR, 'Steer'], ['G', 'Gas'], ['Space', 'Nitro'], ['X', 'Brake'], ['V', 'Change view']],
    'doodle-dino': [[MOVE, 'Move'], ['Space', 'Jump'], ['X', 'Gulp'], ['C', 'Throw']],
    'echo-fin': [[UD, 'Swim up / down'], ['Space', 'Ping']],
    'fairway-nine': [[LR, 'Aim'], ['Space', 'Swing (hold, then let go)'], ['X', 'Change club']],
    'fling-frenzy': [['Arrow keys', 'Aim'], ['Space', 'Fling, then press again in the air'], [MOUSE, 'Or drag back and let go']],
    'football': [[MOVE, 'Move'], ['Space', 'Shoot'], ['X', 'Pass'], ['C', 'Sprint'], ['V', 'Change view']],
    'fortress-flight': [[MOVE, 'Fly'], ['Space', 'Fire']],
    'fuel-run': [[MOVE, 'Fly'], ['Space', 'Fire']],
    'girder-gauntlet': [[MOVE, 'Move and climb'], ['Space', 'Jump']],
    'hollow-crown': [[MOVE, 'Move'], ['Space', 'Sword'], ['X', 'Bomb']],
    'hyper-rail': [[LR, 'Steer'], ['X', 'Brake']],
    'juice-slash': [[MOUSE, 'Hold the button and drag across the fruit']],
    'jungle-fire': [[MOVE, 'Move and aim'], ['Space', 'Jump'], ['X', 'Fire']],
    'kart-clash': [[LR, 'Steer'], ['Space', 'Use item'], ['X', 'Brake'], ['P', 'Punch'], ['V', 'Change view']],
    'kickflip-city': [[MOVE, 'Skate'], ['Space', 'Ollie'], ['X', 'Trick (with a direction)']],
    'kings-row': [[MOUSE, 'Click a checker, then click where it goes']],
    'knight-fright': [[MOVE, 'Move'], ['Space', 'Jump'], ['X', 'Throw']],
    'knockout-kid': [[MOVE, 'Move and dodge'], ['Space', 'Right punch'], ['X', 'Left punch'], ['C', 'Uppercut'], ['V', 'Body blow']],
    'lake-showdown': [[MOVE, 'Move'], ['Space', 'Reel']],
    'lost-mine': [[MOVE, 'Move'], ['Space', 'Jump']],
    'lunar-rover': [[LR, 'Drive'], ['Space', 'Jump'], ['X', 'Fire']],
    'lunchbox-laser': [[LR, 'Move'], ['Space', 'Fire']],
    'marble-run': [[MOVE, 'Roll'], ['Space', 'Boost']],
    'marsh-shot': [[MOUSE, 'Click a target to shoot (hold for rapid fire)'], ['1 to 5', 'Pick your gun'], ['R', 'Reload']],
    'peak-hopper': [['Q / E', 'Hop up-left / up-right'], ['Z / C', 'Hop down-left / down-right'], [MOUSE, 'Or click toward a corner']],
    'pipe-hopper': [[LR, 'Move'], ['Space', 'Jump'], ['X', 'Run']],
    'pot-drop': [[LR, 'Move'], ['Space', 'Drop']],
    'powder-peak': [[MOVE, 'Steer'], ['Space', 'Spin'], ['X', 'Grab']],
    'puff-pal': [[MOVE, 'Move'], ['Space', 'Jump'], ['X', 'Inhale'], ['C', 'Copy']],
    'ramp-rally': [[MOVE, 'Steer and lean'], ['Space', 'Gas'], ['X', 'Trick (with a direction)']],
    'river-rats': [[MOVE, 'Steer'], ['Space', 'Gun'], ['X or R', 'Rocket'], ['V', 'Change view']],
    'rodeo-roundup': [[MOVE, 'Ride'], ['Space', 'Rope']],
    'rotor-rescue': [['Q', 'Climb: hold to lift off'], ['E', 'Descend / land'], [MOVE, 'Fly and turn'],
      ['Space', 'Gun'], ['M', 'Missile'], ['B', 'Bomb'], ['F', 'Flares'], [MOUSE, 'Drag to look (C centers)']],
    'saddle-up': [[LR, 'Move'], ['Space', 'Jump'], ['X', 'Chomp']],
    'saucer-sweep': [[MOVE, 'Fly'], ['Space', 'Zap']],
    'shadow-strike': [[MOVE, 'Move'], ['Space', 'Jump'], ['X', 'Throwing star'], ['C', 'Magic']],
    'sky-tail': [[MOVE, 'Move'], ['Space', 'Jump'], ['X', 'Spin']],
    'sundown-showdown': [[MOVE, 'Move'], ['Space', 'Fire']],
    'vine-kings': [[LR, 'Move'], ['Space', 'Jump (press twice for a double jump)'], ['X', 'Roll']],
    'wing-knights': [[LR, 'Fly left / right'], ['Space', 'Flap']],
    'wing-squadron': [[MOVE, 'Fly'], ['Space', 'Fire'], ['X', 'Bomb']],

    'block-builder': [[LR, 'Move the block'], ['\u2191, W or X', 'Turn it'], ['\u2193 or S', 'Fall faster'], ['Space', 'Drop it']],
    'box-out': [['Arrow keys', 'Turn'], ['Enter', 'Start'], ['2 players', 'Player 2 turns with W A S D']],
    'bug-bloom': [[MOVE, 'Walk'], P],
    'coast-rush': [['\u2190 \u2192', 'Steer'], ['\u2191', 'Gas'], ['\u2193', 'Brake']],
    'deep-dive': [[MOVE, 'Steer'], ['Space', 'Fire'], P],
    'dot-chomper': [[MOVE, 'Move']],
    'downtown-dash': [[MOVE, 'Walk or drive'], ['E or F', 'Get in / out of a car'], ['Space', 'Jump (horn in a car)'], ['J, K or Enter', 'Shoot'], ['R', 'Reload']],
    'eat-my-dust': [['\u2191 or X', 'Gas'], ['Space or Z', 'Turbo'], ['\u2190 / \u2192', 'Lean back / forward']],
    'frost-cup': [['\u2190 \u2192 and Space', 'Each event shows what they do before it starts'], P],
    'gloom-dungeon': [[MOVE, 'Walk'], ['Space', 'Fire the way you face'], P],
    'jungle-dash': [[LR, 'Run'], ['Space or \u2191', 'Jump']],
    'junk-planet': [[MOVE, 'Move'], ['Space', 'Jump'], ['Shift, K or E', 'Special move']],
    'kablam': [[LR, 'Move the buckets'], ['Enter', 'Start']],
    'mole-patrol': [[MOVE, 'Dig'], ['Space', 'Pump (hold)']],
    'oval-rush': [[LR, 'Steer'], ['\u2191 or Space', 'Gas'], ['\u2193', 'Brake'], ['Enter', 'Start']],
    'paddle-party': [['\u2190 \u2192', 'Move your paddle'], ['A / D', 'Player 2'], ['Enter', 'Start']],
    'ping': [['\u2190 \u2192', 'Move your paddle'], ['A / D', 'Player 2']],
    'pub-darts': [[MOUSE, 'Hold the button, aim, and let go to throw']],
    'rink-rumble': [[MOVE, 'Skate'], ['Space', 'Shoot'], ['X', 'Pass'], ['C', 'Check'], P],
    'road-hopper': [[MOVE, 'Hop']],
    'rotor-strike': [[MOVE, 'Fly'], ['Space', 'Fire'], P],
    'sky-shield': [[MOUSE, 'Click where you want to fire']],
    'snow-siege': [['Arrow keys', 'Move'], ['Space', 'Rapid fire (hold)'], ['Enter', 'Start']],
    'space-cadet': [['\u2190 \u2192', 'Turn'], ['\u2191', 'Thrust'], ['Space', 'Fire']],
    'spore-patrol': [[MOVE, 'Move'], ['Space', 'Fire'], P],
    'spy-guy': [[LR, 'Steer'], ['\u2191 / \u2193', 'Speed up / slow down'], ['Space or J', 'Fire'], ['X or K', 'Oil slick']],
    'star-trench': [[MOVE, 'Move your sight'], ['Space', 'Fire'], P],
    'tread-storm': [['\u2191', 'Roll forward'], ['\u2190 \u2192', 'Turn'], ['Space', 'Fire'], P],
    'volt-maze': [[MOVE, 'Walk'], ['Space', 'Fire (hold to stand still and aim)'], P],
    'word-clash': [[MOUSE, 'Click a letter, then a square (or drag it)'], ['Enter', 'Play your word'], ['Backspace', 'Take back the last letter'], ['Esc', 'Take back all letters']],
    'word-wheel': [['Letter keys', 'Type the word (or click the letters)'], ['Enter', 'Submit'], ['Backspace', 'Undo a letter']]
  };
  window.KEYHELP = HELP;

  var id = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var rows = HELP[id]; if (!rows) return;

  function build() {
    var css = document.createElement('style');
    css.textContent =
      '#kh-box,#kh-chip{position:fixed;top:10px;right:10px;z-index:2147483000;font:13px/1.35 system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:#fff}' +
      '#kh-box.bot,#kh-chip.bot{top:auto;bottom:10px}' +
      '#kh-box{width:min(300px,calc(100vw - 20px));box-sizing:border-box;background:rgba(10,14,26,.94);border:2px solid #ffd23f;border-radius:12px;padding:10px 12px 12px;box-shadow:0 8px 24px rgba(0,0,0,.5);transition:opacity .25s,transform .25s}' +
      '#kh-box.off{opacity:0;transform:translateY(-8px);pointer-events:none}' +
      '#kh-box h2{margin:0 0 8px;font-size:12px;letter-spacing:.08em;color:#ffd23f;font-weight:800}' +
      '#kh-box dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:5px 10px;align-items:start}' +
      '#kh-box dt{margin:0;justify-self:start;background:#fff;color:#0a0e1a;border-radius:5px;padding:1px 6px;font-weight:700;font-size:12px;box-shadow:0 2px 0 #9aa3b5}' +
      '#kh-box dd{margin:0;padding-top:1px}' +
      '#kh-box button{margin-top:10px;width:100%;border:0;border-radius:8px;padding:7px 0;background:#ffd23f;color:#0a0e1a;font:inherit;font-weight:800;cursor:pointer}' +
      '#kh-chip{border:1px solid rgba(255,210,63,.8);border-radius:999px;padding:4px 10px;background:rgba(10,14,26,.7);color:#ffd23f;font-size:12px;font-weight:800;letter-spacing:.06em;cursor:pointer;opacity:.75}' +
      '#kh-chip:hover{opacity:1}#kh-chip[hidden]{display:none}';
    document.head.appendChild(css);

    var box = document.createElement('div'); box.id = 'kh-box'; box.setAttribute('role', 'note');
    var h = document.createElement('h2'); h.textContent = 'KEYBOARD CONTROLS'; box.appendChild(h);
    var dl = document.createElement('dl');
    rows.forEach(function (r) {
      var dt = document.createElement('dt'); dt.textContent = r[0];
      var dd = document.createElement('dd'); dd.textContent = r[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
    box.appendChild(dl);
    var ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Got it'; ok.tabIndex = -1; box.appendChild(ok);
    var chip = document.createElement('button'); chip.id = 'kh-chip'; chip.type = 'button'; chip.tabIndex = -1; chip.textContent = '\u2328 KEYS'; chip.hidden = true;
    // games built on the shared kit keep their title text up the middle and right, so the box sits at the bottom there
    if (window.K && window.K.card) { box.className = 'bot'; chip.className = 'bot'; }
    document.body.appendChild(box); document.body.appendChild(chip);

    var timer = null;
    function hide() { clearTimeout(timer); box.classList.add('off'); chip.hidden = false; }
    function show(secs) { clearTimeout(timer); box.classList.remove('off'); chip.hidden = true; timer = setTimeout(hide, secs * 1000); }
    // clicks on the box must not reach the game underneath, and must not take the keyboard away from it
    [box, chip].forEach(function (el) {
      ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'mousedown' || ev === 'pointerdown') e.preventDefault(); });
      });
    });
    ok.addEventListener('click', hide);
    chip.addEventListener('click', function () { show(30); });
    // a finger on the screen means this is a touch device after all: get out of the way for good
    addEventListener('touchstart', function () { clearTimeout(timer); box.remove(); chip.remove(); }, { passive: true, once: true });
    show(20);
  }
  if (document.body) build(); else addEventListener('DOMContentLoaded', build);
})();
