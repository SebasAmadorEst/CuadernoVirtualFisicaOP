'use strict';

const materials = {
  air: { label: 'aire', a: 1.00027, b: 0.000002 },
  water: { label: 'agua', a: 1.319, b: 0.0038 },
  glass: { label: 'vidrio crown', a: 1.504, b: 0.0042 },
  acrylic: { label: 'acrílico', a: 1.476, b: 0.001 },
  diamond: { label: 'diamante', a: 2.37, b: 0.015 }
};

const elements = {
  medium1: document.getElementById('medium1'),
  medium2: document.getElementById('medium2'),
  custom1Wrap: document.getElementById('custom1Wrap'),
  custom2Wrap: document.getElementById('custom2Wrap'),
  customN1: document.getElementById('customN1'),
  customN2: document.getElementById('customN2'),
  incidence: document.getElementById('incidenceRange'),
  wavelength: document.getElementById('wavelengthRange'),
  polarization: document.getElementById('polarization'),
  intensity: document.getElementById('incidentIntensity'),
  rayCanvas: document.getElementById('rayCanvas'),
  reflectanceCanvas: document.getElementById('reflectanceCanvas'),
  fitCanvas: document.getElementById('snellFitCanvas')
};

const rayContext = elements.rayCanvas.getContext('2d');
const reflectanceContext = elements.reflectanceCanvas.getContext('2d');
const fitContext = elements.fitCanvas.getContext('2d');
const measurements = [];
let animationEnabled = true;
let animationPhase = 0;
let lastFrame = 0;

function refractiveIndex(selection, customInput, wavelengthNm) {
  if (selection.value === 'custom') return Math.min(3, Math.max(1, Number(customInput.value) || 1));
  const material = materials[selection.value];
  const wavelengthMicrometers = wavelengthNm / 1000;
  return material.a + material.b / (wavelengthMicrometers * wavelengthMicrometers);
}

function getOpticalState(angleDegrees = Number(elements.incidence.value)) {
  const wavelength = Number(elements.wavelength.value);
  const n1 = refractiveIndex(elements.medium1, elements.customN1, wavelength);
  const n2 = refractiveIndex(elements.medium2, elements.customN2, wavelength);
  const theta1 = angleDegrees * Math.PI / 180;
  const sineTheta2 = n1 * Math.sin(theta1) / n2;
  const totalInternalReflection = sineTheta2 > 1 + 1e-10;
  const theta2 = totalInternalReflection ? null : Math.asin(Math.min(1, Math.max(-1, sineTheta2)));
  const critical = n1 > n2 ? Math.asin(n2 / n1) : null;
  const brewster = Math.atan(n2 / n1);
  const cosine1 = Math.cos(theta1);
  const cosine2 = theta2 === null ? 0 : Math.cos(theta2);
  let reflectanceS = 1;
  let reflectanceP = 1;

  if (!totalInternalReflection) {
    const denominatorS = n1 * cosine1 + n2 * cosine2;
    const denominatorP = n2 * cosine1 + n1 * cosine2;
    const amplitudeS = denominatorS === 0 ? 1 : (n1 * cosine1 - n2 * cosine2) / denominatorS;
    const amplitudeP = denominatorP === 0 ? 1 : (n2 * cosine1 - n1 * cosine2) / denominatorP;
    reflectanceS = amplitudeS * amplitudeS;
    reflectanceP = amplitudeP * amplitudeP;
  }

  const polarization = elements.polarization.value;
  const reflectance = polarization === 's'
    ? reflectanceS
    : polarization === 'p'
      ? reflectanceP
      : (reflectanceS + reflectanceP) / 2;
  const transmittance = 1 - reflectance;
  const intensity = Number(elements.intensity.value);

  return {
    n1, n2, theta1, theta2, critical, brewster, reflectanceS, reflectanceP,
    reflectance, transmittance, transmittedIntensity: intensity * transmittance,
    totalInternalReflection, angleDegrees, wavelength, intensity,
    polarization: elements.polarization.value
  };
}

function formatDegrees(radians) {
  return radians === null ? 'No aplica' : `${(radians * 180 / Math.PI).toFixed(2)}°`;
}

function updateCustomFields() {
  elements.custom1Wrap.classList.toggle('hidden', elements.medium1.value !== 'custom');
  elements.custom2Wrap.classList.toggle('hidden', elements.medium2.value !== 'custom');
}

