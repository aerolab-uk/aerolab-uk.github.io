const canvas = document.getElementById("wingCanvas");
const ctx = canvas.getContext("2d");

// Controls
const btnF1 = document.getElementById("btn-f1");
const btnAircraft = document.getElementById("btn-aircraft");
const modeHint = document.getElementById("mode-hint");
const profileSelect = document.getElementById("profile-select");
const aoaSlider = document.getElementById("aoa-slider");
const aoaValue = document.getElementById("aoa-value");
const speedSlider = document.getElementById("speed-slider");
const speedValue = document.getElementById("speed-value");
const areaSlider = document.getElementById("area-slider");
const areaValue = document.getElementById("area-value");
const engineerNote = document.getElementById("engineer-note");

// Telemetry DOM
const forceLabel = document.getElementById("force-label");
const forceVal = document.getElementById("force-val");
const forceEquiv = document.getElementById("force-equiv");
const dragVal = document.getElementById("drag-val");
const dragEquiv = document.getElementById("drag-equiv");
const ldVal = document.getElementById("ld-val");
const flowStatus = document.getElementById("flow-status");
const coeffSub = document.getElementById("coeff-sub");

// Math Drawer DOM
const toggleMathBtn = document.getElementById("toggle-math");
const mathDrawer = document.getElementById("math-drawer");
const mathArrow = document.getElementById("math-arrow");
const liveLiftMath = document.getElementById("live-lift-math");
const liveDragMath = document.getElementById("live-drag-math");

// Physics Constants & State
const AIR_DENSITY = 1.225; // kg/m^3 at sea level
const GRAVITY = 9.81; // m/s^2

let mode = "f1";
let profile = "cambered";
let angleOfAttack = 6;
let airspeedKmh = 200;
let wingArea = 0.8;

// Airfoil profile characteristics
const profiles = {
  symmetrical: {
    zeroLiftAngle: 0,
    baseCd: 0.018,
    stallAngle: 15,
    topCurve: -32,
    bottomCurve: 32
  },
  cambered: {
    zeroLiftAngle: -2.2,
    baseCd: 0.025,
    stallAngle: 15,
    topCurve: -52,
    bottomCurve: 14
  },
  "high-camber": {
    zeroLiftAngle: -4.5,
    baseCd: 0.042,
    stallAngle: 14,
    topCurve: -72,
    bottomCurve: -8
  }
};

// Streamline particles
const numStreamlines = 11;
const particlesPerLine = 6;
const particles = [];

for (let row = 0; row < numStreamlines; row++) {
  const baseY = 45 + (row / (numStreamlines - 1)) * (canvas.height - 90);
  for (let i = 0; i < particlesPerLine; i++) {
    particles.push({
      x: (i / particlesPerLine) * canvas.width + Math.random() * 40,
      baseY: baseY
    });
  }
}

// Event Listeners
btnF1.addEventListener("click", () => {
  mode = "f1";
  btnF1.classList.add("active");
  btnAircraft.classList.remove("active");
  modeHint.textContent = "Wing is inverted to push tyres into the track.";
  forceLabel.textContent = "Downforce Generated";
  updatePhysicsAndUI();
});

btnAircraft.addEventListener("click", () => {
  mode = "aircraft";
  btnAircraft.classList.add("active");
  btnF1.classList.remove("active");
  modeHint.textContent = "Wing is upright to lift the aircraft off the runway.";
  forceLabel.textContent = "Lift Generated";
  updatePhysicsAndUI();
});

profileSelect.addEventListener("change", (e) => {
  profile = e.target.value;
  updatePhysicsAndUI();
});

aoaSlider.addEventListener("input", (e) => {
  angleOfAttack = Number(e.target.value);
  aoaValue.textContent = `${angleOfAttack}°`;
  updatePhysicsAndUI();
});

speedSlider.addEventListener("input", (e) => {
  airspeedKmh = Number(e.target.value);
  speedValue.textContent = `${airspeedKmh} km/h`;
  updatePhysicsAndUI();
});

areaSlider.addEventListener("input", (e) => {
  wingArea = Number(e.target.value);
  areaValue.textContent = `${wingArea.toFixed(1)} m²`;
  updatePhysicsAndUI();
});

toggleMathBtn.addEventListener("click", () => {
  const isHidden = mathDrawer.classList.toggle("hidden");
  mathArrow.textContent = isHidden ? "▼" : "▲";
});

