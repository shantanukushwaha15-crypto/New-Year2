const canvas = document.getElementById("fireworks");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const hint = document.getElementById("hint");
const letters = [...document.querySelectorAll("#message span")];

let particles = [];
let rockets = [];
let letterIndex = 0;
let running = false;
let audioContext;
let animationFrame;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;

  canvas.width = Math.round(rect.width * pixelRatio);
  canvas.height = Math.round(rect.height * pixelRatio);
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function launchRocket() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const margin = Math.min(40, width / 4);

  rockets.push({
    x: margin + Math.random() * Math.max(1, width - margin * 2),
    y: height + 5,
    targetY: 35 + Math.random() * height * 0.43,
    speed: 3.2 + Math.random() * 1.5,
    trail: [],
    color: `hsl(${Math.random() * 360}, 100%, 65%)`
  });
}

function playBoom() {
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(110, now);
  oscillator.frequency.exponentialRampToValueAtTime(25, now + 0.45);

  gain.gain.setValueAtTime(0.45, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.45);
}

function explode(x, y, color) {
  for (let i = 0; i < 75; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 4;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 65,
      maxLife: 65,
      color
    });
  }

  if (letterIndex < letters.length) {
    letters[letterIndex].classList.add("show");
    letterIndex += 1;
  }

  playBoom();
}

function updateAndDraw() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctx.clearRect(0, 0, width, height);

  // Move rockets and draw their glowing trails.
  for (let i = rockets.length - 1; i >= 0; i--) {
    const rocket = rockets[i];
    rocket.trail.push({ x: rocket.x, y: rocket.y });

    if (rocket.trail.length > 10) rocket.trail.shift();
    rocket.y -= rocket.speed;

    rocket.trail.forEach((point, trailIndex) => {
      ctx.globalAlpha = (trailIndex + 1) / rocket.trail.length;
      ctx.fillStyle = rocket.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 14;
    ctx.shadowColor = rocket.color;
    ctx.beginPath();
    ctx.arc(rocket.x, rocket.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (rocket.y <= rocket.targetY) {
      explode(rocket.x, rocket.y, rocket.color);
      rockets.splice(i, 1);
    }
  }

  // Move and draw explosion particles.
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.025;
    particle.vx *= 0.99;
    particle.vy *= 0.99;
    particle.life -= 1;

    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 2, 0, Math.PI * 2);
    ctx.fill();

    if (particle.life <= 0) particles.splice(i, 1);
  }

  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  animationFrame = requestAnimationFrame(updateAndDraw);
}

updateAndDraw();

function finishCelebration() {
  running = false;
  startButton.disabled = false;
  startButton.textContent = "🎉 Celebration Complete!";
  hint.textContent = "Wishing everyone a bright and happy 2027!";
}

async function startCelebration() {
  if (running) return;

  running = true;
  letterIndex = 0;
  rockets = [];
  particles = [];

  letters.forEach(letter => letter.classList.remove("show"));

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (AudioContextClass) {
    audioContext = audioContext || new AudioContextClass();
    if (audioContext.state === "suspended") await audioContext.resume();
  }

  startButton.disabled = true;
  startButton.textContent = "🎆 Fireworks in Progress...";
  hint.textContent = "Watch each firework reveal a letter...";

  function launchNext() {
    if (letterIndex >= letters.length) {
      // Let the final explosion finish before restoring the button.
      window.setTimeout(finishCelebration, 900);
      return;
    }

    launchRocket();
    window.setTimeout(launchNext, 1400);
  }

  launchNext();
}

startButton.addEventListener("click", startCelebration);
