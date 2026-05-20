var hexagons = []
var Matter = require('matter-js/src/module/main')
var preload = require('preload-img')
var vkey = require('vkey')

var RESTITUTION = 0.9
var OFFSET = 1

var KEYS = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', null],
  [null, 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
  [null, 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', '\'', null],
  [null, null, 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', null, null],
  [null, null, null, null, null, null, null, null, null, null, null, 'num-/', 'num-*', 'num--'],
  [null, null, null, null, null, null, null, null, null, null, 'num-7', 'num-8', 'num-9', 'num-+'],
  [null, null, null, null, null, null, null, null, null, null, 'num-4', 'num-5', 'num-6', null],
  [null, null, null, null, null, null, null, null, null, null, 'num-1', 'num-2', 'num-3', null],
  [null, null, null, null, null, null, null, null, null, null, null, 'num-0', null, 'num-.', null]
]

var WIDTH, HEIGHT, KEYS_X
var boundaries, engine, platform
var lastKeys = ''
var hexMode = false
var rainMode = false
var semiMode = false
var spinMode = false
var kaleidoMode = false
var kaleidoAngle = 0

// ============================================================
// AUDIO
// ============================================================

var F = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51
}

var KEY_NOTES = {
  'Z': F.C3, 'X': F.D3, 'C': F.E3, 'V': F.F3, 'B': F.G3, 'N': F.A3, 'M': F.B3,
  'A': F.C4, 'S': F.D4, 'D': F.E4, 'F': F.F4, 'G': F.G4, 'H': F.A4, 'J': F.B4, 'K': F.C5, 'L': F.D5,
  'Q': F.E5, 'W': F.F5, 'E': F.G5, 'R': F.A5, 'T': F.B5, 'Y': F.C6, 'U': F.D6, 'I': F.E6,
  '1': F.C4, '2': F.D4, '3': F.E4, '4': F.F4, '5': F.G4,
  '6': F.A4, '7': F.B4, '8': F.C5, '9': F.D5, '0': F.E5
}

// 反查：频率 -> 键名
var FREQ_TO_KEY = {}
Object.keys(KEY_NOTES).forEach(function (k) {
  if (!FREQ_TO_KEY[KEY_NOTES[k]]) FREQ_TO_KEY[KEY_NOTES[k]] = k
})

var audioCtx = null

function getAudioContext () {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  return audioCtx
}

function playMagicChime () {
  var ctx = getAudioContext()
  var now = ctx.currentTime
  ;[523, 659, 784, 1047, 1319].forEach(function (freq, i) {
    var osc = ctx.createOscillator()
    var g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    g.gain.setValueAtTime(0, now + i * 0.09)
    g.gain.linearRampToValueAtTime(0.28, now + i * 0.09 + 0.015)
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.9)
    osc.connect(g); g.connect(ctx.destination)
    osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.9)
  })
}

function playBlip () {
  var ctx = getAudioContext()
  var now = ctx.currentTime
  var osc = ctx.createOscillator()
  var g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(700, now)
  osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08)
  g.gain.setValueAtTime(0.25, now)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
  osc.connect(g); g.connect(ctx.destination)
  osc.start(now); osc.stop(now + 0.12)
}

function playSwoosh () {
  var ctx = getAudioContext()
  var now = ctx.currentTime
  var buf = ctx.createBuffer(1, ctx.sampleRate * 0.18, ctx.sampleRate)
  var data = buf.getChannelData(0)
  for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  var src = ctx.createBufferSource()
  src.buffer = buf
  var flt = ctx.createBiquadFilter()
  flt.type = 'bandpass'
  flt.frequency.setValueAtTime(3500, now)
  flt.frequency.exponentialRampToValueAtTime(180, now + 0.18)
  flt.Q.value = 1.5
  var g = ctx.createGain()
  g.gain.setValueAtTime(0.35, now)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
  src.connect(flt); flt.connect(g); g.connect(ctx.destination)
  src.start(now); src.stop(now + 0.18)
}