function updateReadouts(state) {
  const percentReflectance = state.reflectance * 100;
  const percentTransmittance = state.transmittance * 100;
  const theta2 = document.getElementById('theta2Value');
  theta2.textContent = state.totalInternalReflection ? 'RIT' : formatDegrees(state.theta2);
  document.getElementById('criticalValue').textContent = formatDegrees(state.critical);
  document.getElementById('brewsterValue').textContent = formatDegrees(state.brewster);
  document.getElementById('interfaceState').textContent = state.totalInternalReflection ? 'Reflexión total' : 'Refracción';
  document.getElementById('readoutIncidence').innerHTML = `${state.angleDegrees.toFixed(1)} <small>°</small>`;
  document.getElementById('incidenceOutput').textContent = `${state.angleDegrees.toFixed(1)}°`;
  document.getElementById('wavelengthOutput').textContent = `${state.wavelength} nm`;
  document.getElementById('heroWavelength').innerHTML = `${state.wavelength} <small>nm</small>`;
  document.getElementById('intensityOutput').textContent = `${state.intensity.toFixed(1)} mW/cm²`;
  document.getElementById('reflectanceValue').textContent = `${percentReflectance.toFixed(2)} %`;
  document.getElementById('transmittanceValue').textContent = `${percentTransmittance.toFixed(2)} %`;
  document.getElementById('reflectanceBar').style.width = `${percentReflectance}%`;
  document.getElementById('transmittanceBar').style.width = `${percentTransmittance}%`;
  document.getElementById('rsValue').textContent = `${state.reflectanceS.toFixed(4)} · ${(state.reflectanceS * 100).toFixed(2)} %`;
  document.getElementById('rpValue').textContent = `${state.reflectanceP.toFixed(4)} · ${(state.reflectanceP * 100).toFixed(2)} %`;
  document.getElementById('intensityValue').textContent = `${state.transmittedIntensity.toFixed(3)} mW/cm²`;
  document.getElementById('energyBalance').textContent = `${(state.reflectance + state.transmittance).toFixed(4)}`;
  document.getElementById('recordMeasurement').disabled = state.totalInternalReflection;

  const status = document.getElementById('liveStatus');
  status.textContent = state.totalInternalReflection ? 'REFLEXIÓN INTERNA TOTAL' : 'SIMULACIÓN ACTIVA';
  const note = document.getElementById('physicsNote');
  if (state.totalInternalReflection) {
    note.innerHTML = `\\(\\theta_1>\\theta_c=${formatDegrees(state.critical)}\\). En este modelo ideal no hay potencia transmitida propagante; toda la potencia se refleja.`;
  } else if (state.critical !== null && Math.abs(state.angleDegrees - state.critical * 180 / Math.PI) < .35) {
    note.innerHTML = 'Incidencia crítica: \\(\\theta_1=\\theta_c\\); el rayo transmitido es rasante a la interfaz. Al aumentar \\(\\theta_1\\) aparece reflexión interna total.';
  } else if (state.polarization === 'p' && Math.abs(state.angleDegrees - state.brewster * 180 / Math.PI) < .5) {
    note.innerHTML = 'Cerca del ángulo de Brewster se cumple \\(R_p\\approx0\\): la luz reflejada queda linealmente polarizada.';
  } else {
    const direction = state.n2 > state.n1 ? 'hacia la normal' : state.n2 < state.n1 ? 'alejándose de la normal' : 'sin desviación angular';
    note.innerHTML = `\\(\\theta_2=${formatDegrees(state.theta2)}\\). El rayo transmitido se propaga ${direction}. Para medios ideales, \\(R+T=1\\).`;
  }
  typesetPhysicsNote(note);
}

function typesetPhysicsNote(note) {
  const mathJax = window.MathJax;
  if (!mathJax?.typesetPromise || !mathJax.startup?.promise) return;
  mathJax.startup.promise
    .then(() => {
      mathJax.typesetClear([note]);
      return mathJax.typesetPromise([note]);
    })
    .catch(error => console.error('No fue posible presentar las fórmulas LaTeX.', error));
}

function fitCanvas(canvas, context) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width: rect.width, height: rect.height };
}

