const pageSections = [...document.querySelectorAll('.story-page')];
const progressDots = [...document.querySelectorAll('.progress-dot')];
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

function createConfetti(count = 34, sparkleCount = 0) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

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

function revealActivePage(pageNumber) {
  const activePage = document.querySelector(`.story-page[data-page="${pageNumber}"]`);
  if (!activePage) return;
  activePage.querySelectorAll('.reveal').forEach((item, index) => {
    window.setTimeout(() => item.classList.add('is-visible'), index * 55);
  });
}

function showPage(pageNumber, updateHash = true) {
  const target = String(pageNumber);
  const nextPage = document.querySelector(`.story-page[data-page="${target}"]`);
  if (!nextPage) return;

  pageSections.forEach((page) => {
    const isActive = page === nextPage;
    page.classList.toggle('is-active', isActive);
    page.hidden = !isActive;
  });

  progressDots.forEach((dot) => {
    const isActive = dot.dataset.goTo === target;
    dot.classList.toggle('is-active', isActive);
    if (isActive) dot.setAttribute('aria-current', 'page');
    else dot.removeAttribute('aria-current');
  });

  document.body.dataset.page = target;
  document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
  revealActivePage(target);

  if (updateHash && window.location.hash !== `#page-${target}`) {
    window.history.pushState({ page: target }, '', `#page-${target}`);
  }

  if (target === '4') {
    window.setTimeout(() => createConfetti(38, 14), 480);
  }
}

function setupNavigation() {
  document.querySelectorAll('[data-go-to]').forEach((control) => {
    control.addEventListener('click', () => showPage(control.dataset.goTo));
  });

  window.addEventListener('hashchange', () => {
    const requestedPage = window.location.hash.match(/page-([1-4])/i)?.[1] || '1';
    showPage(requestedPage, false);
  });
}

function setupFlipCards() {
  document.querySelectorAll('.flip-card').forEach((card) => {
    card.addEventListener('click', () => {
      const isFlipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(isFlipped));
    });
  });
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
    if (volume > 0.055) loudFrames += 1;
    else loudFrames = Math.max(0, loudFrames - 1);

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
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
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

const initialPage = window.location.hash.match(/page-([1-4])/i)?.[1] || '1';
setupNavigation();
setupFlipCards();
showPage(initialPage, false);
window.addEventListener('load', () => {
  const loadedPage = window.location.hash.match(/page-([1-4])/i)?.[1] || '1';
  if (loadedPage !== document.body.dataset.page) showPage(loadedPage, false);
});
window.setTimeout(() => createConfetti(27, 0), 350);

wishButton.addEventListener('click', requestMicrophone);
tapExtinguish.addEventListener('click', revealWish);
window.addEventListener('pagehide', stopMicrophone);