function playGameStart () {
  var ctx = getAudioContext()
  var now = ctx.currentTime
  ;[262, 330, 392, 523].forEach(function (freq, i) {
    var osc = ctx.createOscillator()
    var g = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    g.gain.setValueAtTime(0.15, now + i * 0.09)
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.18)
    osc.connect(g); g.connect(ctx.destination)
    osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.18)
  })
}

function playGameOver () {
  var ctx = getAudioContext()
  var now = ctx.currentTime
  ;[494, 392, 330, 262, 196].forEach(function (freq, i) {
    var osc = ctx.createOscillator()
    var g = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    g.gain.setValueAtTime(0.15, now + i * 0.11)
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.2)
    osc.connect(g); g.connect(ctx.destination)
    osc.start(now + i * 0.11); osc.stop(now + i * 0.11 + 0.2)
  })
}

function playNote (freq) {
  var ctx = getAudioContext()
  var now = ctx.currentTime
  var master = ctx.createGain()
  master.connect(ctx.destination)
  master.gain.setValueAtTime(0, now)
  master.gain.linearRampToValueAtTime(0.45, now + 0.006)
  master.gain.exponentialRampToValueAtTime(0.18, now + 0.12)
  master.gain.exponentialRampToValueAtTime(0.001, now + 1.4)
  var harmonics = [
    [1, 'triangle', 0.6],
    [2, 'sine', 0.25],
    [4, 'sine', 0.08]
  ]
  harmonics.forEach(function (h) {
    var osc = ctx.createOscillator()
    var g = ctx.createGain()
    osc.type = h[1]
    osc.frequency.value = freq * h[0]
    g.gain.value = h[2]
    osc.connect(g)
    g.connect(master)
    osc.start(now)
    osc.stop(now + 1.4)
  })
}

// ============================================================
// SOUND MODES  (Enter to cycle)
// ============================================================

var SONGS = [
  {
    name: 'Twinkle',
    notes: [
      F.C4, F.C4, F.G4, F.G4, F.A4, F.A4, F.G4,
      F.F4, F.F4, F.E4, F.E4, F.D4, F.D4, F.C4,
      F.G4, F.G4, F.F4, F.F4, F.E4, F.E4, F.D4,
      F.G4, F.G4, F.F4, F.F4, F.E4, F.E4, F.D4,
      F.C4, F.C4, F.G4, F.G4, F.A4, F.A4, F.G4,
      F.F4, F.F4, F.E4, F.E4, F.D4, F.D4, F.C4
    ]
  },
  {
    name: 'Birthday',
    notes: [
      F.C4, F.C4, F.D4, F.C4, F.F4, F.E4,
      F.C4, F.C4, F.D4, F.C4, F.G4, F.F4,
      F.C4, F.C4, F.C5, F.A4, F.F4, F.E4, F.D4,
      F.B4, F.B4, F.A4, F.F4, F.G4, F.F4
    ]
  },
  {
    name: 'OdeToJoy',
    notes: [
      F.E4, F.E4, F.F4, F.G4, F.G4, F.F4, F.E4, F.D4,
      F.C4, F.C4, F.D4, F.E4, F.E4, F.D4, F.D4,
      F.E4, F.E4, F.F4, F.G4, F.G4, F.F4, F.E4, F.D4,
      F.C4, F.C4, F.D4, F.E4, F.D4, F.C4, F.C4
    ]
  },
  {
    name: 'Jasmine',
    notes: [
      F.G4, F.A4, F.G4, F.E4,
      F.G4, F.A4, F.C5, F.A4,
      F.G4, F.E4, F.D4, F.E4, F.G4,
      F.E4, F.D4, F.C4,
      F.D4, F.E4, F.G4, F.A4,
      F.G4, F.E4, F.C4,
      F.D4, F.E4, F.G4, F.E4,
      F.D4, F.C4
    ]
  }
]

var SOUND_MODES = [
  { name: 'DEFAULT', type: 'default' },
  { name: 'NOTES', type: 'notes' }
]
SONGS.forEach(function (s) {
  SOUND_MODES.push({ name: s.name.toUpperCase(), type: 'song', song: s })
})

