'use strict';

const canvas = document.getElementById('rayCanvas');
const context = canvas.getContext('2d');
const predictionCanvas = document.getElementById('predictionCanvas');
const predictionContext = predictionCanvas.getContext('2d');
const controls = {
  type: document.getElementById('mirrorType'),
  focal: document.getElementById('focalRange'),
  object: document.getElementById('objectRange'),
  height: document.getElementById('heightRange')
};
const rows = document.getElementById('measurementRows');
const measurements = [];
const defaultValues = { type: 'concave', focal: '12', object: '36', height: '5' };
const predictionPlot = { left: 52, right: 18, top: 20, bottom: 38, xMax: 72, yMax: 72 };

function calculateImage() {
  const type = controls.type.value;
  const isPlane = type === 'plane';
  const isParabolic = type === 'parabolic';
  const isConcave = type === 'concave' || isParabolic;
  const focalMagnitude = Number(controls.focal.value);
  const focalLength = isPlane ? Infinity : isConcave ? focalMagnitude : -focalMagnitude;
  const objectDistance = Number(controls.object.value);
  const objectHeight = Number(controls.height.value);
  const denominator = objectDistance - focalLength;
  const imageDistance = isPlane
    ? -objectDistance
    : Math.abs(denominator) < 1e-9 ? Infinity : focalLength * objectDistance / denominator;
  const magnification = Number.isFinite(imageDistance) ? -imageDistance / objectDistance : 0;
  return {
    type,
    isPlane,
    isParabolic,
    isConcave,
    focalMagnitude,
    focalLength,
    objectDistance,
    objectHeight,
    imageDistance,
    magnification,
    imageHeight: magnification * objectHeight
  };
}

function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}

function drawLine(x1, y1, x2, y2, color, dashed = false, width = 2) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = width;
  if (dashed) context.setLineDash([5, 4]);
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
  context.restore();
}