function rayColor(wavelength) {
  const hue = 270 - (wavelength - 380) / (700 - 380) * 270;
  return `hsl(${hue} 78% 45%)`;
}

function drawArrow(context, startX, startY, endX, endY, color, width = 3) {
  const angle = Math.atan2(endY - startY, endX - startX);
  context.save();
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = width + 3;
  context.globalAlpha = 0.18;
  context.shadowColor = color;
  context.shadowBlur = 9;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.stroke();
  context.shadowBlur = 0;
  context.globalAlpha = 1;
  context.lineWidth = width;
  context.stroke();
  context.beginPath();
  context.moveTo(endX, endY);
  context.lineTo(endX - 10 * Math.cos(angle - .42), endY - 10 * Math.sin(angle - .42));
  context.lineTo(endX - 10 * Math.cos(angle + .42), endY - 10 * Math.sin(angle + .42));
  context.closePath();
  context.fill();
  context.restore();
}

function drawRayDiagram(state) {
  const { width, height } = fitCanvas(elements.rayCanvas, rayContext);
  const context = rayContext;
  const interfaceY = height * .54;
  const interfaceX = width * .51;
  const rayLength = Math.min(width * .36, height * .39);
  const angle = state.theta1;
  const ray = rayColor(state.wavelength);
  const upper = context.createLinearGradient(0, 0, 0, interfaceY);
  upper.addColorStop(0, '#f8fbfd');
  upper.addColorStop(1, '#eaf2f4');
  const lower = context.createLinearGradient(0, interfaceY, 0, height);
  lower.addColorStop(0, '#e8f4ef');
  lower.addColorStop(1, '#f4f8f6');
  context.clearRect(0, 0, width, height);
  context.fillStyle = upper;
  context.fillRect(0, 0, width, interfaceY);
  context.fillStyle = lower;
  context.fillRect(0, interfaceY, width, height - interfaceY);
  context.save();
  context.strokeStyle = 'rgba(57, 103, 140, .055)';
  context.lineWidth = 1;
  for (let x = 20; x < width; x += 34) {
    context.beginPath(); context.moveTo(x, 12); context.lineTo(x, height - 12); context.stroke();
  }
  context.restore();

  context.fillStyle = '#62777c';
  context.font = '500 11px "DM Mono", monospace';
  context.fillText(`${materialLabel(elements.medium1.value)} · n₁ = ${state.n1.toFixed(4)}`, 16, 23);
  context.fillText(`${materialLabel(elements.medium2.value)} · n₂ = ${state.n2.toFixed(4)}`, 16, height - 15);
  context.strokeStyle = '#6d8da0';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(0, interfaceY);
  context.lineTo(width, interfaceY);
  context.stroke();
  context.strokeStyle = 'rgba(255,255,255,.9)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, interfaceY + 2);
  context.lineTo(width, interfaceY + 2);
  context.stroke();
  context.save();
  context.setLineDash([5, 5]);
  context.strokeStyle = '#7b8b91';
  context.beginPath();
  context.moveTo(interfaceX, 15);
  context.lineTo(interfaceX, height - 15);
  context.stroke();
  context.restore();
  context.fillStyle = '#62777c';
  context.font = '9px "DM Mono", monospace';
  context.fillText('normal', interfaceX + 7, 17);

  const startX = interfaceX - Math.sin(angle) * rayLength;
  const startY = interfaceY - Math.cos(angle) * rayLength;
  drawArrow(context, startX, startY, interfaceX, interfaceY, ray, 3.2);
  drawArrow(
    context,
    interfaceX,
    interfaceY,
    interfaceX + Math.sin(angle) * rayLength,
    interfaceY - Math.cos(angle) * rayLength,
    '#d45743',
    2.5
  );
  if (state.theta2 !== null) {
    const transmissionLength = Math.min(rayLength, (height - interfaceY - 20) / Math.max(Math.cos(state.theta2), .08));
    drawArrow(
      context,
      interfaceX,
      interfaceY,
      interfaceX + Math.sin(state.theta2) * transmissionLength,
      interfaceY + Math.cos(state.theta2) * transmissionLength,
      '#168b68',
      3
    );
  }

  drawAngle(context, interfaceX, interfaceY, -Math.PI / 2 - angle, -Math.PI / 2, 34, '#b58322');
  drawAngle(context, interfaceX, interfaceY, -Math.PI / 2, -Math.PI / 2 + angle, 24, '#d45743');
  if (state.theta2 !== null) {
    drawAngle(context, interfaceX, interfaceY, Math.PI / 2 - state.theta2, Math.PI / 2, 30, '#168b68');
  }
  context.fillStyle = '#30474c';
  context.font = '600 11px "DM Mono", monospace';
  context.fillText(`θ₁ ${state.angleDegrees.toFixed(1)}°`, interfaceX - 76, interfaceY - 40);
  context.fillText(`θᵣ ${state.angleDegrees.toFixed(1)}°`, interfaceX + 12, interfaceY - 34);
  if (state.theta2 !== null) context.fillText(`θ₂ ${(state.theta2 * 180 / Math.PI).toFixed(1)}°`, interfaceX + 12, interfaceY + 45);
  if (state.critical !== null) {
    context.fillStyle = '#75868b';
    context.font = '9px "DM Mono", monospace';
    context.fillText(`θc ${formatDegrees(state.critical)}`, Math.max(14, interfaceX - 79), height - 17);
  }

  if (animationEnabled) {
    const pulse = (animationPhase % 1);
    const dotX = startX + (interfaceX - startX) * pulse;
    const dotY = startY + (interfaceY - startY) * pulse;
    context.beginPath();
    context.arc(dotX, dotY, 3.2, 0, Math.PI * 2);
    context.fillStyle = '#fff';
    context.fill();
    context.beginPath();
    context.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
    context.strokeStyle = ray;
    context.lineWidth = 1.2;
    context.stroke();
  }
}