var soundModeIdx = 0
var songNoteIdx = 0

function switchSoundMode () {
  if (gameActive) return // 游戏中不切换
  soundModeIdx = (soundModeIdx + 1) % SOUND_MODES.length
  songNoteIdx = 0
  playBlip()
  updateModeDisplay()
}

// ============================================================
// COLOR THEMES  (Space to cycle)
// ============================================================

var THEMES = [
  { name: 'DEFAULT', bg: '#222',    hue: null },
  { name: 'RAINBOW', bg: '#111',    hue: 'rainbow' },
  { name: 'RED',     bg: '#1a0000', hue: -105 },
  { name: 'ORANGE',  bg: '#120800', hue: -75  },
  { name: 'YELLOW',  bg: '#141200', hue: -45  },
  { name: 'GREEN',   bg: '#001200', hue: 0    },
  { name: 'CYAN',    bg: '#001212', hue: 75   },
  { name: 'BLUE',    bg: '#00001a', hue: 135  },
  { name: 'PURPLE',  bg: '#0a0014', hue: 180  }
]

var RAINBOW_HUES = [-105, -75, -45, 0, 75, 135, 180]
var currentThemeIdx = 0
var imageCache = {}
var tintCache = {}

function preloadImages () {
  KEYS.forEach(function (row) {
    row.forEach(function (letter) {
      if (!letter) return
      var img = new Image()
      img.src = getImagePath(letter)
      imageCache[letter] = img
    })
  })
}

function getRainbowHue (key) {
  var idx = 0, count = 0
  KEYS.forEach(function (row) {
    row.forEach(function (k) {
      if (!k) return
      if (k === key) idx = count
      count++
    })
  })
  return RAINBOW_HUES[idx % RAINBOW_HUES.length]
}

function getThemeTexture (key) {
  var theme = THEMES[currentThemeIdx]
  if (theme.hue === null) return getImagePath(key)
  var hue = theme.hue === 'rainbow' ? getRainbowHue(key) : theme.hue
  var cacheKey = currentThemeIdx + '_' + key
  if (tintCache[cacheKey]) return tintCache[cacheKey]
  var img = imageCache[key]
  if (!img || !img.complete || !img.naturalWidth) return getImagePath(key)
  var canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  var ctx = canvas.getContext('2d')
  ctx.filter = 'hue-rotate(' + hue + 'deg)'
  ctx.drawImage(img, 0, 0)
  var dataURL = canvas.toDataURL('image/png')
  tintCache[cacheKey] = dataURL
  return dataURL
}

function switchTheme () {
  currentThemeIdx = (currentThemeIdx + 1) % THEMES.length
  var theme = THEMES[currentThemeIdx]
  if (engine) engine.render.options.background = theme.bg
  playSwoosh()
  updateModeDisplay()
}

// ============================================================
// MODE DISPLAY (左下角常驻)
// ============================================================

function updateModeDisplay () {
  var el = document.getElementById('mode-bar')
  if (!el) {
    el = document.createElement('div')
    el.id = 'mode-bar'
    el.style.cssText = [
      'position:fixed', 'top:10px', 'right:10px',
      'font-family:monospace', 'font-size:11px',
      'z-index:9999', 'pointer-events:none',
      'color:#555', 'text-align:right', 'line-height:1'
    ].join(';')
    document.body.appendChild(el)
  }
  if (gameActive) { el.style.display = 'none'; return }
  el.style.display = 'block'
  var modeName = SOUND_MODES[soundModeIdx].name
  var themeName = THEMES[currentThemeIdx].name
  el.innerHTML = modeName + ' <span style="color:#333">·</span> ' + themeName
}

// ============================================================
// GAME MODE  (G to toggle)
// ============================================================

var gameActive = false
var gameTargets = []
var gameScore = 0
var gameCombo = 0
var gameMisses = 0
var gameSpawnTimer = null
var GAME_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
var FALL_MS = 4000

function toggleGame () {
  if (gameActive) stopGame()
  else startGame()
}