function drawPredictionGraph(result) {
  const rect = predictionCanvas.getBoundingClientRect();
  if (!rect.width) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  predictionCanvas.width = Math.round(rect.width * ratio);
  predictionCanvas.height = Math.round(rect.height * ratio);
  predictionContext.setTransform(ratio, 0, 0, ratio, 0, 0);

  const { width, height } = rect;
  const plot = {
    left: predictionPlot.left,
    right: width - predictionPlot.right,
    top: predictionPlot.top,
    bottom: height - predictionPlot.bottom
  };
  const { xMax, yMax } = predictionPlot;
  const plotWidth = plot.right - plot.left;
  const plotHeight = plot.bottom - plot.top;
  const xToPixel = distance => plot.left + distance / xMax * plotWidth;
  const yToPixel = distance => plot.bottom - (distance + yMax) / (2 * yMax) * plotHeight;
  const xTicks = [0, 12, 24, 36, 48, 60, 72];
  const yTicks = [-60, -40, -20, 0, 20, 40, 60];

  predictionContext.clearRect(0, 0, width, height);
  predictionContext.fillStyle = '#fbfdfc';
  predictionContext.fillRect(0, 0, width, height);
  predictionContext.font = '9px "DM Mono", monospace';
  predictionContext.textAlign = 'center';
  predictionContext.textBaseline = 'top';
  predictionContext.lineWidth = 1;
  predictionContext.strokeStyle = '#e8eeea';
  predictionContext.fillStyle = '#718187';

  xTicks.forEach(value => {
    const x = xToPixel(value);
    predictionContext.beginPath();
    predictionContext.moveTo(x, plot.top);
    predictionContext.lineTo(x, plot.bottom);
    predictionContext.stroke();
    predictionContext.fillText(String(value), x, plot.bottom + 5);
  });
  yTicks.forEach(value => {
    const y = yToPixel(value);
    predictionContext.beginPath();
    predictionContext.moveTo(plot.left, y);
    predictionContext.lineTo(plot.right, y);
    predictionContext.stroke();
    predictionContext.textAlign = 'right';
    predictionContext.textBaseline = 'middle';
    predictionContext.fillText(String(value), plot.left - 7, y);
  });

  const zeroY = yToPixel(0);
  predictionContext.strokeStyle = '#70858a';
  predictionContext.lineWidth = 1.4;
  predictionContext.beginPath();
  predictionContext.moveTo(plot.left, zeroY);
  predictionContext.lineTo(plot.right, zeroY);
  predictionContext.stroke();
  predictionContext.textAlign = 'center';
  predictionContext.textBaseline = 'bottom';
  predictionContext.fillStyle = '#536b70';
  predictionContext.font = '9px "DM Mono", monospace';
  predictionContext.fillText('dₒ (cm)', (plot.left + plot.right) / 2, height - 3);
  predictionContext.save();
  predictionContext.translate(12, (plot.top + plot.bottom) / 2);
  predictionContext.rotate(-Math.PI / 2);
  predictionContext.textBaseline = 'top';
  predictionContext.fillText('dᵢ (cm)', 0, 0);
  predictionContext.restore();

  const drawModel = objectDistance => {
    if (result.isPlane) return -objectDistance;
    const denominator = objectDistance - result.focalLength;
    if (Math.abs(denominator) < 1e-6) return NaN;
    return result.focalLength * objectDistance / denominator;
  };

  predictionContext.save();
  predictionContext.beginPath();
  predictionContext.rect(plot.left, plot.top, plotWidth, plotHeight);
  predictionContext.clip();
  if (!result.isPlane && result.isConcave) {
    const asymptoteX = xToPixel(result.focalMagnitude);
    predictionContext.strokeStyle = '#c58b28';
    predictionContext.setLineDash([4, 4]);
    predictionContext.lineWidth = 1;
    predictionContext.beginPath();
    predictionContext.moveTo(asymptoteX, plot.top);
    predictionContext.lineTo(asymptoteX, plot.bottom);
    predictionContext.stroke();
    predictionContext.setLineDash([]);
  }
  predictionContext.strokeStyle = '#168b68';
  predictionContext.lineWidth = 2.5;
  predictionContext.beginPath();
  let drawing = false;
  for (let distance = 0.5; distance <= xMax; distance += 0.25) {
    const imageDistance = drawModel(distance);
    if (!Number.isFinite(imageDistance) || Math.abs(imageDistance) > yMax) {
      drawing = false;
      continue;
    }
    const x = xToPixel(distance);
    const y = yToPixel(imageDistance);
    if (!drawing) predictionContext.moveTo(x, y);
    else predictionContext.lineTo(x, y);
    drawing = true;
  }
  predictionContext.stroke();

  predictionContext.fillStyle = '#1677a8';
  predictionContext.strokeStyle = '#fff';
  predictionContext.lineWidth = 1.5;
  measurements.forEach(point => {
    if (point.focalLength !== result.focalLength) return;
    if (!Number.isFinite(point.imageDistance) || Math.abs(point.imageDistance) > yMax) return;
    const pointX = xToPixel(point.objectDistance);
    const pointY = yToPixel(point.imageDistance);
    predictionContext.beginPath();
    predictionContext.moveTo(pointX, pointY - 8);
    predictionContext.lineTo(pointX + 8, pointY);
    predictionContext.lineTo(pointX, pointY + 8);
    predictionContext.lineTo(pointX - 8, pointY);
    predictionContext.closePath();
    predictionContext.fill();
    predictionContext.stroke();
  });
  if (Number.isFinite(result.imageDistance) && Math.abs(result.imageDistance) <= yMax) {
    const pointX = xToPixel(result.objectDistance);
    const pointY = yToPixel(result.imageDistance);
    predictionContext.fillStyle = '#fff';
    predictionContext.strokeStyle = '#d45743';
    predictionContext.lineWidth = 2;
    predictionContext.beginPath();
    predictionContext.arc(pointX, pointY, 3, 0, Math.PI * 2);
    predictionContext.fill();
    predictionContext.stroke();
  }
  predictionContext.restore();
}

function drawArrowHead(x1, y1, x2, y2, color, size = 8) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  context.save();
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x2, y2);
  context.lineTo(x2 - size * Math.cos(angle - 0.48), y2 - size * Math.sin(angle - 0.48));
  context.lineTo(x2 - size * Math.cos(angle + 0.48), y2 - size * Math.sin(angle + 0.48));
  context.closePath();
  context.fill();
  context.restore();
}

