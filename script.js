const canvas = document.querySelector('#board');
const ctx = canvas.getContext('2d');
const backgroundCanvas = document.querySelector('#background-layer');
const backgroundCtx = backgroundCanvas.getContext('2d');
const scoreLabel = document.querySelector('#score');
const timerLabel = document.querySelector('#timer');
const game = document.querySelector('#game');
const finalScore = document.querySelector('#final-score');
const resultMessage = document.querySelector('#result-message');
const replayButton = document.querySelector('#replay');
const feedback = document.querySelector('#feedback');
const celebration = document.querySelector('#celebration');
const soundtrack = document.querySelector('#soundtrack');
const pauseButton = document.querySelector('#pause-button');
const startButton = document.querySelector('#start-button');
const settingsButton = document.querySelector('#settings');
const settingsPanel = document.querySelector('#settings-panel');
const closeSettingsButton = document.querySelector('#close-settings');
const vibrationToggle = document.querySelector('#vibration-toggle');
const settingsState = document.querySelector('#settings-state');
const phoneSound = new Audio('ayayay-barbie-phone.mp3');
const glassSound = new Audio('glass-shattering.mp3');
const missSound = new Audio('enrique.mp3');
const vibrationSound = new Audio('vibrate.mp3');
phoneSound.preload = 'auto';
glassSound.preload = 'auto';
missSound.preload = 'auto';
vibrationSound.preload = 'auto';
phoneSound.volume = 1;
glassSound.volume = 1;
missSound.volume = 1;
vibrationSound.volume = 1;
let phoneSoundStopper;
let missAudioContext;
let vibrationEnabled = true;

soundtrack.volume = 0.35;
const startSoundtrack = () => {
  if (!soundtrack.paused) return;
  soundtrack.play().catch(() => {
    // Browsers can reject playback until a later user interaction.
  });
};

const stopPhoneSound = () => {
  clearTimeout(phoneSoundStopper);
  phoneSound.pause();
  phoneSound.currentTime = 0;
};

const playPhoneSound = () => {
  stopPhoneSound();
  phoneSound.play().catch(() => {
    // Sound effects may be blocked until the player has interacted once.
  });
  phoneSoundStopper = setTimeout(stopPhoneSound, 2000);
};

const playGlassSound = () => {
  glassSound.pause();
  glassSound.currentTime = 0;
  glassSound.play().catch(() => {
    // The click normally authorizes playback in the browser.
  });
};

const playMissSound = () => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (AudioContextClass && !missAudioContext) {
    try {
      missAudioContext = new AudioContextClass();
      const source = missAudioContext.createMediaElementSource(missSound);
      const gain = missAudioContext.createGain();
      gain.gain.value = 3;
      source.connect(gain).connect(missAudioContext.destination);
    } catch {
      missAudioContext = null;
    }
  }
  if (missAudioContext?.state === 'suspended') missAudioContext.resume();
  missSound.pause();
  missSound.currentTime = 0;
  missSound.play().catch(() => {
    // The click normally authorizes playback in the browser.
  });
};

const stopVibrationSound = () => {
  vibrationSound.pause();
  vibrationSound.currentTime = 0;
};

const playVibrationSound = () => {
  if (!vibrationEnabled) return;
  stopVibrationSound();
  vibrationSound.play().catch(() => {
    // The Start Game click authorizes playback in the browser.
  });
};

const background = new Image();
const desktopBackground = new Image();
const phoneSource = new Image();
const incomingCall = new Image();
background.src = 'wooden-background-portrait.jpg';
desktopBackground.src = 'wooden-background-screen.jpg';
phoneSource.src = 'black-screen.jpg';
incomingCall.src = 'incoming-call.png';

let activePhone = -1;
let flashUntil = 0;
let score = 0;
let phoneRects = [];
let timeLeft = 30;
let ended = false;
let paused = false;
let gameStarted = false;
let gameStartTime = 0;
let callTimer;
let brokenGlassPhone = -1;
let brokenGlassUntil = 0;
let brokenGlassTimer;