// Core Aerodynamic Calculations
function calculateAerodynamics() {
  const p = profiles[profile];
  const velocityMs = airspeedKmh / 3.6;
  const dynamicPressure = 0.5 * AIR_DENSITY * velocityMs * velocityMs;

  const effectiveAoA = angleOfAttack - p.zeroLiftAngle;
  let cl = effectiveAoA * 0.105;
  const isStalled = angleOfAttack > p.stallAngle;

  if (isStalled) {
    const stallExcess = angleOfAttack - p.stallAngle;
    cl = Math.max(0.2, cl * Math.pow(0.84, stallExcess));
  }

  let cd = p.baseCd + 0.042 * cl * cl;
  if (isStalled) {
    cd += (angleOfAttack - p.stallAngle) * 0.045;
  }

  const liftForceN = dynamicPressure * cl * wingArea;
  const dragForceN = dynamicPressure * cd * wingArea;
  const liftKg = liftForceN / GRAVITY;
  const dragKg = dragForceN / GRAVITY;
  const ldRatio = cd > 0 ? liftForceN / dragForceN : 0;

  return { velocityMs, cl, cd, liftForceN, dragForceN, liftKg, dragKg, ldRatio, isStalled };
}

// Update Telemetry Cards & Engineer Notes
function updatePhysicsAndUI() {
  const aero = calculateAerodynamics();
  const forceWord = mode === "f1" ? "downforce" : "lift";
  const directionWord = mode === "f1" ? "pushing down" : "lifting up";

  forceVal.textContent = `${Math.round(aero.liftForceN).toLocaleString()} N`;
  forceEquiv.textContent = `≈ ${Math.round(aero.liftKg).toLocaleString()} kg ${directionWord}`;

  dragVal.textContent = `${Math.round(aero.dragForceN).toLocaleString()} N`;
  dragEquiv.textContent = `≈ ${Math.round(aero.dragKg).toLocaleString()} kg wind resistance`;

  ldVal.textContent = aero.ldRatio.toFixed(1);
  coeffSub.textContent = `CL: ${aero.cl.toFixed(2)} | CD: ${aero.cd.toFixed(3)}`;

  if (aero.isStalled) {
    flowStatus.textContent = "Stalled!";
    flowStatus.className = "metric-number red-text";
  } else {
    flowStatus.textContent = "Attached";
    flowStatus.className = "metric-number green-text";
  }

  if (aero.isStalled) {
    engineerNote.textContent = `Stall Warning (${angleOfAttack}°): The wing angle is too steep for this profile. Airflow separates into turbulence, dropping ${forceWord} to ${Math.round(aero.liftForceN)} N while drag spikes!`;
  } else if (aero.liftForceN <= 20) {
    engineerNote.textContent = `Almost zero ${forceWord} (${Math.round(aero.liftForceN)} N). Try increasing the wing angle or switching to a cambered profile to bend the airflow more.`;
  } else if (aero.ldRatio >= 14) {
    engineerNote.textContent = `High Efficiency Setup (L/D = ${aero.ldRatio.toFixed(1)}): Great balance! You are generating ${Math.round(aero.liftKg)} kg of ${forceWord} with minimal drag penalty.`;
  } else {
    engineerNote.textContent = `At ${airspeedKmh} km/h, your ${wingArea.toFixed(1)} m² wing generates ${Math.round(aero.liftForceN).toLocaleString()} N of ${forceWord} (like ${Math.round(aero.liftKg)} kg of weight) at the cost of ${Math.round(aero.dragForceN)} N of drag.`;
  }

  liveLiftMath.textContent = `0.5 × 1.225 × ${aero.velocityMs.toFixed(1)}² × ${aero.cl.toFixed(2)} × ${wingArea.toFixed(1)} = ${Math.round(aero.liftForceN).toLocaleString()} N`;
  liveDragMath.textContent = `0.5 × 1.225 × ${aero.velocityMs.toFixed(1)}² × ${aero.cd.toFixed(3)} × ${wingArea.toFixed(1)} = ${Math.round(aero.dragForceN).toLocaleString()} N`;
}

