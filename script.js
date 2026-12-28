const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const confettiColors = ['#f4c5c8','#d9d1ee','#f2d59b','#cfe6da','#b86c7c','#fff5dc'];
function burstConfetti(amount = 46) {
  const layer = $('#confetti-layer');
  if (!layer) return;
  for (let i = 0; i < amount; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.setProperty('--piece', confettiColors[Math.floor(Math.random() * confettiColors.length)]);
    piece.style.left = `${18 + Math.random() * 64}%`;
    piece.style.setProperty('--drift', `${(Math.random() - .5) * 440}px`);
    piece.style.setProperty('--rotate', `${Math.random() * 80 - 40}deg`);
    piece.style.setProperty('--duration', `${2.3 + Math.random() * 1.7}s`);
    piece.style.width = `${6 + Math.random() * 7}px`;
    piece.style.height = `${9 + Math.random() * 10}px`;
    piece.style.animationDelay = `${Math.random() * .18}s`;
    layer.appendChild(piece);
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
  }
}

const pages = $$('.page');
const dots = $$('.journey-dot');
const pageCounter = $('#pageCounter');
let activePage = 1;

function showPage(pageNumber, options = {}) {
  const number = Number(pageNumber);
  const next = pages.find((page) => Number(page.dataset.page) === number);
  if (!next) return;
  pages.forEach((page) => {
    const isTarget = page === next;
    page.classList.toggle('is-active', isTarget);
    if (isTarget) page.removeAttribute('hidden');
    else page.setAttribute('hidden', '');
  });
  dots.forEach((dot, index) => dot.classList.toggle('is-current', index === number - 1));
  if (pageCounter) pageCounter.textContent = `page ${number} of ${pages.length}`;
  activePage = number;
  if (!options.skipHash) history.replaceState(null, '', `#page-${number}`);
  window.scrollTo({ top: 0, behavior: options.instant ? 'auto' : 'smooth' });
  if (number === 1) burstConfetti(26);
}

$$('[data-next]').forEach((button) => {
  button.addEventListener('click', () => {
    const destination = Number(button.dataset.next);
    showPage(destination);
    burstConfetti(destination === 5 ? 36 : 20);
  });
});

$('#beginSurprise')?.addEventListener('click', () => {
  $('#openingCurtain')?.classList.add('is-hidden');
  document.body.classList.add('journey-open');
  showPage(1, { instant: true });
  burstConfetti(64);
});

window.addEventListener('load', () => {
  showPage(1, { instant: true, skipHash: true });
  window.setTimeout(() => burstConfetti(38), 900);
});

// Scratch-off birthday card
const scratchCanvas = $('#scratchCanvas');
const scratchCard = $('#scratchCard');
const scratchStatus = $('#scratchStatus');
const revealButton = $('#revealButton');
const unlockMemory = $('#unlockMemory');
let scratchCtx; let scratching = false; let lastPoint = null; let revealed = false; let scratchCheckTimer;