function drawRaySegment(x1, y1, x2, y2, color, dashed = false, width = 2.4, showArrow = true) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = width + (dashed ? 0 : 3);
  context.globalAlpha = dashed ? 0.7 : 0.2;
  context.lineCap = 'round';
  context.shadowColor = color;
  context.shadowBlur = dashed ? 0 : 9;
  if (dashed) context.setLineDash([6, 5]);
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
  context.shadowBlur = 0;
  context.globalAlpha = 1;
  context.lineWidth = width;
  context.stroke();
  context.restore();
  if (!dashed && showArrow) drawArrowHead(x1, y1, x2, y2, color);
}

function drawIncidentRay(x1, y1, surfaceX, surfaceY, color) {
  drawRaySegment(x1, y1, surfaceX, surfaceY, color, false, 2.4, false);
  const dx = surfaceX - x1;
  const dy = surfaceY - y1;
  const length = Math.hypot(dx, dy);
  if (length < 20) return;
  const arrowDistance = Math.min(19, length * 0.3);
  const arrowRatio = (length - arrowDistance) / length;
  drawArrowHead(x1, y1, x1 + dx * arrowRatio, y1 + dy * arrowRatio, color, 7);
}

function drawArrow(x, axis, tipY, color, dashed = false) {
  context.save();
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = 3;
  if (dashed) context.setLineDash([5, 4]);
  context.beginPath();
  context.moveTo(x, axis);
  context.lineTo(x, tipY);
  context.stroke();
  if (!dashed) {
    context.beginPath();
    context.moveTo(x, tipY);
    context.lineTo(x - 5, tipY + 9);
    context.lineTo(x + 5, tipY + 9);
    context.closePath();
    context.fill();
  }
  context.restore();
}

function drawImageRay(startX, startY, vertexX, vertexY, imageX, imageY, color, imageIsVirtual) {
  drawIncidentRay(startX, startY, vertexX, vertexY, '#d4a135');
  if (!imageIsVirtual) {
    drawRaySegment(vertexX, vertexY, imageX, imageY, color);
    return;
  }
  const deltaX = imageX - vertexX;
  if (Math.abs(deltaX) < 1e-9) return;
  const slope = (imageY - vertexY) / deltaX;
  const leftX = Math.max(12, vertexX - 100);
  const leftY = vertexY + slope * (leftX - vertexX);
  drawRaySegment(vertexX, vertexY, leftX, leftY, color);
  drawLine(vertexX, vertexY, imageX, imageY, '#9468b3', true);
}

function mirrorSurfaceX(result, mirrorX, axisY, y, focalPixels) {
  if (result.isPlane) return mirrorX;
  const offset = y - axisY;
  const sag = offset * offset / (4 * focalPixels);
  return mirrorX + (result.isConcave ? -sag : sag);
}

