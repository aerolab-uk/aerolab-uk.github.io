const canvas = document.getElementById("wingCanvas");
const ctx = canvas.getContext("2d");

const aoaSlider = document.getElementById("aoa-slider");
const aoaValue = document.getElementById("aoa-value");
const speedSlider = document.getElementById("speed-slider");
const speedValue = document.getElementById("speed-value");
const engineerNote = document.getElementById("engineer-note");
const btnF1 = document.getElementById("btn-f1");
const btnAircraft = document.getElementById("btn-aircraft");
const modeHint = document.getElementById("mode-hint");

// App state
let mode = "f1"; // "f1" or "aircraft"
let angleOfAttack = 6;
let airspeedKmh = 180;

// Streamline particles
const numStreamlines = 11;
const particlesPerLine = 6;
const particles = [];

for (let row = 0; row < numStreamlines; row++) {
  const baseY = 50 + (row / (numStreamlines - 1)) * (canvas.height - 100);
  for (let i = 0; i < particlesPerLine; i++) {
    particles.push({
      x: (i / particlesPerLine) * canvas.width + Math.random() * 40,
      baseY: baseY,
      row: row
    });
  }
}

// Mode toggles
btnF1.addEventListener("click", () => {
  mode = "f1";
  btnF1.classList.add("active");
  btnAircraft.classList.remove("active");
  modeHint.textContent = "Wing is inverted to push tyres into the track.";
  updateEngineerNote();
});

btnAircraft.addEventListener("click", () => {
  mode = "aircraft";
  btnAircraft.classList.add("active");
  btnF1.classList.remove("active");
  modeHint.textContent = "Wing is upright to lift the aircraft off the runway.";
  updateEngineerNote();
});

// Slider listeners
aoaSlider.addEventListener("input", (e) => {
  angleOfAttack = Number(e.target.value);
  aoaValue.textContent = `${angleOfAttack}°`;
  updateEngineerNote();
});

speedSlider.addEventListener("input", (e) => {
  airspeedKmh = Number(e.target.value);
  speedValue.textContent = `${airspeedKmh} km/h`;
  updateEngineerNote();
});

// Plain-English live engineering insights
function updateEngineerNote() {
  const forceType = mode === "f1" ? "downforce" : "lift";
  const direction = mode === "f1" ? "upward (upwash)" : "downward (downwash)";

  if (angleOfAttack <= 0) {
    engineerNote.textContent = `At ${angleOfAttack}°, the wing barely bends the airflow—generating almost no ${forceType}.`;
  } else if (angleOfAttack <= 12) {
    engineerNote.textContent = `At ${airspeedKmh} km/h and ${angleOfAttack}°, the wing smoothly deflects air ${direction}. Newton's 3rd Law pushes the wing the opposite way!`;
  } else if (angleOfAttack <= 15) {
    engineerNote.textContent = `High angle (${angleOfAttack}°): Strong ${forceType}, but notice the amber drag arrow growing rapidly as the wing blocks more air.`;
  } else {
    engineerNote.textContent = `Stall Zone (${angleOfAttack}°): Airflow separates from the surface into turbulent eddies—causing a sharp drop in ${forceType} and huge drag.`;
  }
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
  ctx.fillText(`Wind Speed: ${airspeedKmh} km/h  →`, 20, 28);
}