function paintScratchSurface() {
  if (!scratchCanvas || !scratchCard) return;
  const rect = scratchCard.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  scratchCanvas.width = Math.max(1, Math.floor(rect.width * ratio));
  scratchCanvas.height = Math.max(1, Math.floor(rect.height * ratio));
  scratchCanvas.style.width = `${rect.width}px`; scratchCanvas.style.height = `${rect.height}px`;
  scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  scratchCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const gradient = scratchCtx.createLinearGradient(0, 0, rect.width, rect.height);
  gradient.addColorStop(0, '#d9a96a'); gradient.addColorStop(.35, '#f4d69e'); gradient.addColorStop(.7, '#c88f52'); gradient.addColorStop(1, '#f3d59a');
  scratchCtx.fillStyle = gradient; scratchCtx.fillRect(0, 0, rect.width, rect.height);
  scratchCtx.fillStyle = 'rgba(255,255,255,.18)';
  for (let x = -rect.height; x < rect.width + rect.height; x += 26) { scratchCtx.save(); scratchCtx.translate(x, 0); scratchCtx.rotate(-.42); scratchCtx.fillRect(0, -rect.height, 10, rect.height * 2.4); scratchCtx.restore(); }
  scratchCtx.fillStyle = 'rgba(76,47,27,.46)'; scratchCtx.textAlign = 'center'; scratchCtx.textBaseline = 'middle'; scratchCtx.font = `600 ${Math.max(15, rect.width * .045)}px DM Sans, sans-serif`; scratchCtx.fillText('SCRATCH HERE ✦', rect.width / 2, rect.height / 2);
  revealed = false; scratchCanvas.classList.remove('revealed'); if (unlockMemory) unlockMemory.disabled = true;
}
function getScratchPoint(event) { const rect = scratchCanvas.getBoundingClientRect(); const source = event.touches?.[0] || event; return { x: source.clientX - rect.left, y: source.clientY - rect.top }; }
function eraseAt(point) {
  if (!scratchCtx || revealed) return;
  scratchCtx.save(); scratchCtx.globalCompositeOperation = 'destination-out'; scratchCtx.lineCap = 'round'; scratchCtx.lineJoin = 'round'; scratchCtx.lineWidth = Math.max(34, scratchCanvas.getBoundingClientRect().width * .105); scratchCtx.beginPath();
  if (lastPoint) { scratchCtx.moveTo(lastPoint.x, lastPoint.y); scratchCtx.lineTo(point.x, point.y); } else { scratchCtx.moveTo(point.x, point.y); scratchCtx.lineTo(point.x + .01, point.y + .01); }
  scratchCtx.stroke(); scratchCtx.restore(); lastPoint = point; window.clearTimeout(scratchCheckTimer); scratchCheckTimer = window.setTimeout(checkScratchProgress, 90);
}
function checkScratchProgress() {
  if (!scratchCtx || revealed) return;
  const { width, height } = scratchCanvas; const pixels = scratchCtx.getImageData(0, 0, width, height).data; const step = Math.max(8, Math.floor(Math.min(width, height) / 45)); let transparent = 0; let samples = 0;
  for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) { samples += 1; if (pixels[(y * width + x) * 4 + 3] < 70) transparent += 1; }
  const percent = Math.round((transparent / samples) * 100); if (scratchStatus) scratchStatus.textContent = `${Math.min(percent, 100)}% revealed — keep going ✨`; if (percent >= 60) revealScratch(true);
}
function revealScratch(withBurst = false) {
  if (revealed) return;
  revealed = true; scratchCanvas.classList.add('revealed'); scratchStatus.textContent = 'The surprise is yours ✨'; if (unlockMemory) unlockMemory.disabled = false; if (withBurst) burstConfetti(30);
}
if (scratchCanvas && scratchCard) {
  paintScratchSurface(); window.addEventListener('resize', paintScratchSurface);
  scratchCanvas.addEventListener('pointerdown', (event) => { scratching = true; lastPoint = getScratchPoint(event); scratchCanvas.setPointerCapture?.(event.pointerId); eraseAt(lastPoint); });
  scratchCanvas.addEventListener('pointermove', (event) => { if (scratching) eraseAt(getScratchPoint(event)); });
  ['pointerup','pointercancel','pointerleave'].forEach((type) => scratchCanvas.addEventListener(type, () => { scratching = false; lastPoint = null; }));
  revealButton?.addEventListener('click', () => revealScratch(true));
}

// Polaroid image loader for the six attached memories.
const galleryUpload = $('#galleryUpload');
const galleryStatus = $('#galleryStatus');
galleryUpload?.addEventListener('change', (event) => {
  const files = [...event.target.files].filter((file) => file.type.startsWith('image/')).slice(0, 6);
  const slots = $$('.gallery-photo');
  files.forEach((file, index) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => { slots[index].src = reader.result; slots[index].classList.add('is-loaded'); slots[index].nextElementSibling.style.display = 'none'; });
    reader.readAsDataURL(file);
  });
  if (galleryStatus) { galleryStatus.textContent = files.length ? `${files.length} photo${files.length === 1 ? '' : 's'} added to the Polaroids ✨` : 'Choose image files to fill the Polaroids.'; galleryStatus.classList.toggle('is-good', files.length > 0); }
});

