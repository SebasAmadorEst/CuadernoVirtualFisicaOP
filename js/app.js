'use strict';

const notebookStage = document.getElementById('notebookStage');
const pageCover = document.getElementById('pagina-0');
const pages = [...document.querySelectorAll('.page')];
const pageSelector = document.getElementById('pageSelector');
const btnPrev = document.getElementById('btnPrev');
const btnNext = document.getElementById('btnNext');
const btnHome = document.getElementById('btnHome');
const btnEnd = document.getElementById('btnEnd');
let currentPage = 0;
let currentSpread = 0;
const TOTAL_CONTENT_PAGES = pages.length;
const TOTAL_SPREADS = Math.ceil(TOTAL_CONTENT_PAGES / 2);

pages.forEach(page => {
  page.classList.add('notebook-page');
  const content = document.createElement('div');
  content.className = 'page-content-wrapper';
  while (page.firstChild) content.append(page.firstChild);
  page.append(content);
});

function isTwoPageMode() {
  return window.innerWidth >= 1024;
}

function updateSelector() {
  const twoPageMode = isTwoPageMode();
  pageSelector.replaceChildren();
  const options = [{ value: '0', label: 'Portada' }];

  if (twoPageMode) {
    for (let spread = 1; spread <= TOTAL_SPREADS; spread++) {
      const firstPage = (spread - 1) * 2;
      const lastPage = Math.min(firstPage + 1, TOTAL_CONTENT_PAGES - 1);
      options.push({
        value: String(spread),
        label: `Págs. ${firstPage + 1}–${lastPage + 1}: ${pages[firstPage].dataset.title} · ${pages[lastPage].dataset.title}`
      });
    }
    pageSelector.value = String(currentSpread);
  } else {
    pages.forEach((page, index) => {
      options.push({ value: String(index + 1), label: `Pág. ${index + 1}: ${page.dataset.title}` });
    });
    pageSelector.value = String(currentPage);
  }

  options.forEach(({ value, label }) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    pageSelector.append(option);
  });
  pageSelector.value = String(twoPageMode ? currentSpread : currentPage);
}

function updateControls() {
  const atStart = isTwoPageMode() ? currentSpread === 0 : currentPage === 0;
  const atEnd = isTwoPageMode()
    ? currentSpread === TOTAL_SPREADS
    : currentPage === TOTAL_CONTENT_PAGES;
  btnPrev.disabled = atStart;
  btnNext.disabled = atEnd;
  btnNext.textContent = currentPage === 0 ? 'Abrir cuaderno →' : 'Siguiente →';
  pageSelector.value = String(isTwoPageMode() ? currentSpread : currentPage);
}

function syncLocation() {
  const hash = currentPage === 0 ? '#inicio' : `#pagina-${currentPage}`;
  if (window.location.hash !== hash) history.replaceState(null, '', hash);
}

function showCover() {
  currentPage = 0;
  currentSpread = 0;
  notebookStage.classList.remove('stage-open');
  notebookStage.classList.add('stage-closed');
  pageCover.classList.add('active');
  pages.forEach(page => page.classList.remove('active'));
  updateControls();
  syncLocation();
}

function renderSpread(spread, selectedPage = (spread - 1) * 2 + 1) {
  currentSpread = Math.max(1, Math.min(spread, TOTAL_SPREADS));
  const firstPage = (currentSpread - 1) * 2 + 1;
  currentPage = Math.max(firstPage, Math.min(firstPage + 1, selectedPage));
  pageCover.classList.remove('active');
  notebookStage.classList.remove('stage-closed');
  notebookStage.classList.add('stage-open');
  pages.forEach((page, index) => {
    const isLeft = index === (currentSpread - 1) * 2;
    const isRight = index === (currentSpread - 1) * 2 + 1;
    page.classList.toggle('active', isLeft || isRight);
    page.classList.toggle('page-left', isLeft);
    page.classList.toggle('page-right', isRight);
    page.classList.remove('page-turn-left', 'page-turn-right');
    if (isLeft || isRight) {
      page.querySelector('.page-content-wrapper').scrollTop = 0;
      page.classList.add(isLeft ? 'page-turn-left' : 'page-turn-right');
    }
  });
  updateControls();
  syncLocation();
  drawVisibleLabs();
}