function drawAngle(context, x, y, start, end, radius, color) {
  context.beginPath();
  context.arc(x, y, radius, start, end);
  context.strokeStyle = color;
  context.lineWidth = 1.7;
  context.stroke();
}

function materialLabel(value) {
  return value === 'custom' ? 'medio personalizado' : materials[value].label;
}

function fresnelAtAngle(n1, n2, angle) {
  const sinTheta2 = n1 * Math.sin(angle) / n2;
  if (sinTheta2 > 1 + 1e-10) return { s: 1, p: 1, average: 1 };
  const theta2 = Math.asin(Math.min(1, Math.max(-1, sinTheta2)));
  const cosine1 = Math.cos(angle);
  const cosine2 = Math.cos(theta2);
  const denominatorS = n1 * cosine1 + n2 * cosine2;
  const denominatorP = n2 * cosine1 + n1 * cosine2;
  const amplitudeS = denominatorS === 0 ? 1 : (n1 * cosine1 - n2 * cosine2) / denominatorS;
  const amplitudeP = denominatorP === 0 ? 1 : (n2 * cosine1 - n1 * cosine2) / denominatorP;
  const s = amplitudeS * amplitudeS;
  const p = amplitudeP * amplitudeP;
  return { s, p, average: (s + p) / 2 };
}

function drawChartGrid(context, width, height, padding, yLabels) {
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  context.strokeStyle = '#e6ece8';
  context.fillStyle = '#80918b';
  context.lineWidth = 1;
  context.font = '8px "DM Mono", monospace';
  yLabels.forEach((value, index) => {
    const y = padding.top + plotHeight * index / (yLabels.length - 1);
    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
    context.textAlign = 'right';
    context.fillText(value, padding.left - 7, y + 3);
  });
  context.strokeStyle = '#9aa9a2';
  context.beginPath();
  context.moveTo(padding.left, padding.top);
  context.lineTo(padding.left, height - padding.bottom);
  context.lineTo(width - padding.right, height - padding.bottom);
  context.stroke();
  return { plotWidth, plotHeight };
}