function drawMirrorProfile(result, mirrorX, axisY, height, focalPixels, objectTipY) {
  const extent = Math.max(92, Math.abs(objectTipY - axisY) + 10);
  const topExtent = Math.min(extent, axisY - 20);
  const bottomExtent = Math.min(extent, height - axisY - 22);
  const profile = () => {
    context.beginPath();
    for (let step = 0; step <= 48; step += 1) {
      const y = axisY - topExtent + (topExtent + bottomExtent) * step / 48;
      const x = mirrorSurfaceX(result, mirrorX, axisY, y, focalPixels);
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
  };
  const gradient = context.createLinearGradient(mirrorX - 40, 0, mirrorX + 20, 0);
  gradient.addColorStop(0, '#133b54');
  gradient.addColorStop(0.55, '#3e8096');
  gradient.addColorStop(1, '#d7eff2');
  context.save();
  context.lineCap = 'round';
  context.strokeStyle = gradient;
  context.lineWidth = 12;
  context.shadowColor = 'rgba(24, 82, 105, .35)';
  context.shadowBlur = 11;
  profile();
  context.stroke();
  context.shadowBlur = 0;
  context.strokeStyle = '#f2fbfc';
  context.lineWidth = 3;
  profile();
  context.stroke();
  context.restore();
}

function drawDistanceMarker(x1, x2, y, label, color) {
  if (Math.abs(x2 - x1) < 26) return;
  const startX = Math.min(x1, x2);
  const endX = Math.max(x1, x2);
  drawLine(startX, y - 5, startX, y + 5, color, false, 1.2);
  drawLine(endX, y - 5, endX, y + 5, color, false, 1.2);
  drawLine(startX + 8, y, endX - 8, y, color, false, 1.2);
  drawArrowHead(startX + 9, y, startX, y, color, 6);
  drawArrowHead(endX - 9, y, endX, y, color, 6);
  const midX = (startX + endX) / 2;
  context.save();
  context.font = '9px "DM Mono", monospace';
  const textWidth = context.measureText(label).width;
  context.fillStyle = 'rgba(255,255,255,.92)';
  context.fillRect(midX - textWidth / 2 - 5, y - 15, textWidth + 10, 12);
  context.fillStyle = color;
  context.textAlign = 'center';
  context.fillText(label, midX, y - 6);
  context.restore();
}

function getImageDescription(result) {
  if (result.isPlane) return 'virtual, derecha, igual';
  if (!Number.isFinite(result.imageDistance)) return 'En el infinito';
  const nature = result.imageDistance > 0 ? 'real' : 'virtual';
  const orientation = result.magnification < 0 ? 'invertida' : 'derecha';
  const size = Math.abs(result.magnification) > 1.001
    ? 'aumentada'
    : Math.abs(result.magnification) < 0.999 ? 'reducida' : 'igual';
  return `${nature}, ${orientation}, ${size}`;
}

function drawSimulation() {
  if (!canvas.clientWidth) return;
  const { width, height } = fitCanvas();
  const result = calculateImage();
  const { imageDistance, imageHeight, objectDistance, objectHeight, focalLength } = result;
  const maximumDistance = Math.max(
    objectDistance,
    Number.isFinite(imageDistance) ? Math.abs(imageDistance) : objectDistance,
    2 * result.focalMagnitude
  );
  const mirrorX = width * 0.68;
  const rightRoom = width - mirrorX - 25;
  let scale = Math.min(
    (mirrorX - 32) / (maximumDistance * 1.12),
    height * 0.34 / Math.max(objectHeight, Math.abs(imageHeight), 1)
  );
  if (imageDistance < 0) scale = Math.min(scale, rightRoom / (Math.abs(imageDistance) * 1.12));
  const axisY = height * 0.64;
  const objectX = mirrorX - objectDistance * scale;
  const objectTipY = axisY - objectHeight * scale;
  const focalPixels = result.focalMagnitude * scale;
  const focusX = result.isPlane ? null : mirrorX - focalLength * scale;
  const centerX = result.isPlane || result.isParabolic ? null : mirrorX - 2 * focalLength * scale;
  const imageX = Number.isFinite(imageDistance) ? mirrorX - imageDistance * scale : mirrorX + 80;
  const imageTipY = axisY - imageHeight * scale;
  const virtual = imageDistance < 0;

  context.clearRect(0, 0, width, height);
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, '#f3f8f8');
  background.addColorStop(1, '#fbfdfc');
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.save();
  context.strokeStyle = 'rgba(77, 116, 113, .075)';
  context.lineWidth = 1;
  for (let x = 20; x < width; x += 36) {
    context.beginPath();
    context.moveTo(x, 12);
    context.lineTo(x, height - 18);
    context.stroke();
  }
  for (let y = 24; y < height; y += 36) {
    context.beginPath();
    context.moveTo(12, y);
    context.lineTo(width - 12, y);
    context.stroke();
  }
  context.restore();

  drawLine(14, axisY, width - 12, axisY, '#6d848a', false, 1.6);
  drawArrowHead(width - 30, axisY, width - 12, axisY, '#6d848a', 7);
  if (focusX !== null && focusX > 12 && focusX < width - 12) {
    drawLine(focusX, 20, focusX, height - 34, '#7fb5a7', true, 1.2);
  }
  if (centerX !== null && centerX > 12 && centerX < width - 12) {
    drawLine(centerX, 20, centerX, height - 34, '#abb9b8', true, 1);
  }
  drawMirrorProfile(result, mirrorX, axisY, height, focalPixels, objectTipY);
  context.fillStyle = '#335b7c';
  context.font = '700 10px "DM Mono", monospace';
  const drawAxisMarker = (x, label, color) => {
    if (x === null || x < 12 || x > width - 18) return;
    context.beginPath();
    context.fillStyle = color;
    context.arc(x, axisY, 3.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#335b7c';
    context.fillText(label, x - 4, axisY + 16);
  };
  drawAxisMarker(mirrorX, 'V', '#1477a1');
  if (!result.isPlane) drawAxisMarker(focusX, 'F', '#168b68');
  if (centerX !== null) drawAxisMarker(centerX, 'C', '#768b8e');
  context.fillStyle = '#62777c';
  context.font = '9px "DM Mono", monospace';
  context.fillText('eje principal', 16, axisY - 9);
  context.fillStyle = '#365f77';
  context.font = '600 10px "DM Mono", monospace';
  context.fillText(`${getMirrorLabel(result)} · rayos principales`, 16, 20);

  drawArrow(objectX, axisY, objectTipY, '#174f83');
  context.save();
  context.fillStyle = '#174f83';
  context.beginPath();
  context.arc(objectX, objectTipY, 3.5, 0, Math.PI * 2);
  context.fill();
  context.font = '600 9px "DM Mono", monospace';
  context.fillText('objeto', objectX - 22, objectTipY - 10);
  context.restore();

  if (result.isPlane) {
    drawImageRay(objectX, objectTipY, mirrorX, objectTipY, imageX, imageTipY, '#d45743', true);
    drawImageRay(objectX, objectTipY, mirrorX, axisY, imageX, imageTipY, '#168b68', true);
  } else if (Number.isFinite(imageDistance)) {
    const hitX = mirrorSurfaceX(result, mirrorX, axisY, objectTipY, focalPixels);
    drawImageRay(objectX, objectTipY, hitX, objectTipY, imageX, imageTipY, '#d45743', virtual);
    drawImageRay(objectX, objectTipY, mirrorX, axisY, imageX, imageTipY, '#168b68', virtual);
  } else {
    const raySlope = (axisY - objectTipY) / (focusX - mirrorX);
    const reflectedEndX = Math.max(12, mirrorX - 100);
    const hitX = mirrorSurfaceX(result, mirrorX, axisY, objectTipY, focalPixels);
    const firstEndY = objectTipY + raySlope * (reflectedEndX - hitX);
    const secondEndY = axisY + raySlope * (reflectedEndX - mirrorX);
    drawIncidentRay(objectX, objectTipY, hitX, objectTipY, '#d4a135');
    drawRaySegment(hitX, objectTipY, reflectedEndX, firstEndY, '#d45743');
    drawIncidentRay(objectX, objectTipY, mirrorX, axisY, '#d4a135');
    drawRaySegment(mirrorX, axisY, reflectedEndX, secondEndY, '#168b68');
  }

  if (Number.isFinite(imageDistance)) {
    drawArrow(imageX, axisY, imageTipY, virtual ? '#9468b3' : '#168b68', virtual);
    context.save();
    context.fillStyle = virtual ? '#82589f' : '#11816f';
    context.beginPath();
    context.arc(imageX, imageTipY, 3.5, 0, Math.PI * 2);
    context.fill();
    context.font = '600 9px "DM Mono", monospace';
    context.fillText(virtual ? 'imagen virtual' : 'imagen real', Math.min(width - 100, imageX - 40), imageTipY - 10);
    context.restore();
  } else {
    context.fillStyle = '#71869a';
    context.font = '600 10px "DM Mono", monospace';
    context.fillText('Rayos paralelos: imagen en el infinito', Math.max(10, mirrorX - 190), 30);
  }

  drawDistanceMarker(objectX, mirrorX, Math.min(height - 41, axisY + 38), `dₒ = ${objectDistance} cm`, '#5b7782');
  if (Number.isFinite(imageDistance)) {
    drawDistanceMarker(mirrorX, imageX, Math.min(height - 19, axisY + 59), `dᵢ = ${imageDistance.toFixed(1)} cm`, virtual ? '#9468b3' : '#168b68');
  }
  context.fillStyle = '#71869a';
  context.font = '9px "DM Mono", monospace';
  context.fillText('BANCO ÓPTICO · APROXIMACIÓN PARAXIAL', 14, height - 8);

  document.getElementById('mirrorReadout').textContent = result.isPlane
    ? 'Plano'
    : result.isParabolic ? 'Parabólico' : result.isConcave ? 'Cóncavo' : 'Convexo';
  document.getElementById('focalOutput').textContent = result.isPlane ? 'No aplica' : `${result.focalMagnitude} cm`;
  controls.focal.disabled = result.isPlane;
  document.getElementById('objectOutput').textContent = `${objectDistance} cm`;
  document.getElementById('heightOutput').textContent = `${objectHeight} cm`;
  document.getElementById('imageDistance').textContent = Number.isFinite(imageDistance)
    ? `${imageDistance > 0 ? '+' : ''}${imageDistance.toFixed(2)} cm`
    : '∞';
  document.getElementById('magnification').textContent = Number.isFinite(imageDistance)
    ? `${result.magnification > 0 ? '+' : ''}${result.magnification.toFixed(3)}`
    : '—';
  document.getElementById('imageHeight').textContent = Number.isFinite(imageDistance)
    ? `${imageHeight > 0 ? '+' : ''}${imageHeight.toFixed(2)} cm`
    : '—';
  document.getElementById('imageNature').textContent = getImageDescription(result);
  drawPredictionGraph(result);
}

function getMirrorLabel(result) {
  if (result.isPlane) return 'Plano';
  if (result.isParabolic) return 'Parabólico';
  return result.isConcave ? 'Cóncavo esférico' : 'Convexo esférico';
}

function updateRows() {
  if (!measurements.length) {
    rows.innerHTML = '<tr class="empty-row"><td colspan="8">Ajusta los controles y registra una configuración para iniciar la comparación.</td></tr>';
    return;
  }
  rows.innerHTML = measurements.map((point, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${getMirrorLabel(point)}</td>
      <td>${Number.isFinite(point.focalLength) ? point.focalLength.toFixed(1) : '∞'}</td>
      <td>${point.objectDistance.toFixed(1)}</td>
      <td>${Number.isFinite(point.imageDistance) ? point.imageDistance.toFixed(2) : '∞'}</td>
      <td>${Number.isFinite(point.imageDistance) ? point.magnification.toFixed(3) : '—'}</td>
      <td>${Number.isFinite(point.imageDistance) ? point.imageHeight.toFixed(2) : '—'}</td>
      <td>${getImageDescription(point)}</td>
    </tr>`).join('');
}

function csvEscape(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function exportCsv() {
  if (!measurements.length) {
    document.getElementById('liveStatus').textContent = 'NO HAY DATOS PARA EXPORTAR';
    return;
  }
  const header = ['espejo', 'focal_cm', 'objeto_cm', 'imagen_cm', 'aumento', 'altura_imagen_cm', 'clasificacion'];
  const lines = [header, ...measurements.map(point => [
    getMirrorLabel(point).toLocaleLowerCase('es'),
    Number.isFinite(point.focalLength) ? point.focalLength : 'infinito',
    point.objectDistance,
    Number.isFinite(point.imageDistance) ? point.imageDistance : 'infinito',
    Number.isFinite(point.imageDistance) ? point.magnification : '',
    Number.isFinite(point.imageDistance) ? point.imageHeight : '',
    getImageDescription(point)
  ])].map(line => line.map(csvEscape).join(','));
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'mediciones-espejos.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  document.getElementById('liveStatus').textContent = 'DATOS EXPORTADOS';
}

const waveCanvas = document.getElementById('waveCanvas');
const waveContext = waveCanvas.getContext('2d');
const waveControls = {
  wavelength: document.getElementById('waveWavelength'),
  separation: document.getElementById('waveSeparation'),
  distance: document.getElementById('waveDistance')
};
const spanishNumber = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function drawWavePattern(fringeSpacingMm) {
  const rect = waveCanvas.getBoundingClientRect();
  if (!rect.width) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  waveCanvas.width = Math.round(rect.width * ratio);
  waveCanvas.height = Math.round(rect.height * ratio);
  waveContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  const { width, height } = rect;
  const left = 34;
  const right = width - 16;
  const plotWidth = Math.max(1, right - left);
  const beta = Math.max(fringeSpacingMm, 0.01);
  const range = 20;
  const screenY = 30;
  const screenHeight = 38;
  const plotTop = 112;
  const plotBottom = height - 31;
  const plotHeight = Math.max(1, plotBottom - plotTop);

  waveContext.clearRect(0, 0, width, height);
  waveContext.fillStyle = '#fbfdfc';
  waveContext.fillRect(0, 0, width, height);
  waveContext.fillStyle = '#5c7278';
  waveContext.font = '500 10px "DM Mono", monospace';
  waveContext.fillText('Franjas sobre la pantalla', left, 18);

  for (let pixel = 0; pixel <= plotWidth; pixel += 1) {
    const position = (pixel / plotWidth * 2 - 1) * range;
    const intensity = Math.cos(Math.PI * position / beta) ** 2;
    waveContext.fillStyle = `rgba(22, 119, 168, ${0.08 + 0.92 * intensity})`;
    waveContext.fillRect(left + pixel, screenY, 1.2, screenHeight);
  }
  waveContext.strokeStyle = '#d5e0dc';
  waveContext.strokeRect(left, screenY, plotWidth, screenHeight);

  waveContext.fillStyle = '#5c7278';
  waveContext.fillText('Perfil de intensidad normalizada', left, 96);
  waveContext.strokeStyle = '#c9d6d1';
  waveContext.lineWidth = 1;
  waveContext.beginPath();
  waveContext.moveTo(left, plotTop);
  waveContext.lineTo(left, plotBottom);
  waveContext.lineTo(right, plotBottom);
  waveContext.stroke();
  waveContext.fillStyle = '#718187';
  waveContext.font = '9px "DM Mono", monospace';
  waveContext.fillText('1', 18, plotTop + 4);
  waveContext.fillText('−20 mm', left, height - 10);
  waveContext.fillText('+20 mm', Math.max(left, right - 54), height - 10);

  waveContext.beginPath();
  for (let pixel = 0; pixel <= plotWidth; pixel += 1) {
    const position = (pixel / plotWidth * 2 - 1) * range;
    const intensity = Math.cos(Math.PI * position / beta) ** 2;
    const x = left + pixel;
    const y = plotBottom - intensity * plotHeight;
    if (pixel === 0) waveContext.moveTo(x, y);
    else waveContext.lineTo(x, y);
  }
  waveContext.strokeStyle = '#1677a8';
  waveContext.lineWidth = 2;
  waveContext.stroke();
  const centerX = left + plotWidth / 2;
  waveContext.save();
  waveContext.setLineDash([4, 4]);
  waveContext.strokeStyle = '#d45743';
  waveContext.beginPath();
  waveContext.moveTo(centerX, screenY - 4);
  waveContext.lineTo(centerX, plotBottom);
  waveContext.stroke();
  waveContext.strokeStyle = '#168b68';
  for (const order of [-1, 1]) {
    const fringeX = centerX + order * beta / (2 * range) * plotWidth;
    if (fringeX < left || fringeX > right) continue;
    waveContext.beginPath();
    waveContext.moveTo(fringeX, screenY - 4);
    waveContext.lineTo(fringeX, plotBottom);
    waveContext.stroke();
  }
  waveContext.restore();
}

function updateWaveOptics() {
  const wavelengthNm = Number(waveControls.wavelength.value);
  const separationMm = Number(waveControls.separation.value);
  const distanceM = Number(waveControls.distance.value);
  const fringeSpacingMm = wavelengthNm * 1e-9 * distanceM / (separationMm * 1e-3) * 1e3;
  document.getElementById('waveWavelengthOut').textContent = `${wavelengthNm} nm`;
  document.getElementById('waveSeparationOut').textContent = `${spanishNumber.format(separationMm)} mm`;
  document.getElementById('waveDistanceOut').textContent = `${spanishNumber.format(distanceM)} m`;
  document.getElementById('fringeSpacing').textContent = `${spanishNumber.format(fringeSpacingMm)} mm`;
  drawWavePattern(fringeSpacingMm);
}

Object.values(controls).forEach(control => {
  control.addEventListener('input', drawSimulation);
  control.addEventListener('change', drawSimulation);
});

document.querySelectorAll('[data-preset]').forEach(button => {
  button.addEventListener('click', () => {
    const presets = {
      plane: { type: 'plane', focal: 12, object: 36 },
      'concave-outside': { type: 'concave', focal: 12, object: 36 },
      'concave-between': { type: 'concave', focal: 12, object: 18 },
      'concave-focus': { type: 'concave', focal: 12, object: 12 },
      convex: { type: 'convex', focal: 12, object: 36 },
      parabolic: { type: 'parabolic', focal: 12, object: 36 }
    };
    const preset = presets[button.dataset.preset];
    controls.type.value = preset.type;
    controls.focal.value = preset.focal;
    controls.object.value = preset.object;
    document.querySelectorAll('[data-preset]').forEach(item => item.classList.toggle('active', item === button));
    drawSimulation();
  });
});

document.getElementById('recordMeasurement').addEventListener('click', () => {
  const prediction = calculateImage();
  measurements.push(prediction);
  updateRows();
  drawPredictionGraph(prediction);
  document.getElementById('liveStatus').textContent = 'CONFIGURACIÓN REGISTRADA';
});
document.getElementById('clearMeasurements').addEventListener('click', () => {
  measurements.length = 0;
  updateRows();
  drawPredictionGraph(calculateImage());
  document.getElementById('liveStatus').textContent = 'REGISTRO LIMPIADO';
});
document.getElementById('exportCsv').addEventListener('click', exportCsv);
document.getElementById('resetSimulation').addEventListener('click', () => {
  controls.type.value = defaultValues.type;
  controls.focal.value = defaultValues.focal;
  controls.object.value = defaultValues.object;
  controls.height.value = defaultValues.height;
  document.querySelectorAll('[data-preset]').forEach(button => button.classList.remove('active'));
  drawSimulation();
  document.getElementById('liveStatus').textContent = 'SIMULACIÓN RESTABLECIDA';
});
document.getElementById('btnFullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.error('No fue posible cambiar a pantalla completa.', error);
    document.getElementById('liveStatus').textContent = 'PANTALLA COMPLETA NO DISPONIBLE';
  }
});
window.addEventListener('resize', drawSimulation);
window.addEventListener('resize', updateWaveOptics);

predictionCanvas.addEventListener('click', event => {
  const rect = predictionCanvas.getBoundingClientRect();
  const plotWidth = rect.width - predictionPlot.left - predictionPlot.right;
  const clickedX = event.clientX - rect.left;
  if (clickedX < predictionPlot.left || clickedX > rect.width - predictionPlot.right) return;

  const distance = (clickedX - predictionPlot.left) / plotWidth * predictionPlot.xMax;
  const minimum = Number(controls.object.min);
  const maximum = Number(controls.object.max);
  controls.object.value = String(Math.min(maximum, Math.max(minimum, Math.round(distance))));
  controls.object.dispatchEvent(new Event('input', { bubbles: true }));
});

predictionCanvas.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const step = Number(controls.object.step) || 1;
  const direction = event.key === 'ArrowRight' ? 1 : -1;
  const minimum = Number(controls.object.min);
  const maximum = Number(controls.object.max);
  const nextDistance = Number(controls.object.value) + direction * step;
  controls.object.value = String(Math.min(maximum, Math.max(minimum, nextDistance)));
  controls.object.dispatchEvent(new Event('input', { bubbles: true }));
});

drawSimulation();
Object.values(waveControls).forEach(control => {
  control.addEventListener('input', updateWaveOptics);
  control.addEventListener('change', updateWaveOptics);
});
updateWaveOptics();