function startGame () {
  gameActive = true
  gameScore = 0
  gameCombo = 0
  gameMisses = 0
  songNoteIdx = 0
  playGameStart()
  updateModeDisplay()
  updateGameUI()
  gameSpawnTimer = setInterval(spawnTarget, 1600)
  spawnTarget()
}

function stopGame () {
  gameActive = false
  clearInterval(gameSpawnTimer)
  gameSpawnTimer = null
  gameTargets.forEach(function (t) { t.hit = true })
  gameTargets = []
  var layer = document.getElementById('game-layer')
  if (layer) layer.innerHTML = ''
  document.getElementById('game-ui').style.display = 'none'
  playGameOver()
  updateModeDisplay()
}

function getGameLayer () {
  var layer = document.getElementById('game-layer')
  if (!layer) {
    layer = document.createElement('div')
    layer.id = 'game-layer'
    layer.style.cssText = [
      'position:fixed', 'top:0', 'left:0',
      'width:100%', 'height:100%',
      'pointer-events:none', 'z-index:500'
    ].join(';')
    document.body.appendChild(layer)
  }
  return layer
}

function spawnTarget () {
  if (!gameActive) return

  // 游戏模式始终按歌曲顺序弹奏：优先当前音效模式的歌，否则用第一首
  var mode = SOUND_MODES[soundModeIdx]
  var song = (mode.type === 'song') ? mode.song : SONGS[0]
  var freq = song.notes[songNoteIdx % song.notes.length]
  var key = FREQ_TO_KEY[freq] || GAME_KEYS[Math.floor(Math.random() * GAME_KEYS.length)]
  songNoteIdx++

  var layer = getGameLayer()
  var theme = THEMES[currentThemeIdx]
  var hue = (theme.hue === null || theme.hue === 'rainbow') ? 0 : theme.hue
  var glowColor = 'hsl(' + (105 + hue) + ',100%,55%)'

  var el = document.createElement('div')
  var xPct = 5 + Math.random() * 85
  el.style.cssText = [
    'position:absolute',
    'left:' + xPct + '%',
    'top:-64px',
    'width:60px', 'height:60px',
    'margin-left:-30px',
    'line-height:60px',
    'text-align:center',
    'font-size:26px',
    'font-family:monospace',
    'font-weight:bold',
    'color:#fff',
    'border:2px solid ' + glowColor,
    'border-radius:50%',
    'box-shadow:0 0 14px ' + glowColor + ',inset 0 0 8px rgba(255,255,255,0.1)',
    'background:rgba(0,0,0,0.5)',
    'transition:top ' + FALL_MS + 'ms linear,opacity 0.15s',
    'pointer-events:none'
  ].join(';')
  el.textContent = key
  layer.appendChild(el)

  var target = { key: key, el: el, hit: false, freq: freq }
  gameTargets.push(target)

  // 启动下落动画
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      el.style.top = (HEIGHT + 70) + 'px'
    })
  })

  // 到底部自动判定为 miss
  setTimeout(function () {
    if (!target.hit) missTarget(target)
  }, FALL_MS + 200)
}

function hitTarget (target) {
  target.hit = true
  gameTargets = gameTargets.filter(function (t) { return t !== target })
  gameScore += 10 + gameCombo
  gameCombo++

  // 命中特效
  target.el.style.transition = 'transform 0.15s ease-out, opacity 0.15s'
  target.el.style.transform = 'scale(1.6)'
  target.el.style.opacity = '0'
  target.el.style.boxShadow = '0 0 30px #FFD700'
  target.el.style.borderColor = '#FFD700'
  setTimeout(function () { target.el.remove() }, 200)

  // 播放该字符对应的歌曲音符
  playNote(target.freq)

  updateGameUI()
}

function missTarget (target) {
  if (target.hit || !gameActive) return
  target.hit = true
  gameTargets = gameTargets.filter(function (t) { return t !== target })
  gameMisses++
  gameCombo = 0
  target.el.style.opacity = '0'
  setTimeout(function () { target.el.remove() }, 300)
  updateGameUI()
}