function drawReflectanceGraph(state) {
  const { width, height } = fitCanvas(elements.reflectanceCanvas, reflectanceContext);
  const context = reflectanceContext;
  const padding = { top: 14, right: 12, bottom: 30, left: 39 };
  context.clearRect(0, 0, width, height);
  const { plotWidth, plotHeight } = drawChartGrid(context, width, height, padding, ['1.0', '0.75', '0.5', '0.25', '0']);
  const x = degrees => padding.left + degrees / 90 * plotWidth;
  const y = value => padding.top + (1 - value) * plotHeight;
  const wavelength = Number(elements.wavelength.value);
  const n1 = refractiveIndex(elements.medium1, elements.customN1, wavelength);
  const n2 = refractiveIndex(elements.medium2, elements.customN2, wavelength);
  const curves = [
    { key: 's', color: '#1677a8', dash: [] },
    { key: 'p', color: '#d45743', dash: [4, 3] },
    { key: 'average', color: '#168b68', dash: [] }
  ];
  curves.forEach(curve => {
    context.beginPath();
    context.strokeStyle = curve.color;
    context.lineWidth = curve.key === 'average' ? 2.4 : 1.6;
    context.setLineDash(curve.dash);
    for (let degree = 0; degree <= 89.5; degree += .5) {
      const values = fresnelAtAngle(n1, n2, degree * Math.PI / 180);
      const px = x(degree);
      const py = y(values[curve.key]);
      if (degree === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.stroke();
  });
  context.setLineDash([]);

  const brewsterAngle = Math.atan(n2 / n1) * 180 / Math.PI;
  context.save();
  context.setLineDash([2, 4]);
  context.strokeStyle = 'rgba(197, 139, 40, .8)';
  context.beginPath();
  context.moveTo(x(brewsterAngle), padding.top);
  context.lineTo(x(brewsterAngle), height - padding.bottom);
  context.stroke();
  context.restore();

  const criticalAngle = n1 > n2 ? Math.asin(n2 / n1) * 180 / Math.PI : null;
  if (criticalAngle !== null) {
    context.save();
    context.setLineDash([4, 4]);
    context.strokeStyle = 'rgba(106, 119, 124, .65)';
    context.beginPath();
    context.moveTo(x(criticalAngle), padding.top);
    context.lineTo(x(criticalAngle), height - padding.bottom);
    context.stroke();
    context.restore();
  }

  const currentX = x(state.angleDegrees);
  const currentY = y(state.reflectance);
  context.beginPath();
  context.arc(currentX, currentY, 4, 0, Math.PI * 2);
  context.fillStyle = '#172d33';
  context.fill();
  context.fillStyle = '#718187';
  context.font = '8px "DM Mono", monospace';
  context.textAlign = 'center';
  [0, 15, 30, 45, 60, 75, 90].forEach(degree => context.fillText(String(degree), x(degree), height - 12));
  context.fillText('θ₁ (°)', padding.left + plotWidth / 2, height - 2);
  context.textAlign = 'left';
}

function measurementsForCurrentMedium() {
  const state = getOpticalState();
  return measurements.filter(point =>
    point.wavelength === state.wavelength &&
    Math.abs(point.n1 - state.n1) < 1e-6 &&
    Math.abs(point.n2 - state.n2) < 1e-6
  );
}

function drawFitGraph() {
  const { width, height } = fitCanvas(elements.fitCanvas, fitContext);
  const context = fitContext;
  const padding = { top: 15, right: 18, bottom: 31, left: 43 };
  context.clearRect(0, 0, width, height);
  const { plotWidth, plotHeight } = drawChartGrid(context, width, height, padding, ['1.0', '0.75', '0.5', '0.25', '0']);
  const x = value => padding.left + value * plotWidth;
  const y = value => padding.top + (1 - value) * plotHeight;
  context.fillStyle = '#80918b';
  context.font = '8px "DM Mono", monospace';
  context.textAlign = 'center';
  [0, .25, .5, .75, 1].forEach(value => context.fillText(value.toFixed(2), x(value), height - 13));
  context.fillText('sin θ₂', padding.left + plotWidth / 2, height - 2);

  const state = getOpticalState();
  const theoreticalSlope = state.n2 / state.n1;
  const maxX = Math.min(1, 1 / theoreticalSlope);
  context.save();
  context.setLineDash([5, 4]);
  context.strokeStyle = '#91a59a';
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(x(0), y(0));
  context.lineTo(x(maxX), y(theoreticalSlope * maxX));
  context.stroke();
  context.restore();

  const valid = measurementsForCurrentMedium().filter(point => Number.isFinite(point.theta2));
  if (valid.length >= 2) {
    const sumXX = valid.reduce((sum, point) => sum + point.sinTheta2 ** 2, 0);
    const slope = sumXX === 0 ? 0 : valid.reduce((sum, point) => sum + point.sinTheta2 * point.sinTheta1, 0) / sumXX;
    const lineX = Math.min(1, 1 / slope);
    context.strokeStyle = '#168b68';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x(0), y(0));
    context.lineTo(x(lineX), y(slope * lineX));
    context.stroke();
  }
  valid.forEach(point => {
    context.beginPath();
    context.arc(x(point.sinTheta2), y(point.sinTheta1), 3.6, 0, Math.PI * 2);
    context.fillStyle = '#1677a8';
    context.fill();
  });
  context.textAlign = 'left';
}

function updateRegression() {
  const valid = measurementsForCurrentMedium().filter(point => Number.isFinite(point.theta2));
  const slopeValue = document.getElementById('slopeValue');
  const theorySlope = document.getElementById('theorySlope');
  const slopeError = document.getElementById('slopeError');
  const dataStatus = document.getElementById('dataStatus');
  const state = getOpticalState();
  const expected = state.n2 / state.n1;
  theorySlope.textContent = expected.toFixed(4);
  if (!valid.length) {
    slopeValue.textContent = '—';
    slopeError.textContent = '—';
    dataStatus.textContent = measurements.length
      ? 'El registro conserva otros montajes. Registra puntos con el par de medios y la longitud de onda actuales.'
      : 'Registra al menos tres ángulos para estimar la pendiente.';
  } else {
    const sumXX = valid.reduce((sum, point) => sum + point.sinTheta2 ** 2, 0);
    const slope = sumXX === 0 ? 0 : valid.reduce((sum, point) => sum + point.sinTheta2 * point.sinTheta1, 0) / sumXX;
    const error = expected === 0 ? 0 : Math.abs((slope - expected) / expected) * 100;
    slopeValue.textContent = slope.toFixed(4);
    slopeError.textContent = `${error.toFixed(2)} %`;
    dataStatus.textContent = valid.length < 3
      ? `Hay ${valid.length} medición${valid.length === 1 ? '' : 'es'} útil${valid.length === 1 ? '' : 'es'}; reúne al menos tres para una estimación más robusta.`
      : `Con ${valid.length} mediciones, la pendiente experimental ${slope.toFixed(4)} se compara con el valor esperado ${expected.toFixed(4)}.`;
  }
  drawFitGraph();
}

function updateTable() {
  const rows = document.getElementById('measurementRows');
  if (!measurements.length) {
    rows.innerHTML = '<tr class="empty-row"><td colspan="10">Ajusta los parámetros y registra mediciones para iniciar el análisis.</td></tr>';
    updateRegression();
    return;
  }
  rows.innerHTML = measurements.map((point, index) => {
    const theta2 = point.theta2 === null ? 'RIT' : `${point.theta2.toFixed(2)}°`;
    const discrepancy = point.discrepancy === null ? '—' : point.discrepancy.toExponential(2);
    return `<tr><td>${index + 1}</td><td>${point.wavelength}</td><td>${point.n1.toFixed(4)}</td><td>${point.n2.toFixed(4)}</td><td>${point.angleDegrees.toFixed(1)}°</td><td>${theta2}</td><td>${point.polarization}</td><td>${(point.reflectance * 100).toFixed(2)}%</td><td>${point.transmittedIntensity.toFixed(3)}</td><td>${discrepancy}</td></tr>`;
  }).join('');
  updateRegression();
}

function recordState(state = getOpticalState()) {
  const discrepancy = state.theta2 === null
    ? null
    : Math.abs(state.n1 * Math.sin(state.theta1) - state.n2 * Math.sin(state.theta2));
  measurements.push({
    wavelength: state.wavelength,
    n1: state.n1,
    n2: state.n2,
    angleDegrees: state.angleDegrees,
    theta2: state.theta2 === null ? null : state.theta2 * 180 / Math.PI,
    reflectance: state.reflectance,
    transmittedIntensity: state.transmittedIntensity,
    polarization: state.polarization,
    discrepancy,
    sinTheta1: Math.sin(state.theta1),
    sinTheta2: state.theta2 === null ? null : Math.sin(state.theta2)
  });
}

function updateSimulation() {
  updateCustomFields();
  const state = getOpticalState();
  updateReadouts(state);
  drawRayDiagram(state);
  drawReflectanceGraph(state);
  updateRegression();
}

function animate(timestamp) {
  if (animationEnabled && timestamp - lastFrame > 40) {
    animationPhase = (animationPhase + .008) % 1;
    drawRayDiagram(getOpticalState());
    lastFrame = timestamp;
  }
  requestAnimationFrame(animate);
}

[elements.medium1, elements.medium2, elements.incidence, elements.wavelength, elements.polarization, elements.intensity, elements.customN1, elements.customN2]
  .forEach(control => {
    control.addEventListener('input', updateSimulation);
    control.addEventListener('change', updateSimulation);
  });

document.querySelectorAll('[data-preset]').forEach(button => {
  button.addEventListener('click', () => {
    const presets = {
      'air-water': { medium1: 'air', medium2: 'water', angle: 40 },
      'air-glass': { medium1: 'air', medium2: 'glass', angle: 50 },
      'water-air': { medium1: 'water', medium2: 'air', angle: 35 },
      'glass-air': { medium1: 'glass', medium2: 'air', angle: 55 }
    };
    const preset = presets[button.dataset.preset];
    elements.medium1.value = preset.medium1;
    elements.medium2.value = preset.medium2;
    elements.incidence.value = String(preset.angle);
    document.querySelectorAll('[data-preset]').forEach(item => item.classList.toggle('active', item === button));
    updateSimulation();
  });
});

document.getElementById('recordMeasurement').addEventListener('click', () => {
  const state = getOpticalState();
  if (state.totalInternalReflection) return;
  recordState(state);
  updateTable();
  document.getElementById('liveStatus').textContent = 'MEDICIÓN REGISTRADA';
});

document.getElementById('recordSeries').addEventListener('click', () => {
  const originalAngle = Number(elements.incidence.value);
  const angles = [10, 20, 30, 40, 50];
  let recorded = 0;
  angles.forEach(angle => {
    const state = getOpticalState(angle);
    if (!state.totalInternalReflection) {
      recordState(state);
      recorded++;
    }
  });
  updateTable();
  document.getElementById('liveStatus').textContent = recorded
    ? `SERIE REGISTRADA · ${recorded} PUNTOS`
    : 'SERIE SIN PUNTOS TRANSMITIDOS';
  elements.incidence.value = String(originalAngle);
});

document.getElementById('clearMeasurements').addEventListener('click', () => {
  measurements.length = 0;
  updateTable();
  document.getElementById('liveStatus').textContent = 'REGISTRO LIMPIADO';
});

document.getElementById('resetSimulation').addEventListener('click', () => {
  elements.medium1.value = 'air';
  elements.medium2.value = 'water';
  elements.incidence.value = '40';
  elements.wavelength.value = '550';
  elements.polarization.value = 'unpolarized';
  elements.intensity.value = '10';
  elements.customN1.value = '1.200';
  elements.customN2.value = '1.600';
  document.querySelectorAll('[data-preset]').forEach(button => button.classList.remove('active'));
  updateSimulation();
});

document.getElementById('toggleAnimation').addEventListener('click', event => {
  animationEnabled = !animationEnabled;
  event.currentTarget.textContent = animationEnabled ? 'Ⅱ' : '▶';
  event.currentTarget.setAttribute('aria-label', animationEnabled ? 'Pausar animación' : 'Reanudar animación');
  if (!animationEnabled) drawRayDiagram(getOpticalState());
});

document.getElementById('exportCsv').addEventListener('click', () => {
  const headings = ['lambda_nm', 'n1', 'n2', 'theta1_deg', 'theta2_deg', 'polarization', 'reflectance', 'transmitted_intensity_mW_cm2', 'snell_absolute_difference'];
  const rows = measurements.map(point => [
    point.wavelength,
    point.n1.toFixed(6),
    point.n2.toFixed(6),
    point.angleDegrees.toFixed(2),
    point.theta2 === null ? 'TIR' : point.theta2.toFixed(4),
    point.polarization,
    point.reflectance.toFixed(6),
    point.transmittedIntensity.toFixed(6),
    point.discrepancy === null ? '' : point.discrepancy.toExponential(6)
  ]);
  const csv = [headings, ...rows].map(row => row.join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'mediciones-ley-snell.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById('btnFullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.error('No fue posible cambiar a pantalla completa.', error);
  }
});

window.addEventListener('resize', updateSimulation);
updateSimulation();
updateTable();
requestAnimationFrame(animate);