function renderSinglePage(index) {
  currentPage = Math.max(1, Math.min(index, TOTAL_CONTENT_PAGES));
  currentSpread = Math.ceil(currentPage / 2);
  pageCover.classList.remove('active');
  notebookStage.classList.remove('stage-closed');
  notebookStage.classList.add('stage-open');
  pages.forEach((page, pageIndex) => {
    const active = pageIndex === currentPage - 1;
    page.classList.toggle('active', active);
    page.classList.remove('page-left', 'page-right', 'page-turn-left', 'page-turn-right');
    if (active) {
      page.querySelector('.page-content-wrapper').scrollTop = 0;
      page.classList.add(pageIndex % 2 === 0 ? 'page-turn-left' : 'page-turn-right');
    }
  });
  updateControls();
  syncLocation();
  drawVisibleLabs();
}

function navigateTo(index) {
  const target = Math.max(0, Math.min(index, TOTAL_CONTENT_PAGES));
  if (target === 0) {
    showCover();
  } else if (isTwoPageMode()) {
    renderSpread(Math.ceil(target / 2), target);
  } else {
    renderSinglePage(target);
  }
}

function showPage(index) {
  navigateTo(index);
}

function drawVisibleLabs() {
  if (pages[5]?.classList.contains('active')) requestAnimationFrame(drawSnell);
  if (pages[12]?.classList.contains('active')) requestAnimationFrame(drawMirror);
}

btnPrev.addEventListener('click', () => navigateTo(currentPage - 1));
btnNext.addEventListener('click', () => navigateTo(currentPage === 0 ? 1 : currentPage + (isTwoPageMode() ? 2 : 1)));
btnHome.addEventListener('click', showCover);
btnEnd.addEventListener('click', () => navigateTo(TOTAL_CONTENT_PAGES));
pageSelector.addEventListener('change', event => {
  const selected = Number(event.currentTarget.value);
  if (selected === 0) showCover();
  else if (isTwoPageMode()) renderSpread(selected);
  else renderSinglePage(selected);
});
pageCover.addEventListener('click', () => navigateTo(1));
document.querySelector('.brand-badge').addEventListener('click', event => {
  event.preventDefault();
  showCover();
});
document.getElementById('fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.error('No fue posible cambiar a pantalla completa.', error);
  }
});
document.querySelectorAll('[data-open-page]').forEach(button => {
  button.addEventListener('click', event => {
    event.preventDefault();
    navigateTo(Number(button.dataset.openPage));
  });
});
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target.tagName)) return;
  if (event.target === pageCover && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    navigateTo(1);
    return;
  }
  if (event.key === 'ArrowRight' && currentPage < TOTAL_CONTENT_PAGES) {
    navigateTo(currentPage === 0 ? 1 : currentPage + (isTwoPageMode() ? 2 : 1));
  }
  if (event.key === 'ArrowLeft' && currentPage > 0) navigateTo(currentPage - 1);
  if (event.key === 'Home') showCover();
  if (event.key === 'End') navigateTo(TOTAL_CONTENT_PAGES);
});

let touchStartX = 0;
let touchStartY = 0;
document.addEventListener('touchstart', event => {
  touchStartX = event.changedTouches[0].screenX;
  touchStartY = event.changedTouches[0].screenY;
}, { passive: true });
document.addEventListener('touchend', event => {
  const dx = event.changedTouches[0].screenX - touchStartX;
  const dy = event.changedTouches[0].screenY - touchStartY;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    navigateTo(dx < 0
      ? currentPage === 0 ? 1 : currentPage + (isTwoPageMode() ? 2 : 1)
      : currentPage - 1);
  }
}, { passive: true });

window.addEventListener('resize', () => {
  updateSelector();
  if (currentPage === 0) showCover();
  else navigateTo(currentPage);
});

updateSelector();