function drawBrokenGlass(rect) {
  const screenX = rect.x + rect.width * 0.115;
  const screenY = rect.y + rect.height * 0.04;
  const screenW = rect.width * 0.77;
  const screenH = rect.height * 0.92;
  const center = [screenX + screenW * 0.5, screenY + screenH * 0.44];
  const cracks = [
    [[0.5, 0.44], [0.42, 0.34], [0.34, 0.24], [0.27, 0.1]],
    [[0.5, 0.44], [0.6, 0.34], [0.72, 0.27], [0.84, 0.12]],
    [[0.5, 0.44], [0.65, 0.45], [0.8, 0.42], [0.98, 0.35]],
    [[0.5, 0.44], [0.57, 0.56], [0.68, 0.7], [0.8, 0.9]],
    [[0.5, 0.44], [0.4, 0.55], [0.3, 0.68], [0.18, 0.9]],
    [[0.5, 0.44], [0.34, 0.45], [0.19, 0.5], [0.02, 0.46]],
    [[0.42, 0.34], [0.4, 0.22], [0.44, 0.04]],
    [[0.6, 0.34], [0.64, 0.2], [0.59, 0.03]],
    [[0.65, 0.45], [0.76, 0.55], [0.92, 0.58]],
  ];

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(screenX, screenY, screenW, screenH, rect.width * 0.09);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(screenX, screenY, screenW, screenH);

  // Draw a dark edge under each crack so it remains visible on the black screen.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, rect.width * 0.014);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
  cracks.forEach(crack => {
    ctx.beginPath();
    crack.forEach(([x, y], index) => {
      const pointX = screenX + screenW * x;
      const pointY = screenY + screenH * y;
      if (index === 0) ctx.moveTo(pointX, pointY);
      else ctx.lineTo(pointX, pointY);
    });
    ctx.stroke();
  });

  ctx.lineWidth = Math.max(1, rect.width * 0.005);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  cracks.forEach(crack => {
    ctx.beginPath();
    crack.forEach(([x, y], index) => {
      const pointX = screenX + screenW * x;
      const pointY = screenY + screenH * y;
      if (index === 0) ctx.moveTo(pointX, pointY);
      else ctx.lineTo(pointX, pointY);
    });
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.arc(center[0], center[1], Math.max(2, rect.width * 0.025), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();
  ctx.restore();
}

function draw() {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  backgroundCanvas.width = width * dpr;
  backgroundCanvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  backgroundCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  backgroundCtx.clearRect(0, 0, width, height);

  // Use the wide texture on desktop, while keeping the portrait texture on phones.
  const backgroundImage = width > height ? desktopBackground : background;
  const scale = Math.max(width / backgroundImage.width, height / backgroundImage.height);
  const bgW = backgroundImage.width * scale;
  const bgH = backgroundImage.height * scale;
  backgroundCtx.drawImage(backgroundImage, (width - bgW) / 2, (height - bgH) / 2, bgW, bgH);

  // Work from a temporary canvas so the reference image's white background is transparent.
  const source = document.createElement('canvas');
  source.width = phoneSource.naturalWidth;
  source.height = phoneSource.naturalHeight;
  const sourceCtx = source.getContext('2d');
  sourceCtx.drawImage(phoneSource, 0, 0);
  const pixels = sourceCtx.getImageData(0, 0, source.width, source.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2];
    if (r > 238 && g > 238 && b > 238) pixels.data[i + 3] = 0;
  }
  sourceCtx.putImageData(pixels, 0, 0);

  const columns = 3;
  const rows = 3;
  // Keep a dedicated header area for the future title and scoreboard.
  const headerSpace = Math.max(100, Math.min(height * 0.18, 170));
  const bottomPadding = Math.max(22, height * 0.035);
  const sidePadding = Math.max(18, Math.min(width * 0.05, 96));
  const minimumGap = Math.max(16, Math.min(width * 0.03, 72));
  const rowGap = Math.max(22, Math.min(height * 0.065, 68));
  const aspect = source.height / source.width;
  const widthLimited = (width - sidePadding * 2 - minimumGap * (columns - 1)) / columns;
  const heightLimited = (height - headerSpace - bottomPadding - rowGap * (rows - 1)) / (rows * aspect);
  const phoneWidth = Math.min(widthLimited, heightLimited);
  const phoneHeight = phoneWidth * aspect;
  // On wide screens the rows are vertically constrained, so use most of the
  // unused horizontal room as column spacing without stretching it edge to edge.
  const availableGap = (width - sidePadding * 2 - phoneWidth * columns) / (columns - 1);
  const gap = Math.max(minimumGap, availableGap * 0.9);
  const gridWidth = phoneWidth * columns + gap * (columns - 1);
  const gridLeft = (width - gridWidth) / 2;
  const gridHeight = phoneHeight * rows + rowGap * (rows - 1);
  const topSpace = height - bottomPadding - gridHeight + Math.min(18, bottomPadding - 4);
  phoneRects = [];

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      const x = gridLeft + column * (phoneWidth + gap);
      const y = topSpace + row * (phoneHeight + rowGap);
      phoneRects.push({ x, y, width: phoneWidth, height: phoneHeight });
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = phoneWidth * 0.045;
      ctx.shadowOffsetY = phoneWidth * 0.018;
      ctx.drawImage(source, x, y, phoneWidth, phoneHeight);
      ctx.restore();
      if (index === activePhone && performance.now() < flashUntil) {
        // Fit the call UI inside the phone display, leaving the bezel visible.
        const screenX = x + phoneWidth * 0.115;
        const screenY = y + phoneHeight * 0.04;
        const screenW = phoneWidth * 0.77;
        const screenH = phoneHeight * 0.92;
        const imageCropX = incomingCall.naturalWidth * 0.165;
        const imageCropW = incomingCall.naturalWidth * 0.67;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(screenX, screenY, screenW, screenH, phoneWidth * 0.09);
        ctx.clip();
        ctx.fillStyle = '#080808';
        ctx.fillRect(screenX, screenY, screenW, screenH);
        ctx.drawImage(incomingCall, imageCropX, 0, imageCropW, incomingCall.naturalHeight,
          screenX, screenY, screenW, screenH);
        ctx.restore();
      }
      if (index === brokenGlassPhone && performance.now() < brokenGlassUntil) {
        drawBrokenGlass({ x, y, width: phoneWidth, height: phoneHeight });
      }
    }
  }
}