// Background grid
function drawGrid() {
  ctx.strokeStyle = "#162238";
  ctx.lineWidth = 1;
  const step = 40;

  for (let x = 0; x < canvas.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#94a3b8";
  ctx.font = "13px sans-serif";
  ctx.fillText(`Wind Speed: ${airspeedKmh} km/h (${(airspeedKmh / 3.6).toFixed(1)} m/s)  →`, 20, 28);
}

// Calculate deflected Y position for airflow around the wing
function getDeflectedY(x, baseY, time) {
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const dx = x - centerX;
  const dy = baseY - centerY;
  const p = profiles[profile];

  const dir = mode === "f1" ? -1 : 1;
  const effectiveAngle = Math.max(-5, Math.min(angleOfAttack - p.zeroLiftAngle * 0.5, 16));
  const vertFactor = Math.exp(-(dy * dy) / (110 * 110));

  const arch = Math.exp(-(dx * dx) / (160 * 160)) * 22 * vertFactor;
  const pushAround = dy >= 0 ? arch * 0.6 : -arch * 0.6;

  let wakeDeflection = 0;
  if (dx > -100) {
    const progress = Math.min(1, (dx + 100) / 260);
    wakeDeflection = dir * effectiveAngle * 2.3 * progress * vertFactor;
  }

  let turbulence = 0;
  if (angleOfAttack > p.stallAngle && dx > 20 && vertFactor > 0.25) {
    turbulence = Math.sin(x * 0.08 - time * 12 + baseY) * (angleOfAttack - p.stallAngle + 1) * 3.4 * vertFactor;
  }

  return baseY + pushAround + wakeDeflection + turbulence;
}

// Draw animated streamlines
function drawAirflow(time) {
  const speedPx = (airspeedKmh / 60) * 3.5;
  const p = profiles[profile];

  particles.forEach((pt) => {
    pt.x += speedPx;
    if (pt.x > canvas.width + 60) {
      pt.x = -60;
    }

    const streakLength = 38 + (airspeedKmh / 350) * 35;
    ctx.beginPath();
    for (let s = 0; s <= streakLength; s += 6) {
      const sampleX = pt.x - s;
      const sampleY = getDeflectedY(sampleX, pt.baseY, time);
      if (s === 0) {
        ctx.moveTo(sampleX, sampleY);
      } else {
        ctx.lineTo(sampleX, sampleY);
      }
    }

    const isStalledWake = angleOfAttack > p.stallAngle && pt.x > canvas.width / 2 + 20 && Math.abs(pt.baseY - canvas.height / 2) < 90;
    ctx.strokeStyle = isStalledWake ? "rgba(255, 82, 82, 0.75)" : "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

// Draw the selected airfoil shape
function drawAirfoil() {
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const chord = 240 + wingArea * 65;
  const p = profiles[profile];

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(mode === "f1" ? (angleOfAttack * Math.PI) / 180 : (-angleOfAttack * Math.PI) / 180);

  if (mode === "f1") {
    ctx.scale(1, -1);
  }

  ctx.beginPath();
  ctx.moveTo(-chord / 2, 0);
  ctx.bezierCurveTo(-chord / 4, p.topCurve, chord / 6, p.topCurve * 0.8, chord / 2, 0);
  ctx.bezierCurveTo(chord / 6, p.bottomCurve, -chord / 4, p.bottomCurve, -chord / 2, 0);
  ctx.closePath();

  ctx.fillStyle = "#1e293b";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = angleOfAttack > p.stallAngle ? "#ff5252" : "#00e676";
  ctx.stroke();

  ctx.restore();
}

// Helper to draw force vector arrows
function drawArrow(fromX, fromY, toX, toY, color, label) {
  const headLength = 10;
  const angle = Math.atan2(toY - fromY, toX - fromX);

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6), toY - headLength * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6), toY - headLength * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  ctx.font = "bold 12px sans-serif";
  ctx.fillText(label, toX + 8, toY + 4);
}

// Draw Lift/Downforce and Drag vectors
function drawForceVectors() {
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const aero = calculateAerodynamics();

  const verticalLength = Math.min(150, Math.sqrt(Math.max(0, aero.liftForceN)) * 1.6);
  const dragLength = Math.min(180, Math.sqrt(Math.max(0, aero.dragForceN)) * 2.5);

  if (verticalLength > 10) {
    const endY = mode === "f1" ? centerY + verticalLength : centerY - verticalLength;
    const label = mode === "f1" ? `DOWNFORCE (${Math.round(aero.liftForceN)} N)` : `LIFT (${Math.round(aero.liftForceN)} N)`;
    drawArrow(centerX, centerY, centerX, endY, "#00e676", label);
  }

  if (dragLength > 10) {
    drawArrow(centerX, centerY, centerX + dragLength, centerY, "#ffab40", `DRAG (${Math.round(aero.dragForceN)} N)`);
  }
}

// Animation Loop
function animate(timestamp) {
  const time = timestamp * 0.001;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawAirflow(time);
  drawAirfoil();
  drawForceVectors();

  requestAnimationFrame(animate);
}

// Initialize
updatePhysicsAndUI();
requestAnimationFrame(animate);