function updateGameUI () {
  if (!gameActive) return
  var el = document.getElementById('game-ui')
  el.style.display = 'block'
  el.innerHTML = [
    'SCORE  ' + gameScore,
    'COMBO  x' + gameCombo,
    'MISS   ' + gameMisses,
    '',
    '[TAB] STOP'
  ].join('<br>')
}

// ============================================================
// ENGINE & RESIZE
// ============================================================

function onResize () {
  WIDTH = Math.max(document.documentElement.clientWidth, window.innerWidth || 0)
  HEIGHT = Math.max(document.documentElement.clientHeight, window.innerHeight || 0)

  KEYS_X = {}
  KEYS.forEach(function (row) {
    row.forEach(function (letter, i) {
      if (!letter) return
      KEYS_X[letter] = ((i / row.length) + (0.5 / row.length)) * WIDTH
      preload(getImagePath(letter))
    })
  })

  var $canvas = document.querySelector('.content canvas')
  if ($canvas) {
    $canvas.width = WIDTH
    $canvas.height = HEIGHT
  }
  if (kaleidoCanvas) {
    kaleidoCanvas.width = WIDTH
    kaleidoCanvas.height = HEIGHT
  }

  if (!engine) engine = createEngine()

  if (boundaries) Matter.World.remove(engine.world, boundaries)
  boundaries = generateBoundaries()
  platform = boundaries[2]
  Matter.World.add(engine.world, boundaries)
}

onResize()
window.addEventListener('resize', onResize)
preloadImages()

function createEngine () {
  var eng = Matter.Engine.create(document.querySelector('.content'), {
    render: {
      options: {
        width: WIDTH,
        height: HEIGHT,
        background: '#222'
      }
    }
  })
  eng.render.options.wireframes = false
  eng.enableSleeping = true
  return eng
}

function generateBoundaries () {
  return [
    Matter.Bodies.rectangle(WIDTH / 4, HEIGHT + 30, WIDTH / 2, OFFSET, {
      angle: -0.1, isStatic: true, friction: 0.001,
      render: { visible: false }
    }),
    Matter.Bodies.rectangle((WIDTH / 4) * 3, HEIGHT + 30, WIDTH / 2, OFFSET, {
      angle: 0.1, isStatic: true, friction: 0.001,
      render: { visible: false }
    }),
    Matter.Bodies.rectangle(WIDTH / 2, HEIGHT + 400, WIDTH * 4, OFFSET, {
      isStatic: true, friction: 1,
      render: { visible: false }
    })
  ]
}

Matter.Engine.run(engine)

// ============================================================
// KEY HANDLER
// ============================================================

window.addEventListener('keydown', function (e) {
  var code = e.keyCode || e.which

  // Enter => 切换音效模式
  if (code === 13 || e.key === 'Enter') {
    e.preventDefault()
    switchSoundMode()
    return
  }

  // Space => 切换颜色
  if (code === 32) {
    e.preventDefault()
    switchTheme()
    return
  }

  // Tab => 开/关游戏
  if (code === 9) {
    e.preventDefault()
    toggleGame()
    return
  }

  // Escape => 停止游戏
  if (code === 27) {
    if (gameActive) stopGame()
    return
  }

  var key = vkey[code]
  if (key == null) return
  key = key.replace(/</g, '').replace(/>/g, '')
  if (!(key in KEYS_X)) return

  if (gameActive) {
    // 游戏模式：检查是否命中目标
    var hit = false
    for (var i = 0; i < gameTargets.length; i++) {
      if (!gameTargets[i].hit && gameTargets[i].key === key) {
        hitTarget(gameTargets[i])
        hit = true
        break
      }
    }
    // 命中或未命中都弹出字母
    addLetter(key, KEYS_X[key], HEIGHT - 30)
    if (!hit) {
      // 错误按键视觉提示
      showMissFlash()
    }
    return
  }

  addLetter(key, KEYS_X[key], HEIGHT - 30)
})