canvas.addEventListener('click', event => {
  if (paused) return;
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * canvas.clientWidth / bounds.width;
  const y = (event.clientY - bounds.top) * canvas.clientHeight / bounds.height;
  const clicked = phoneRects.findIndex(rect =>
    x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height
  );
  if (clicked === -1) return;
  const hit = clicked === activePhone && performance.now() < flashUntil;
  stopPhoneSound();
  if (hit) playGlassSound();
  else playMissSound();
  brokenGlassPhone = clicked;
  brokenGlassUntil = performance.now() + 220;
  clearTimeout(brokenGlassTimer);
  brokenGlassTimer = setTimeout(() => {
    brokenGlassPhone = -1;
    brokenGlassUntil = 0;
    draw();
  }, 220);
  draw();
  const change = hit ? 1 : -1;
  score += change;
  scoreLabel.textContent = `Score: ${score}`;
  feedback.textContent = change > 0 ? '+1' : '-1';
  feedback.style.left = `${x}px`;
  feedback.style.top = `${y}px`;
  feedback.className = '';
  void feedback.offsetWidth;
  feedback.className = change > 0 ? 'plus' : 'minus';
  setTimeout(() => { feedback.className = ''; }, 1000);
});

Promise.all([
  new Promise(resolve => background.onload = resolve),
  new Promise(resolve => desktopBackground.onload = resolve),
  new Promise(resolve => phoneSource.onload = resolve),
  new Promise(resolve => incomingCall.onload = resolve),
]).then(() => {
  draw();
  const triggerCall = () => {
    if (paused) {
      callTimer = setTimeout(triggerCall, 100);
      return;
    }
    if (timeLeft <= 0 || ended) {
      activePhone = -1;
      flashUntil = 0;
      stopPhoneSound();
      draw();
      return;
    }
  activePhone = Math.floor(Math.random() * 9);
  flashUntil = performance.now() + 950;
  playPhoneSound();
    playVibrationSound();
    draw();
    setTimeout(draw, 1000);
    // Wait for the current phone to disappear before starting the cooldown.
    const speedLevel = Math.floor((performance.now() - gameStartTime) / 10000);
    const finalRound = timeLeft <= 10;
    const baseDelay = finalRound ? 60 : Math.max(250, 1000 * Math.pow(0.6, speedLevel));
    const cooldown = finalRound ? Math.random() * 40 : Math.random() * Math.max(100, baseDelay * 0.8);
    callTimer = setTimeout(triggerCall, baseDelay + cooldown);
  };
  let countdown;
  const startGame = () => {
    if (gameStarted) return;
    gameStarted = true;
    gameStartTime = performance.now();
    game.classList.add('started');
    startSoundtrack();
    triggerCall();
    countdown = setInterval(() => {
    if (paused) return;
    if (timeLeft > 0) timeLeft -= 1;
    timerLabel.textContent = `Time: ${timeLeft}`;
    if (timeLeft === 0) {
      clearInterval(countdown);
      ended = true;
      activePhone = -1;
      flashUntil = 0;
      stopPhoneSound();
      stopVibrationSound();
      finalScore.textContent = `Score: ${score}`;
      const messages = score <= -10
        ? ['Your phone is filing a restraining order.', 'Impressive. Every call was a trap.', 'The scammers are sending you a thank-you card.']
        : score < 0
          ? ['A few calls got through. Oops.', 'Your scam radar needs a software update.', 'Not terrible… not great either.']
          : score === 0
            ? ['Perfectly balanced. Suspiciously so.', 'Zero points. Zero regrets?', 'The phones remain unconvinced.']
            : score < 10
              ? ['Nice work. Your instincts are waking up.', 'The scammers are getting nervous.', 'A respectable scam-stopping streak!']
              : ['Absolutely scamless behavior.', 'The scammers fear your tapping finger.', 'You are officially bad news for fraudsters.'];
      resultMessage.textContent = messages[Math.floor(Math.random() * messages.length)];
      if (score > 0) {
        for (let i = 0; i < 45; i++) {
          const piece = document.createElement('i');
          piece.className = 'confetti';
          piece.style.left = `${Math.random() * 100}%`;
          piece.style.background = ['#f94144', '#f9c74f', '#43aa8b', '#577590', '#f3722c'][i % 5];
          piece.style.animationDelay = `${Math.random() * .8}s`;
          piece.style.transform = `rotate(${Math.random() * 180}deg)`;
          celebration.appendChild(piece);
        }
      } else {
        const sad = document.createElement('div');
        sad.id = 'sad-emoji';
        sad.textContent = '😞';
        celebration.appendChild(sad);
      }
      game.classList.add('ended');
      draw();
    }
    }, 1000);
  };
  startButton.addEventListener('click', startGame);
});

replayButton.addEventListener('click', () => window.location.reload());

pauseButton.addEventListener('click', () => {
  if (ended) return;
  paused = !paused;
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
  game.classList.toggle('paused', paused);
  if (paused) {
    stopPhoneSound();
    stopVibrationSound();
    soundtrack.pause();
  } else {
    startSoundtrack();
    draw();
  }
});

settingsButton.addEventListener('click', () => {
  game.classList.add('settings-open');
});

closeSettingsButton.addEventListener('click', () => {
  game.classList.remove('settings-open');
});

vibrationToggle.addEventListener('click', () => {
  vibrationEnabled = !vibrationEnabled;
  vibrationToggle.classList.toggle('enabled', vibrationEnabled);
  vibrationToggle.setAttribute('aria-pressed', String(vibrationEnabled));
  settingsState.textContent = vibrationEnabled ? 'On' : 'Off';
  if (!vibrationEnabled) stopVibrationSound();
});

window.addEventListener('resize', draw);