// Snell virtual laboratory
const snellCanvas = document.getElementById('snellCanvas');
const snellCtx = snellCanvas?.getContext('2d');
const snellN1 = document.getElementById('snellN1');
const snellN2 = document.getElementById('snellN2');
const customN1Wrap = document.getElementById('customN1Wrap');
const customN2Wrap = document.getElementById('customN2Wrap');
const theta1Slider = document.getElementById('theta1');
const theta1Out = document.getElementById('theta1Out');
const theta2Read = document.getElementById('theta2Read');
const criticalRead = document.getElementById('criticalRead');
const snellCheck = document.getElementById('snellCheck');
const snellStatus = document.getElementById('snellStatus');
const snellRows = document.getElementById('snellRows');
let measurements = [];

function selectedIndex(select, customInput) {
  return select.value === 'custom' ? Number(customInput.value) : Number(select.value);
}
function snellState() {
  const n1 = selectedIndex(snellN1, document.getElementById('customN1'));
  const n2 = selectedIndex(snellN2, document.getElementById('customN2'));
  const theta1 = Number(theta1Slider.value) * Math.PI / 180;
  const sine = n1 * Math.sin(theta1) / n2;
  const totalInternal = sine > 1 + 1e-10;
  const theta2 = totalInternal ? null : Math.asin(Math.min(1, Math.max(-1, sine)));
  const critical = n1 > n2 ? Math.asin(n2 / n1) : null;
  return { n1, n2, theta1, theta2, critical, totalInternal };
}
function fitCanvas(canvas, ctx) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width: rect.width, height: rect.height };
}
function drawSnell() {
  if (!snellCanvas || !snellCtx || !snellCanvas.clientWidth) return;
  const { width: w, height: h } = fitCanvas(snellCanvas, snellCtx);
  const ctx = snellCtx;
  const { n1, n2, theta1, theta2, critical, totalInternal } = snellState();
  const y0 = h * 0.52;
  const x0 = w * 0.51;
  const thetaForLowerRay = totalInternal ? theta1 : theta2;
  const length = Math.min(
    w * 0.37,
    (y0 - 25) / Math.max(Math.cos(theta1), 0.15),
    (h - y0 - 25) / Math.max(Math.cos(thetaForLowerRay), 0.15)
  );
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#edf7ff';
  ctx.fillRect(0, 0, w, y0);
  ctx.fillStyle = '#e8f6f2';
  ctx.fillRect(0, y0, w, h - y0);
  ctx.fillStyle = '#325a78';
  ctx.font = '600 12px "DM Sans", sans-serif';
  ctx.fillText(`Medio 1 · n₁ = ${n1.toFixed(2)}`, 13, 22);
  ctx.fillText(`Medio 2 · n₂ = ${n2.toFixed(2)}`, 13, h - 13);
  ctx.strokeStyle = '#7890a5';
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(w, y0); ctx.stroke();
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(x0, 13); ctx.lineTo(x0, h - 12); ctx.stroke();
  ctx.setLineDash([]);

  const incidentStart = { x: x0 - Math.sin(theta1) * length, y: y0 - Math.cos(theta1) * length };
  drawArrow(ctx, incidentStart.x, incidentStart.y, x0, y0, '#e1a029', 3);
  const reflectedEnd = { x: x0 + Math.sin(theta1) * length, y: y0 - Math.cos(theta1) * length };
  drawArrow(ctx, x0, y0, reflectedEnd.x, reflectedEnd.y, '#d45951', 2.4);
  if (!totalInternal && theta2 !== null) {
    const refractedEnd = { x: x0 + Math.sin(theta2) * length, y: y0 + Math.cos(theta2) * length };
    drawArrow(ctx, x0, y0, refractedEnd.x, refractedEnd.y, '#118f78', 3);
  }
  ctx.fillStyle = '#213e59';
  ctx.beginPath(); ctx.arc(x0, y0, 4, 0, Math.PI * 2); ctx.fill();
  drawAngle(ctx, x0, y0, -Math.PI / 2, -Math.PI / 2 + theta1, 34, '#d3911a');
  if (totalInternal) drawAngle(ctx, x0, y0, -Math.PI / 2, -Math.PI / 2 - theta1, 24, '#c34d46');
  else drawAngle(ctx, x0, y0, Math.PI / 2 - theta2, Math.PI / 2, 29, '#14866f');
  ctx.fillStyle = '#293f54';
  ctx.font = '700 11px "DM Sans", sans-serif';
  ctx.fillText('θ₁', x0 - 43, y0 - 35);
  if (!totalInternal && theta2 !== null) ctx.fillText('θ₂', x0 + 13, y0 + 39);
  if (totalInternal) {
    ctx.fillStyle = '#a64036';
    ctx.font = '700 12px "DM Sans", sans-serif';
    ctx.fillText('Reflexión interna total', Math.max(8, x0 - 70), y0 + 28);
  } else if (critical !== null && Math.abs(theta1 - critical) < 0.015) {
    ctx.fillStyle = '#9b6b16';
    ctx.font = '700 11px "DM Sans", sans-serif';
    ctx.fillText('θ₂ = 90° · ángulo crítico', Math.max(8, x0 - 83), h - 31);
  }

  theta1Out.value = `${Math.round(theta1 * 180 / Math.PI)}°`;
  theta1Out.textContent = theta1Out.value;
  theta2Read.textContent = totalInternal ? 'No hay rayo transmitido' : `${(theta2 * 180 / Math.PI).toFixed(2)}°`;
  criticalRead.textContent = critical === null ? 'No aplica' : `${(critical * 180 / Math.PI).toFixed(2)}°`;
  const left = n1 * Math.sin(theta1);
  const right = totalInternal ? null : n2 * Math.sin(theta2);
  snellCheck.textContent = right === null ? 'TIR' : `${left.toFixed(3)} ≈ ${right.toFixed(3)}`;
  snellStatus.textContent = totalInternal
    ? 'El rayo va del índice mayor al menor y supera el ángulo crítico: reflexión interna total.'
    : 'Rayo transmitido calculado con la ley de Snell. El rayo reflejado también cumple θᵣ = θ₁.';
}
function drawArrow(ctx, x1, y1, x2, y2, color, width) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 9 * Math.cos(angle - .42), y2 - 9 * Math.sin(angle - .42));
  ctx.lineTo(x2 - 9 * Math.cos(angle + .42), y2 - 9 * Math.sin(angle + .42));
  ctx.closePath(); ctx.fill();
}
function drawAngle(ctx, x, y, start, end, radius, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, radius, start, end); ctx.stroke();
}
function updateCustomControls() {
  customN1Wrap.classList.toggle('hidden', snellN1.value !== 'custom');
  customN2Wrap.classList.toggle('hidden', snellN2.value !== 'custom');
  drawSnell();
}
[snellN1, snellN2, theta1Slider, document.getElementById('customN1'), document.getElementById('customN2')]
  .forEach(control => control.addEventListener('input', updateCustomControls));