// Calculate deflected Y position for airflow around the wing
function getDeflectedY(x, baseY, time) {
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const dx = x - centerX;
  const dy = baseY - centerY;

  // Direction sign: F1 pushes air UP (-1), Aircraft pushes air DOWN (+1)
  const dir = mode === "f1" ? -1 : 1;
  const effectiveAngle = Math.max(-5, Math.min(angleOfAttack, 16));

  // Proximity to wing vertically
  const vertFactor = Math.exp(-(dy * dy) / (110 * 110));

  // Smooth curve around the wing body
  const arch = Math.exp(-(dx * dx) / (160 * 160)) * 22 * vertFactor;
  const pushAround = dy >= 0 ? arch * 0.6 : -arch * 0.6;

  // Wake deflection behind the wing (Newton's 3rd law)
  let wakeDeflection = 0;
  if (dx > -100) {
    const progress = Math.min(1, (dx + 100) / 260);
    wakeDeflection = dir * effectiveAngle * 2.4 * progress * vertFactor;
  }

  // Add turbulent wobble in the wake if stalled (> 15 deg)
  let turbulence = 0;
  if (angleOfAttack > 15 && dx > 20 && vertFactor > 0.25) {
    turbulence = Math.sin(x * 0.08 - time * 12 + baseY) * (angleOfAttack - 14) * 3.2 * vertFactor;
  }

  return baseY + pushAround + wakeDeflection + turbulence;
}

// Draw animated streamlines
function drawAirflow(time) {
  const speedPx = (airspeedKmh / 60) * 3.5;

  particles.forEach((p) => {
    p.x += speedPx;
    if (p.x > canvas.width + 60) {
      p.x = -60;
    }

    // Draw a glowing streak segment for each particle
    const streakLength = 38 + (airspeedKmh / 350) * 35;
    ctx.beginPath();
    for (let s = 0; s <= streakLength; s += 6) {
      const sampleX = p.x - s;
      const sampleY = getDeflectedY(sampleX, p.baseY, time);
      if (s === 0) {
        ctx.moveTo(sampleX, sampleY);
      } else {
        ctx.lineTo(sampleX, sampleY);
      }
    }

    const isStalledWake = angleOfAttack > 15 && p.x > canvas.width / 2 + 20 && Math.abs(p.baseY - canvas.height / 2) < 90;
    ctx.strokeStyle = isStalledWake ? "rgba(255, 82, 82, 0.7)" : "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

// Draw the airfoil cross-section
function drawAirfoil() {
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const chord = 300;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(mode === "f1" ? (angleOfAttack * Math.PI) / 180 : (-angleOfAttack * Math.PI) / 180);

  if (mode === "f1") {
    ctx.scale(1, -1);
  }

  ctx.beginPath();
  ctx.moveTo(-chord / 2, 0);
  ctx.bezierCurveTo(-chord / 4, -52, chord / 6, -42, chord / 2, 0);
  ctx.bezierCurveTo(chord / 6, 12, -chord / 4, 15, -chord / 2, 0);
  ctx.closePath();

  ctx.fillStyle = "#1e293b";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = angleOfAttack > 15 ? "#ff5252" : "#00e676";
  ctx.stroke();

  ctx.restore();
}

// Helper to draw an arrow with a label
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

  // Approximate relative scaling for visual arrows (v^2 relationship)
  const speedFactor = Math.pow(airspeedKmh / 200, 2);
  let liftCoeff = Math.max(0, (angleOfAttack + 2) * 0.11);
  if (angleOfAttack > 15) {
    liftCoeff *= 0.55; // Stall drop-off
  }

  let dragCoeff = 0.03 + Math.pow(Math.max(0, angleOfAttack), 2) * 0.0018;
  if (angleOfAttack > 15) {
    dragCoeff += (angleOfAttack - 15) * 0.04; // Huge stall drag spike
  }

  const verticalLength = Math.min(155, liftCoeff * speedFactor * 55);
  const dragLength = Math.min(180, dragCoeff * speedFactor * 160);

  // Lift (up) or Downforce (down)
  if (verticalLength > 8) {
    const endY = mode === "f1" ? centerY + verticalLength : centerY - verticalLength;
    const label = mode === "f1" ? "DOWNFORCE" : "LIFT";
    drawArrow(centerX, centerY, centerX, endY, "#00e676", label);
  }

  // Drag (always pushes backward/right)
  if (dragLength > 8) {
    drawArrow(centerX, centerY, centerX + dragLength, centerY, "#ffab40", "DRAG");
  }
}

// Main animation loop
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
updateEngineerNote();
requestAnimationFrame(animate);
