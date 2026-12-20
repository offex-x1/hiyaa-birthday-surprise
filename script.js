const revealItems = document.querySelectorAll('.reveal');
const surpriseButton = document.querySelector('#surprise-button');
const cakeSection = document.querySelector('#cake-section');
const wishButton = document.querySelector('#wish-button');
const wishButtonLabel = document.querySelector('#wish-button-label');
const micStatus = document.querySelector('#mic-status');
const wishSuccess = document.querySelector('#wish-success');
const cakeIllustration = document.querySelector('.cake-illustration');
const tapExtinguish = document.querySelector('#tap-extinguish');

const confettiColors = ['#e8899e', '#cfc4df', '#f9d9a5', '#ccd5c7', '#fffdfb', '#c69552'];
let microphoneStream;
let audioContext;
let animationFrame;
let candlesAreOut = false;

function showReveals() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: '0px 0px -40px' },
  );

  revealItems.forEach((item) => revealObserver.observe(item));
}

function createConfetti(count = 34, sparkleCount = 0) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  for (let index = 0; index < count; index += 1) {
    const piece = document.createElement('span');
    const angle = (Math.PI * 2 * index) / count + (Math.random() - 0.5) * 0.6;
    const distance = 110 + Math.random() * 190;
    piece.className = 'confetti-piece';
    piece.style.setProperty('--piece-color', confettiColors[index % confettiColors.length]);
    piece.style.setProperty('--piece-x', `${Math.cos(angle) * distance}px`);
    piece.style.setProperty('--piece-y', `${Math.sin(angle) * distance + 120}px`);
    piece.style.setProperty('--piece-rotation', `${-220 + Math.random() * 440}deg`);
    piece.style.setProperty('--piece-duration', `${900 + Math.random() * 800}ms`);
    piece.style.setProperty('--piece-delay', `${Math.random() * 120}ms`);
    piece.style.width = `${5 + Math.random() * 6}px`;
    piece.style.height = `${8 + Math.random() * 10}px`;
    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), 2200);
  }

  for (let index = 0; index < sparkleCount; index += 1) {
    const sparkle = document.createElement('span');
    const angle = (Math.PI * 2 * index) / sparkleCount;
    const distance = 70 + Math.random() * 100;
    sparkle.className = 'sparkle-piece';
    sparkle.textContent = index % 2 === 0 ? '✦' : '✧';
    sparkle.style.setProperty('--piece-color', confettiColors[(index + 2) % confettiColors.length]);
    sparkle.style.setProperty('--piece-x', `${Math.cos(angle) * distance}px`);
    sparkle.style.setProperty('--piece-y', `${Math.sin(angle) * distance}px`);
    sparkle.style.setProperty('--piece-delay', `${Math.random() * 80}ms`);
    sparkle.style.setProperty('--piece-size', `${14 + Math.random() * 9}px`);
    document.body.appendChild(sparkle);
    window.setTimeout(() => sparkle.remove(), 1300);
  }
}

function revealWish() {
  if (candlesAreOut) return;
  candlesAreOut = true;
  cakeIllustration.classList.add('blown');
  wishSuccess.classList.add('visible');
  wishButton.disabled = true;
  wishButtonLabel.textContent = 'Wish officially made';
  micStatus.textContent = 'That was perfect. Keep this wish close — it is already on its way.';
  tapExtinguish.classList.add('hidden');
  createConfetti(24, 10);
  stopMicrophone();
}

function stopMicrophone() {
  if (animationFrame) {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = undefined;
  }

  if (microphoneStream) {
    microphoneStream.getTracks().forEach((track) => track.stop());
    microphoneStream = undefined;
  }

  if (audioContext && audioContext.state !== 'closed') {
    audioContext.close();
    audioContext = undefined;
  }
}

function beginBlowDetection() {
  if (!audioContext || !microphoneStream) return;

  const analyser = audioContext.createAnalyser();
  const source = audioContext.createMediaStreamSource(microphoneStream);
  let loudFrames = 0;

  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.76;
  const data = new Uint8Array(analyser.fftSize);
  source.connect(analyser);

  const listen = () => {
    analyser.getByteTimeDomainData(data);
    let sum = 0;

    data.forEach((value) => {
      const normalized = (value - 128) / 128;
      sum += normalized * normalized;
    });

    const volume = Math.sqrt(sum / data.length);
    if (volume > 0.055) {
      loudFrames += 1;
    } else {
      loudFrames = Math.max(0, loudFrames - 1);
    }

    if (loudFrames >= 7) {
      revealWish();
      return;
    }

    animationFrame = window.requestAnimationFrame(listen);
  };

  listen();
}

async function requestMicrophone() {
  if (candlesAreOut) return;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    micStatus.textContent = 'Microphone access is not available here, but your wish can still be made with one tiny tap.';
    tapExtinguish.classList.remove('hidden');
    return;
  }

  wishButton.disabled = true;
  wishButtonLabel.textContent = 'Listening for your wish…';
  micStatus.textContent = 'Microphone ready. Blow toward your screen — a few seconds is all it takes.';

  try {
    microphoneStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      },
    });
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    await audioContext.resume();
    beginBlowDetection();
  } catch (error) {
    wishButton.disabled = false;
    wishButtonLabel.textContent = 'Try the microphone again';
    micStatus.textContent = 'No worries — microphone access was blocked. You can allow it in your browser settings, or use the tiny backup below.';
    tapExtinguish.classList.remove('hidden');
  }
}

surpriseButton.addEventListener('click', () => {
  createConfetti(42, 0);
  cakeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

wishButton.addEventListener('click', requestMicrophone);
tapExtinguish.addEventListener('click', revealWish);

function setupFlipCards() {
  document.querySelectorAll('.flip-card').forEach((card) => {
    card.addEventListener('click', () => {
      const isFlipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(isFlipped));
    });
  });
}

window.addEventListener('load', () => {
  showReveals();
  window.setTimeout(() => createConfetti(27, 0), 350);
  setupFlipCards();
});

window.addEventListener('pagehide', stopMicrophone);