[snellN1, snellN2].forEach(control => control.addEventListener('change', updateCustomControls));

document.getElementById('recordSnell').addEventListener('click', () => {
  const s = snellState();
  if (s.totalInternal || s.theta2 === null) {
    snellStatus.textContent = 'No se registra: en reflexión interna total no existe un rayo transmitido propagante.';
    return;
  }
  measurements.push({
    n1: s.n1, theta1: s.theta1 * 180 / Math.PI, n2: s.n2,
    theta2: s.theta2 * 180 / Math.PI,
    a: s.n1 * Math.sin(s.theta1), b: s.n2 * Math.sin(s.theta2)
  });
  renderSnellRows();
});
document.getElementById('resetSnell').addEventListener('click', () => {
  measurements = [];
  renderSnellRows();
  snellStatus.textContent = 'Tabla reiniciada. Ajusta los controles para comenzar otra serie.';
});
function renderSnellRows() {
  if (!measurements.length) {
    snellRows.innerHTML = '<tr class="empty-row"><td colspan="7">Ajusta los controles y registra tu primera medición.</td></tr>';
    return;
  }
  snellRows.innerHTML = measurements.map((m, i) => `<tr><td>${i + 1}</td><td>${m.n1.toFixed(2)}</td><td>${m.theta1.toFixed(1)}°</td><td>${m.n2.toFixed(2)}</td><td>${m.theta2.toFixed(1)}°</td><td>${m.a.toFixed(4)}</td><td>${m.b.toFixed(4)}</td></tr>`).join('');
}