function showMissFlash () {
  var el = document.getElementById('miss-flash')
  if (!el) {
    el = document.createElement('div')
    el.id = 'miss-flash'
    el.style.cssText = [
      'position:fixed', 'top:0', 'left:0',
      'width:100%', 'height:100%',
      'background:rgba(255,0,0,0.12)',
      'pointer-events:none', 'z-index:400',
      'transition:opacity 0.3s'
    ].join(';')
    document.body.appendChild(el)
  }
  el.style.opacity = '1'
  clearTimeout(el._t)
  el._t = setTimeout(function () { el.style.opacity = '0' }, 300)
}

// ============================================================
// ADD LETTER (physics)
// ============================================================

function addLetter (key, x, y) {
  var mode = SOUND_MODES[soundModeIdx]
  if (mode.type === 'notes' && KEY_NOTES[key]) {
    playNote(KEY_NOTES[key])
  } else if (mode.type === 'song' && !gameActive) {
    // 非游戏状态下乐曲模式按顺序播放
    var notes = mode.song.notes
    playNote(notes[songNoteIdx % notes.length])
    songNoteIdx++
  } else if (mode.type === 'default') {
    if (rainMode) playSound('type-drip')
    else playSound('type')
  }

  if (fireworkMode) spawnFirework(x, y)

  hideHelp()

  var body
  if (hexMode) {
    body = Matter.Bodies.polygon(x, y, 6, 105, {
      restitution: RESTITUTION, friction: 0.001, mass: 3.5,
      render: { sprite: { texture: randomHex() } }
    })
  } else {
    body = Matter.Bodies.circle(x, y, 30, {
      restitution: RESTITUTION, friction: 0.001,
      render: { sprite: { texture: semiMode ? '/img/;.png' : getThemeTexture(key) } }
    })
  }

  var vector = {
    x: (Math.floor((Date.now() / 200) % 10) / 200) - 0.025,
    y: -1 * (HEIGHT / 3200)
  }
  if (rainMode) {
    vector = { x: 0, y: 0 }
    Matter.Body.setPosition(body, { x: body.position.x, y: -30 })
  }
  Matter.Body.applyForce(body, body.position, vector)
  if (spinMode) {
    Matter.Body.setAngularVelocity(body, (Math.random() / 2) * (Math.random() < 0.5 ? -1 : 1))
  }
  Matter.World.add(engine.world, [body])
  secretWords(key)
}

Matter.Events.on(engine, 'collisionStart', function (e) {
  e.pairs.forEach(function (pair) {
    if (pair.bodyA === platform) Matter.World.remove(engine.world, [pair.bodyB])
    if (pair.bodyB === platform) Matter.World.remove(engine.world, [pair.bodyA])
  })
})

// ============================================================
// HELPERS
// ============================================================
// FIREWORKS
// ============================================================

var fireworkMode = false
var fwCanvas = null
var fwCtx = null
var fwParticles = []
var fwAnimating = false
var FW_COLORS = ['#FF4757', '#FFD700', '#2ED573', '#1E90FF', '#FF6EB4', '#FF8C00', '#A29BFE', '#00CEC9']

function getFwCanvas () {
  if (!fwCanvas) {
    fwCanvas = document.createElement('canvas')
    fwCanvas.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;z-index:200'
    fwCanvas.width = WIDTH
    fwCanvas.height = HEIGHT
    document.body.appendChild(fwCanvas)
  }
  fwCtx = fwCanvas.getContext('2d')
  return fwCanvas
}

function spawnFirework (x, y) {
  getFwCanvas()
  var count = 36
  for (var i = 0; i < count; i++) {
    var angle = (Math.PI * 2 / count) * i
    var speed = 4 + Math.random() * 6
    var color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)]
    fwParticles.push({
      x: x, y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 5,
      color: color,
      trail: [],
      size: 3 + Math.random() * 2,
      life: 1.0,
      decay: 0.018 + Math.random() * 0.012
    })
  }
  if (!fwAnimating) animateFireworks()
}