// Photo booth: backgrounds, live effects and filters.
const cameraPreview = $('#cameraPreview'); const boothResult = $('#boothResult'); const boothCanvas = $('#boothCanvas'); const startCameraButton = $('#startCamera'); const captureButton = $('#capturePhoto'); const retakeButton = $('#retakePhoto'); const downloadButton = $('#downloadPhoto'); const shareButton = $('#sharePhoto'); const boothStatus = $('#boothStatus'); const boothStage = $('#boothStage');
let cameraStream = null; let selectedBackground = 'blush'; let selectedEffect = 'sparkles'; let selectedFilter = 'none'; let lastPhotoUrl = '';
const backgroundStyles = { blush:'linear-gradient(145deg,#f4bdc6,#f7d8bd)', lavender:'linear-gradient(145deg,#b9a9d9,#e4d5ed)', mint:'linear-gradient(145deg,#bddfd2,#ecf0d4)', sunset:'linear-gradient(145deg,#f1b79b,#e9c3d4)', sky:'linear-gradient(145deg,#b9d7e2,#e9d8eb)', berry:'linear-gradient(145deg,#d89aae,#d7c5e5)' };
const filterStyles = { none:'none', warm:'sepia(.14) saturate(1.14) contrast(1.03)', dreamy:'brightness(1.08) saturate(.84) contrast(.96)', rose:'sepia(.08) hue-rotate(-12deg) saturate(1.2)', mono:'grayscale(.88) contrast(1.05)' };
function setBoothBackground(name) { selectedBackground = name; if (boothStage) boothStage.style.setProperty('--booth-bg', backgroundStyles[name]); $$('.bg-swatch').forEach((button) => button.classList.toggle('active', button.dataset.bg === name)); }
function setBoothEffect(name) { selectedEffect = name; if (boothStage) boothStage.dataset.effect = name; $$('.choice-chip').forEach((button) => button.classList.toggle('is-selected', button.dataset.effect === name)); }
function setBoothFilter(name) { selectedFilter = name; if (cameraPreview) cameraPreview.style.filter = filterStyles[name]; $$('.filter-chip').forEach((button) => button.classList.toggle('is-selected', button.dataset.filter === name)); }
$$('.bg-swatch').forEach((button) => button.addEventListener('click', () => setBoothBackground(button.dataset.bg)));
$$('.choice-chip').forEach((button) => button.addEventListener('click', () => setBoothEffect(button.dataset.effect)));
$$('.filter-chip').forEach((button) => button.addEventListener('click', () => setBoothFilter(button.dataset.filter)));
setBoothBackground('blush'); setBoothEffect('sparkles'); setBoothFilter('none');
function setBoothStatus(message) { if (boothStatus) boothStatus.textContent = message; }
async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) { setBoothStatus('Camera access is not available here, but the demo photo still works ✨'); captureButton.disabled = false; return; }
  try { cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); cameraPreview.srcObject = cameraStream; cameraPreview.style.display = 'block'; await cameraPreview.play(); captureButton.disabled = false; startCameraButton.textContent = 'Camera ready ✓'; setBoothStatus('Camera ready — choose a background, effect and filter ✨'); }
  catch (error) { captureButton.disabled = false; setBoothStatus('No camera permission? No worries — capture still makes a birthday demo photo ✨'); }
}
function roundedRect(ctx, x, y, width, height, radius) { ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + width, y, x + width, y + height, radius); ctx.arcTo(x + width, y + height, x, y + height, radius); ctx.arcTo(x, y + height, x, y, radius); ctx.arcTo(x, y, x + width, y, radius); ctx.closePath(); }
function drawDemoPortrait(ctx, x, y, width, height) { const gradient = ctx.createLinearGradient(x,y,x+width,y+height); gradient.addColorStop(0,'rgba(255,255,255,.34)'); gradient.addColorStop(1,'rgba(120,79,110,.2)'); ctx.fillStyle = gradient; roundedRect(ctx,x,y,width,height,36); ctx.fill(); ctx.save(); ctx.translate(x+width/2,y+height*.46); ctx.fillStyle='rgba(255,246,233,.84)'; ctx.beginPath(); ctx.arc(0,-35,Math.min(width,height)*.17,0,Math.PI*2); ctx.fill(); ctx.fillStyle='rgba(59,43,53,.42)'; ctx.beginPath(); ctx.ellipse(0,60,Math.min(width,height)*.27,Math.min(width,height)*.34,0,0,Math.PI*2); ctx.fill(); ctx.fillStyle='rgba(255,255,255,.9)'; ctx.font='600 32px DM Sans'; ctx.textAlign='center'; ctx.fillText('camera shy ✦',0,150); ctx.restore(); }
function drawCover(ctx, width, height) { const colors = { blush:['#f4bdc6','#f7d8bd'], lavender:['#b9a9d9','#e4d5ed'], mint:['#bddfd2','#ecf0d4'], sunset:['#f1b79b','#e9c3d4'], sky:['#b9d7e2','#e9d8eb'], berry:['#d89aae','#d7c5e5'] }[selectedBackground]; const bg = ctx.createLinearGradient(0,0,width,height); bg.addColorStop(0,colors[0]); bg.addColorStop(1,colors[1]); ctx.fillStyle=bg; ctx.fillRect(0,0,width,height); ctx.fillStyle='rgba(255,255,255,.23)'; [[90,90,120],[width-80,height-70,165],[width-50,135,44]].forEach(([cx,cy,r]) => { ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill(); }); }
function drawPhotoEffects(ctx, width, height) { ctx.save(); ctx.textAlign = 'center'; if (selectedEffect === 'sparkles') { ctx.fillStyle='rgba(255,255,255,.9)'; ctx.font='32px serif'; [[90,130],[width-115,170],[width-100,height-180],[115,height-160]].forEach(([x,y]) => ctx.fillText('✦',x,y)); } else if (selectedEffect === 'hearts') { ctx.fillStyle='rgba(255,255,255,.88)'; ctx.font='48px Caveat, cursive'; ctx.fillText('♡   ♡',width/2,150); ctx.fillText('♡   ♡',width/2,height-145); } else if (selectedEffect === 'confetti') { ctx.fillStyle='rgba(255,255,255,.82)'; ctx.font='22px DM Sans'; ctx.fillText('✦  ✧  ✦  ✧  ✦',width/2,136); ctx.fillText('✧  ✦  ✧  ✦  ✧',width/2,height-155); } ctx.restore(); }
function capturePhoto() {
  const ctx = boothCanvas.getContext('2d'); const width = 720; const height = 960; boothCanvas.width = width; boothCanvas.height = height; drawCover(ctx,width,height);
  const photoX=48, photoY=92, photoW=width-96, photoH=694; ctx.save(); roundedRect(ctx,photoX,photoY,photoW,photoH,34); ctx.clip();
  if (cameraPreview?.videoWidth) { ctx.filter = filterStyles[selectedFilter]; ctx.translate(photoX+photoW,photoY); ctx.scale(-1,1); const sourceRatio=cameraPreview.videoWidth/cameraPreview.videoHeight; const targetRatio=photoW/photoH; let drawW=photoW, drawH=photoH; if(sourceRatio>targetRatio) drawW=photoH*sourceRatio; else drawH=photoW/sourceRatio; ctx.drawImage(cameraPreview,(photoW-drawW)/2,(photoH-drawH)/2,drawW,drawH); ctx.filter='none'; } else drawDemoPortrait(ctx,photoX,photoY,photoW,photoH); ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.lineWidth=8; roundedRect(ctx,photoX,photoY,photoW,photoH,34); ctx.stroke(); drawPhotoEffects(ctx,width,height); ctx.fillStyle='#fffdf7'; ctx.textAlign='center'; ctx.font='600 52px Caveat, cursive'; ctx.fillText('HAPPY BIRTHDAY HIYAA',width/2,60); ctx.font='600 29px DM Sans, sans-serif'; ctx.fillText('from Adi ✦',width/2,865); ctx.font='500 21px DM Sans, sans-serif'; ctx.fillText('18 looks good on you',width/2,904);
  lastPhotoUrl = boothCanvas.toDataURL('image/png'); boothResult.src=lastPhotoUrl; boothResult.style.display='block'; cameraPreview.style.display='none'; retakeButton.hidden=false; downloadButton.hidden=false; shareButton.hidden=false; setBoothStatus('Photo ready — send it to Adi ✨'); burstConfetti(22);
}
function retakePhoto() { boothResult.style.display='none'; if(cameraStream) cameraPreview.style.display='block'; retakeButton.hidden=true; downloadButton.hidden=true; shareButton.hidden=true; setBoothStatus(cameraStream?'Ready for another one ✨':'Choose a background and capture a new one ✨'); }
function downloadPhoto() { if(!lastPhotoUrl) return; const link=document.createElement('a'); link.href=lastPhotoUrl; link.download='hiyaa-birthday-photo.png'; link.click(); setBoothStatus('Saved to your downloads ✨'); }
async function sharePhoto() { if(!lastPhotoUrl) return; const response=await fetch(lastPhotoUrl); const blob=await response.blob(); const file=new File([blob],'hiyaa-birthday-photo.png',{type:'image/png'}); try { if(navigator.canShare?.({files:[file]})) { await navigator.share({title:'Hiyaa’s birthday photo ✨',text:'A little birthday photo from Adi',files:[file]}); setBoothStatus('Shared — birthday mission accomplished ✨'); } else if(navigator.share) await navigator.share({title:'Hiyaa’s birthday photo ✨',text:'A little birthday photo from Adi'}); else { downloadPhoto(); setBoothStatus('Download it, then send it to Adi ✨'); } } catch(error) { if(error.name!=='AbortError') setBoothStatus('Download the photo and send it wherever you like ✨'); } }
startCameraButton?.addEventListener('click',startCamera); captureButton?.addEventListener('click',capturePhoto); retakeButton?.addEventListener('click',retakePhoto); downloadButton?.addEventListener('click',downloadPhoto); shareButton?.addEventListener('click',sharePhoto); window.addEventListener('beforeunload',() => cameraStream?.getTracks().forEach((track) => track.stop()));