// Spherical-mirror ray construction and conjugate-image calculator
const mirrorCanvas = document.getElementById('mirrorCanvas');
const mirrorCtx = mirrorCanvas?.getContext('2d');
const mirrorType = document.getElementById('mirrorType');
const focalRange = document.getElementById('focalRange');
const objectRange = document.getElementById('objectRange');
const heightRange = document.getElementById('heightRange');
const mirrorResults = document.getElementById('mirrorResults');

function drawMirror() {
  if (!mirrorCanvas || !mirrorCtx || !mirrorCanvas.clientWidth) return;
  const { width: w, height: h } = fitCanvas(mirrorCanvas, mirrorCtx);
  const ctx = mirrorCtx;
  const concave = mirrorType.value === 'concave';
  const absF = Number(focalRange.value);
  const f = concave ? absF : -absF;
  const objectDistance = Number(objectRange.value);
  const objectHeight = Number(heightRange.value);
  const denominator = objectDistance - f;
  const imageDistance = Math.abs(denominator) < 1e-7 ? Infinity : f * objectDistance / denominator;
  const magnification = Number.isFinite(imageDistance) ? -imageDistance / objectDistance : 0;
  const imageHeight = magnification * objectHeight;
  document.getElementById('focalOut').value = `${absF} cm`;
  document.getElementById('focalOut').textContent = `${absF} cm`;
  document.getElementById('objectOut').value = `${objectDistance} cm`;
  document.getElementById('objectOut').textContent = `${objectDistance} cm`;
  document.getElementById('heightOut').value = `${objectHeight} cm`;
  document.getElementById('heightOut').textContent = `${objectHeight} cm`;

  const maxD = Math.max(objectDistance, Number.isFinite(imageDistance) ? Math.abs(imageDistance) : objectDistance, 2 * absF);
  const mirrorX = w * .73;
  const scale = Math.min((mirrorX - 30) / (maxD * 1.18), h * .37 / Math.max(objectHeight, Math.abs(imageHeight), 1));
  const axisY = h * .68;
  const objectX = mirrorX - objectDistance * scale;
  const imageX = Number.isFinite(imageDistance) ? mirrorX - imageDistance * scale : mirrorX + 80;
  const objectTipY = axisY - objectHeight * scale;
  const imageTipY = axisY - imageHeight * scale;
  const focusX = mirrorX - f * scale;
  const centerX = mirrorX - 2 * f * scale;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f9fcff'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7b91a6'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(14, axisY); ctx.lineTo(w - 12, axisY); ctx.stroke();
  ctx.setLineDash([4, 4]); ctx.strokeStyle = '#acbdcc';
  ctx.beginPath(); ctx.moveTo(focusX, 20); ctx.lineTo(focusX, h - 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(centerX, 20); ctx.lineTo(centerX, h - 24); ctx.stroke();
  ctx.setLineDash([]);

  // Reflecting surface: concave curves toward the object; convex away from it.
  ctx.strokeStyle = '#1c5e91'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  if (concave) {
    ctx.moveTo(mirrorX, axisY - 92);
    ctx.quadraticCurveTo(mirrorX - 30, axisY, mirrorX, axisY + 92);
  } else {
    ctx.moveTo(mirrorX - 12, axisY - 92);
    ctx.quadraticCurveTo(mirrorX + 19, axisY, mirrorX - 12, axisY + 92);
  }
  ctx.stroke();
  ctx.fillStyle = '#335b7c'; ctx.font = '700 11px "DM Sans",sans-serif';
  ctx.fillText('V', mirrorX - 4, axisY + 17);
  ctx.fillText('F', focusX - 4, axisY + 17);
  ctx.fillText('C', centerX - 4, axisY + 17);
  ctx.fillText('eje principal', 16, axisY - 8);

  drawObject(ctx, objectX, axisY, objectTipY, '#174f83');
  ctx.fillStyle = '#174f83'; ctx.font = '700 11px "DM Sans",sans-serif'; ctx.fillText('objeto', objectX - 20, objectTipY - 9);

  const hitY1 = objectTipY;
  const hit1 = { x: mirrorX, y: hitY1 };
  drawRay(ctx, objectX, objectTipY, hit1.x, hit1.y, '#e2a02a', false);
  if (concave) {
    drawRay(ctx, hit1.x, hit1.y, imageX, imageTipY, '#d45a50', false);
  } else {
    drawRay(ctx, hit1.x, hit1.y, w - 12, hit1.y + (hit1.y - focusX) * .23, '#d45a50', false);
    drawRay(ctx, hit1.x, hit1.y, focusX - (mirrorX - hit1.x) * .55, imageTipY, '#a776bf', true);
  }
  const cDist = centerX - objectX;
  const hit2Y = objectTipY + ((mirrorX - objectX) / (centerX - objectX || 1)) * (axisY - objectTipY);
  drawRay(ctx, objectX, objectTipY, mirrorX, hit2Y, '#178b78', false);
  if (concave && Number.isFinite(imageDistance)) drawRay(ctx, mirrorX, hit2Y, imageX, imageTipY, '#178b78', false);
  else if (!concave) drawRay(ctx, mirrorX, hit2Y, w - 12, hit2Y + (hit2Y - objectTipY) * .8, '#178b78', false);

  if (Number.isFinite(imageDistance)) {
    drawObject(ctx, imageX, axisY, imageTipY, imageDistance < 0 ? '#9468b3' : '#118c79', imageDistance < 0);
    ctx.fillStyle = imageDistance < 0 ? '#82589f' : '#11816f';
    ctx.fillText(imageDistance < 0 ? 'imagen virtual' : 'imagen real', Math.min(w - 94, imageX - 34), imageTipY - 9);
  }
  ctx.fillStyle = '#71869a'; ctx.font = '10px "DM Sans",sans-serif';
  ctx.fillText('Objeto', Math.max(14, objectX - 17), h - 10);
  ctx.fillText('Espejo', mirrorX - 20, h - 10);

  if (!Number.isFinite(imageDistance)) {
    mirrorResults.innerHTML = '<b>Imagen en el infinito.</b><br>El objeto está en el foco; los rayos reflejados salen paralelos.';
  } else {
    const nature = imageDistance > 0 ? 'real, delante del espejo' : 'virtual, detrás del espejo';
    const orientation = magnification < 0 ? 'invertida' : 'derecha';
    mirrorResults.innerHTML = `<b>dᵢ = ${imageDistance.toFixed(2)} cm</b><br>m = ${magnification.toFixed(3)}<br>hᵢ = ${imageHeight.toFixed(2)} cm<br>Imagen ${nature}, ${orientation} y ${Math.abs(magnification) > 1.001 ? 'aumentada' : Math.abs(magnification) < .999 ? 'reducida' : 'del mismo tamaño'}.`;
  }
}
function drawObject(ctx, x, axis, tipY, color, dashed = false) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(x, axis); ctx.lineTo(x, tipY); ctx.stroke();
  if (!dashed) {
    ctx.beginPath(); ctx.moveTo(x, tipY); ctx.lineTo(x - 5, tipY + 9); ctx.lineTo(x + 5, tipY + 9); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawRay(ctx, x1, y1, x2, y2, color, dashed) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}
[mirrorType, focalRange, objectRange, heightRange].forEach(control => {
  control.addEventListener('input', drawMirror);
  control.addEventListener('change', drawMirror);
});

document.getElementById('checkQuiz').addEventListener('click', () => {
  let score = 0;
  const questions = [...document.querySelectorAll('#quiz fieldset')];
  questions.forEach(fieldset => {
    const checked = fieldset.querySelector('input:checked');
    const correct = checked?.value === fieldset.dataset.answer;
    fieldset.classList.toggle('correct', Boolean(checked && correct));
    fieldset.classList.toggle('incorrect', Boolean(checked && !correct));
    if (correct) score++;
  });
  document.getElementById('quizResult').textContent = `${score} de ${questions.length} correctas. ${score === questions.length ? '¡Excelente!' : 'Revisa las preguntas resaltadas y vuelve a intentarlo.'}`;
});
document.getElementById('resetQuiz').addEventListener('click', () => {
  document.querySelectorAll('#quiz input').forEach(input => { input.checked = false; });
  document.querySelectorAll('#quiz fieldset').forEach(fieldset => fieldset.classList.remove('correct', 'incorrect'));
  document.getElementById('quizResult').textContent = '';
});

const initialPage = Number((window.location.hash.match(/pagina-(\d+)/) || [])[1] || 0);
showPage(initialPage);