function animateFireworks () {
  fwAnimating = true
  fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height)
  fwParticles = fwParticles.filter(function (p) { return p.life > 0 })
  fwParticles.forEach(function (p) {
    p.trail.push({ x: p.x, y: p.y, life: p.life })
    if (p.trail.length > 6) p.trail.shift()
    p.x += p.vx
    p.y += p.vy
    p.vy += 0.25
    p.vx *= 0.97
    p.life -= p.decay
    // 尾迹
    p.trail.forEach(function (t, i) {
      fwCtx.beginPath()
      fwCtx.arc(t.x, t.y, p.size * (i / p.trail.length) * 0.6, 0, Math.PI * 2)
      fwCtx.fillStyle = p.color
      fwCtx.globalAlpha = t.life * (i / p.trail.length) * 0.4
      fwCtx.fill()
    })
    // 粒子本体
    fwCtx.beginPath()
    fwCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    fwCtx.fillStyle = p.color
    fwCtx.globalAlpha = p.life
    fwCtx.fill()
  })
  fwCtx.globalAlpha = 1
  if (fwParticles.length > 0) {
    requestAnimationFrame(animateFireworks)
  } else {
    fwAnimating = false
    fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height)
  }
}

// ============================================================
// KALEIDOSCOPE  (secret: MUZHAO)
// ============================================================

var kaleidoCanvas = null
var kaleidoCtx = null
var kaleidoAnimId = null

function startKaleido () {
  if (!kaleidoCanvas) {
    kaleidoCanvas = document.createElement('canvas')
    kaleidoCanvas.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;z-index:50'
    document.body.appendChild(kaleidoCanvas)
  }
  kaleidoCanvas.width = WIDTH
  kaleidoCanvas.height = HEIGHT
  kaleidoCanvas.style.display = 'block'
  kaleidoCtx = kaleidoCanvas.getContext('2d')
  if (!kaleidoAnimId) kaleidoLoop()
}

function stopKaleido () {
  if (kaleidoAnimId) { cancelAnimationFrame(kaleidoAnimId); kaleidoAnimId = null }
  if (kaleidoCtx) kaleidoCtx.clearRect(0, 0, WIDTH, HEIGHT)
  if (kaleidoCanvas) kaleidoCanvas.style.display = 'none'
}

function kaleidoLoop () {
  kaleidoAnimId = requestAnimationFrame(kaleidoLoop)
  var src = document.querySelector('.content canvas')
  if (!src) return

  var ctx = kaleidoCtx
  var w = WIDTH, h = HEIGHT
  var cx = w / 2, cy = h / 2
  var N = 8
  var seg = (Math.PI * 2) / N
  var r = Math.sqrt(cx * cx + cy * cy)

  kaleidoAngle += 0.004

  ctx.clearRect(0, 0, w, h)

  function drawSegs (alpha, blurPx, composite) {
    ctx.globalCompositeOperation = composite || 'source-over'
    for (var i = 0; i < N; i++) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(kaleidoAngle + i * seg)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, r, -seg / 2, seg / 2)
      ctx.closePath()
      ctx.clip()
      if (i % 2 === 1) ctx.scale(-1, 1)
      if (blurPx) ctx.filter = 'blur(' + blurPx + 'px)'
      ctx.globalAlpha = alpha
      ctx.drawImage(src, -cx, -cy)
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.filter = 'none'
  }

  // 基础层
  drawSegs(1, 0)
  // 发光层（screen 叠加 + 模糊）
  drawSegs(0.35, 8, 'screen')

  // 暗角
  var vg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.28, cx, cy, Math.max(w, h) * 0.78)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(0,0,0,0.65)')
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, w, h)

  // 中心光晕
  var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 50)
  cg.addColorStop(0, 'rgba(255,255,255,0.55)')
  cg.addColorStop(0.4, 'rgba(255,255,255,0.08)')
  cg.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = cg
  ctx.fillRect(cx - 50, cy - 50, 100, 100)
}

// ============================================================

function getImagePath (key) {
  if (key.indexOf('num-') === 0) key = key.substring(4)
  if (key === '*') key = 'star'
  if (key === '+') key = 'plus'
  if (key === '.') key = 'dot'
  if (key === '/') key = 'slash'
  if (key === '\\') key = 'backslash'
  return '/img/' + key + '.png'
}

