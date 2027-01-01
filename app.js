const canvas = document.getElementById("wingCanvas");
const ctx = canvas.getContext("2d");

const aoaSlider = document.getElementById("aoa-slider");
const aoaValue = document.getElementById("aoa-value");
const engineerNote = document.getElementById("engineer-note");
const btnF1 = document.getElementById("btn-f1");
const btnAircraft = document.getElementById("btn-aircraft");
const modeHint = document.getElementById("mode-hint");

// App state
let mode = "f1"; // "f1" (inverted for downforce) or "aircraft" (upright for lift)
let angleOfAttack = 6;

// Switch between F1 and Aircraft modes
btnF1.addEventListener("click", () => {
  mode = "f1";
  btnF1.classList.add("active");
  btnAircraft.classList.remove("active");
  modeHint.textContent = "Wing is inverted to push tyres into the track.";
  updateWorkspace();
});

btnAircraft.addEventListener("click", () => {
  mode = "aircraft";
  btnAircraft.classList.add("active");
  btnF1.classList.remove("active");
  modeHint.textContent = "Wing is upright to lift the aircraft off the runway.";
  updateWorkspace();
});

// Listen for slider changes
aoaSlider.addEventListener("input", (e) => {
  angleOfAttack = Number(e.target.value);
  aoaValue.textContent = `${angleOfAttack}°`;
  updateWorkspace();
});

// Update plain-English engineering feedback
function updateEngineerNote() {
  const forceType = mode === "f1" ? "downforce" : "lift";
  const direction = mode === "f1" ? "upward" : "downward";

  if (angleOfAttack <= 0) {
    engineerNote.textContent = `At ${angleOfAttack}°, the wing is flat or tilted against its purpose—generating almost zero ${forceType}.`;
  } else if (angleOfAttack <= 12) {
    engineerNote.textContent = `At ${angleOfAttack}°, the wing smoothly bends oncoming air ${direction}, creating strong ${forceType} with manageable drag.`;
  } else if (angleOfAttack <= 15) {
    engineerNote.textContent = `High angle (${angleOfAttack}°): Maximum ${forceType} is near, but drag is rising quickly as air struggles to stay attached.`;
  } else {
    engineerNote.textContent = `Stall Zone (${angleOfAttack}°): Too steep! Smooth airflow separates from the wing, causing a sudden loss of ${forceType} and huge drag.`;
  }
}

// Draw engineering grid background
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

  // Wind direction indicator on the left
  ctx.fillStyle = "#94a3b8";
  ctx.font = "13px sans-serif";
  ctx.fillText("Airflow Direction  →", 24, 32);
}

// Draw a cambered airfoil cross-section
function drawAirfoil() {
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const chord = 320; // Wing length in pixels

  ctx.save();
  ctx.translate(centerX, centerY);

  // Rotate wing: F1 pitches leading edge down (-angle), Aircraft pitches up (+angle)
  const rotationRadians =
    mode === "f1"
      ? (-angleOfAttack * Math.PI) / 180
      : (angleOfAttack * Math.PI) / 180;

  // Note: Canvas Y-axis points down, so aircraft nose-up is negative canvas rotation
  ctx.rotate(mode === "f1" ? (angleOfAttack * Math.PI) / 180 : (-angleOfAttack * Math.PI) / 180);

  // Flip vertically if in F1 mode so the curved camber faces downward
  if (mode === "f1") {
    ctx.scale(1, -1);
  }

  // Draw airfoil shape (leading edge on left, trailing edge on right)
  ctx.beginPath();
  ctx.moveTo(-chord / 2, 0); // Leading edge
  // Upper curved surface
  ctx.bezierCurveTo(-chord / 4, -55, chord / 6, -45, chord / 2, 0);
  // Lower flatter surface
  ctx.bezierCurveTo(chord / 6, 12, -chord / 4, 15, -chord / 2, 0);
  ctx.closePath();

  ctx.fillStyle = "#1e293b";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = angleOfAttack > 15 ? "#ff5252" : "#00e676";
  ctx.stroke();

  ctx.restore();
}

function updateWorkspace() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawAirfoil();
  updateEngineerNote();
}

// Initial render
updateWorkspace();