function playSound (name) {
  var s = document.getElementById(name)
  s.currentTime = 0
  s.play()
}

function stopSound (name) {
  document.getElementById(name).pause()
}

var helpHidden = false
var $help = document.querySelector('.help')
function hideHelp () {
  if (helpHidden) return
  helpHidden = true
  $help.style.display = 'none'
}

document.body.addEventListener('touchstart', function (e) {
  var touchActive = true
  addTouchLetter(e)
  var interval = setInterval(function () {
    if (touchActive) addTouchLetter(e)
    else clearInterval(interval)
  }, 100)
  document.body.addEventListener('touchend', function () {
    touchActive = false
  }, { once: true })
})

function addTouchLetter (e) {
  var keys = Object.keys(KEYS_X)
  var key = keys[Math.floor(Math.random() * keys.length)]
  addLetter(key, e.touches[0].screenX, e.touches[0].screenY)
}

document.body.addEventListener('touchmove', function (e) { e.preventDefault() })

function clearAudioModes () {
  if (semiMode) { semiMode = false; stopSound('trololo') }
  if (fireworkMode) {
    fireworkMode = false
    stopSound('firework')
    fwParticles = []
    if (fwCtx) fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height)
  }
}

function secretWords (key) {
  lastKeys = lastKeys.slice(-5) + key
  var last4 = lastKeys.slice(-4)
  if (lastKeys === 'FEROSS') { spinMode = !spinMode; if (spinMode) playSound('spin') }
  else if (lastKeys === 'MUZHAO') {
    kaleidoMode = !kaleidoMode
    kaleidoMode ? startKaleido() : stopKaleido()
    playMagicChime()
  }
  else if (lastKeys === 'HEXBIN') {
    hexMode = !hexMode
    if (hexMode) { clearAudioModes(); playSound('hexbin') }
  }
  else if (last4 === 'RAIN') { rainMode = !rainMode; if (rainMode) playSound('rain') }
  else if (last4 === 'FIRE') {
    var nextFire = !fireworkMode
    clearAudioModes()
    fireworkMode = nextFire
    if (fireworkMode) { soundModeIdx = 0; songNoteIdx = 0; updateModeDisplay(); playSound('firework') }
  }
  else if (last4 === 'SEMI' || last4 === 'FLET') {
    var nextSemi = !semiMode
    clearAudioModes()
    semiMode = nextSemi; hexMode = false
    if (semiMode) { soundModeIdx = 0; songNoteIdx = 0; updateModeDisplay(); playSound('trololo') }
  }
}

function generateHexTextures () {
  var colors = [
    ['#FF4757', '#c0392b'], ['#FFD700', '#e67e22'], ['#2ED573', '#27ae60'],
    ['#1E90FF', '#2980b9'], ['#FF6EB4', '#c0392b'], ['#FF8C00', '#d35400'],
    ['#A29BFE', '#6c5ce7'], ['#00CEC9', '#00b894'], ['#ECCC68', '#f39c12'],
    ['#7BED9F', '#2ecc71'], ['#70A1FF', '#3498db'], ['#FF6348', '#e74c3c']
  ]
  var size = 210
  var cx = size / 2, cy = size / 2, r = 95
  return colors.map(function (pair) {
    var canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    var ctx = canvas.getContext('2d')
    ctx.beginPath()
    for (var i = 0; i < 6; i++) {
      var angle = (Math.PI / 3) * i - Math.PI / 6
      var x = cx + r * Math.cos(angle)
      var y = cy + r * Math.sin(angle)
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.closePath()
    var grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, r)
    grad.addColorStop(0, pair[0])
    grad.addColorStop(1, pair[1])
    ctx.fillStyle = grad
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'
    ctx.lineWidth = 4
    ctx.stroke()
    return canvas.toDataURL('image/png')
  })
}

function randomHex () {
  return hexagons[Math.floor(Math.random() * hexagons.length)]
}

// 初始化
hexagons = generateHexTextures()
updateModeDisplay()
