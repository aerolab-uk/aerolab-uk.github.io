// ==================== NAVIGATION TABS & HOME SCREEN ====================
const tabHome = document.getElementById("tab-home");
const tabWing = document.getElementById("tab-wing");
const tabF1 = document.getElementById("tab-f1");
const tabBattles = document.getElementById("tab-battles");

const viewHome = document.getElementById("view-home");
const viewWing = document.getElementById("view-wing");
const viewF1 = document.getElementById("view-f1");
const viewBattles = document.getElementById("view-battles");

let activeTab = "home";

function switchTab(target) {
  activeTab = target;
  tabHome.classList.toggle("active", target === "home");
  tabWing.classList.toggle("active", target === "wing");
  tabF1.classList.toggle("active", target === "f1");
  tabBattles.classList.toggle("active", target === "battles");

  viewHome.classList.toggle("hidden", target !== "home");
  viewWing.classList.toggle("hidden", target !== "wing");
  viewF1.classList.toggle("hidden", target !== "f1");
  viewBattles.classList.toggle("hidden", target !== "battles");

  if (target === "f1") updateCarPhysicsAndUI();
  if (target === "battles") updateBattlePhysicsAndUI();
}

tabHome.addEventListener("click", () => switchTab("home"));
tabWing.addEventListener("click", () => switchTab("wing"));
tabF1.addEventListener("click", () => switchTab("f1"));
tabBattles.addEventListener("click", () => switchTab("battles"));

// Home screen logo & launch buttons
document.getElementById("brand-home").addEventListener("click", () => switchTab("home"));
document.getElementById("hero-btn-wing").addEventListener("click", () => switchTab("wing"));
document.getElementById("hero-btn-f1").addEventListener("click", () => switchTab("f1"));
document.getElementById("card-btn-wing").addEventListener("click", () => switchTab("wing"));
document.getElementById("card-btn-f1").addEventListener("click", () => switchTab("f1"));
document.getElementById("card-btn-battles").addEventListener("click", () => switchTab("battles"));

// ==================== WING DESIGNER STATE & DOM ====================
const canvas = document.getElementById("wingCanvas");
const ctx = canvas.getContext("2d");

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

const forceLabel = document.getElementById("force-label");
const forceVal = document.getElementById("force-val");
const forceEquiv = document.getElementById("force-equiv");
const dragVal = document.getElementById("drag-val");
const dragEquiv = document.getElementById("drag-equiv");
const ldVal = document.getElementById("ld-val");
const flowStatus = document.getElementById("flow-status");
const coeffSub = document.getElementById("coeff-sub");

const toggleMathBtn = document.getElementById("toggle-math");
const mathDrawer = document.getElementById("math-drawer");
const mathArrow = document.getElementById("math-arrow");
const liveLiftMath = document.getElementById("live-lift-math");
const liveDragMath = document.getElementById("live-drag-math");

const AIR_DENSITY = 1.225;
const GRAVITY = 9.81;

let mode = "f1";
let profile = "cambered";
let angleOfAttack = 6;
let airspeedKmh = 200;
let wingArea = 0.8;

const profiles = {
  symmetrical: { zeroLiftAngle: 0, baseCd: 0.018, stallAngle: 15, topCurve: -32, bottomCurve: 32 },
  cambered: { zeroLiftAngle: -2.2, baseCd: 0.025, stallAngle: 15, topCurve: -52, bottomCurve: 14 },
  "high-camber": { zeroLiftAngle: -4.5, baseCd: 0.042, stallAngle: 14, topCurve: -72, bottomCurve: -8 }
};

const particles = [];
for (let row = 0; row < 11; row++) {
  const baseY = 45 + (row / 10) * (canvas.height - 90);
  for (let i = 0; i < 6; i++) {
    particles.push({ x: (i / 6) * canvas.width + Math.random() * 40, baseY });
  }
}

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

profileSelect.addEventListener("change", (e) => { profile = e.target.value; updatePhysicsAndUI(); });
aoaSlider.addEventListener("input", (e) => { angleOfAttack = Number(e.target.value); aoaValue.textContent = `${angleOfAttack}°`; updatePhysicsAndUI(); });
speedSlider.addEventListener("input", (e) => { airspeedKmh = Number(e.target.value); speedValue.textContent = `${airspeedKmh} km/h`; updatePhysicsAndUI(); });
areaSlider.addEventListener("input", (e) => { wingArea = Number(e.target.value); areaValue.textContent = `${wingArea.toFixed(1)} m²`; updatePhysicsAndUI(); });
toggleMathBtn.addEventListener("click", () => {
  const isHidden = mathDrawer.classList.toggle("hidden");
  mathArrow.textContent = isHidden ? "▼" : "▲";
});

function calculateAerodynamics() {
  const p = profiles[profile];
  const velocityMs = airspeedKmh / 3.6;
  const dynamicPressure = 0.5 * AIR_DENSITY * velocityMs * velocityMs;
  const effectiveAoA = angleOfAttack - p.zeroLiftAngle;
  let cl = effectiveAoA * 0.105;
  const isStalled = angleOfAttack > p.stallAngle;

  if (isStalled) {
    cl = Math.max(0.2, cl * Math.pow(0.84, angleOfAttack - p.stallAngle));
  }

  let cd = p.baseCd + 0.042 * cl * cl;
  if (isStalled) cd += (angleOfAttack - p.stallAngle) * 0.045;

  const liftForceN = dynamicPressure * cl * wingArea;
  const dragForceN = dynamicPressure * cd * wingArea;
  return {
    velocityMs, cl, cd, liftForceN, dragForceN,
    liftKg: liftForceN / GRAVITY,
    dragKg: dragForceN / GRAVITY,
    ldRatio: cd > 0 ? liftForceN / dragForceN : 0,
    isStalled
  };
}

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

  flowStatus.textContent = aero.isStalled ? "Stalled!" : "Attached";
  flowStatus.className = aero.isStalled ? "metric-number red-text" : "metric-number green-text";

  if (aero.isStalled) {
    engineerNote.textContent = `Stall Warning (${angleOfAttack}°): Airflow separates into turbulence, dropping ${forceWord} to ${Math.round(aero.liftForceN)} N while drag spikes!`;
  } else if (aero.liftForceN <= 20) {
    engineerNote.textContent = `Almost zero ${forceWord}. Increase the wing angle or switch to a cambered profile to bend the air more.`;
  } else if (aero.ldRatio >= 14) {
    engineerNote.textContent = `High Efficiency Setup (L/D = ${aero.ldRatio.toFixed(1)}): Generating ${Math.round(aero.liftKg)} kg of ${forceWord} with minimal drag penalty.`;
  } else {
    engineerNote.textContent = `At ${airspeedKmh} km/h, your ${wingArea.toFixed(1)} m² wing generates ${Math.round(aero.liftForceN).toLocaleString()} N of ${forceWord} (like ${Math.round(aero.liftKg)} kg) at ${Math.round(aero.dragForceN)} N of drag.`;
  }

  liveLiftMath.textContent = `0.5 × 1.225 × ${aero.velocityMs.toFixed(1)}² × ${aero.cl.toFixed(2)} × ${wingArea.toFixed(1)} = ${Math.round(aero.liftForceN).toLocaleString()} N`;
  liveDragMath.textContent = `0.5 × 1.225 × ${aero.velocityMs.toFixed(1)}² × ${aero.cd.toFixed(3)} × ${wingArea.toFixed(1)} = ${Math.round(aero.dragForceN).toLocaleString()} N`;
}

function drawWingScene(time) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#162238";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y < canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  ctx.fillStyle = "#94a3b8";
  ctx.font = "13px sans-serif";
  ctx.fillText(`Wind Speed: ${airspeedKmh} km/h (${(airspeedKmh / 3.6).toFixed(1)} m/s)  →`, 20, 28);

  const p = profiles[profile];
  const speedPx = (airspeedKmh / 60) * 3.5;

  particles.forEach((pt) => {
    pt.x += speedPx;
    if (pt.x > canvas.width + 60) pt.x = -60;
    const streak = 38 + (airspeedKmh / 350) * 35;
    ctx.beginPath();
    for (let s = 0; s <= streak; s += 6) {
      const sx = pt.x - s;
      const dx = sx - canvas.width / 2;
      const dy = pt.baseY - canvas.height / 2;
      const dir = mode === "f1" ? -1 : 1;
      const effAoa = Math.max(-5, Math.min(angleOfAttack - p.zeroLiftAngle * 0.5, 16));
      const vf = Math.exp(-(dy * dy) / 12100);
      const arch = Math.exp(-(dx * dx) / 25600) * 22 * vf;
      const wake = dx > -100 ? dir * effAoa * 2.3 * Math.min(1, (dx + 100) / 260) * vf : 0;
      const turb = (angleOfAttack > p.stallAngle && dx > 20 && vf > 0.25)
        ? Math.sin(sx * 0.08 - time * 12 + pt.baseY) * (angleOfAttack - p.stallAngle + 1) * 3.4 * vf : 0;
      const sy = pt.baseY + (dy >= 0 ? arch * 0.6 : -arch * 0.6) + wake + turb;
      if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    const stalledWake = angleOfAttack > p.stallAngle && pt.x > canvas.width / 2 + 20 && Math.abs(pt.baseY - canvas.height / 2) < 90;
    ctx.strokeStyle = stalledWake ? "rgba(255, 82, 82, 0.75)" : "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  const cx = canvas.width / 2, cy = canvas.height / 2, chord = 240 + wingArea * 65;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(mode === "f1" ? (angleOfAttack * Math.PI) / 180 : (-angleOfAttack * Math.PI) / 180);
  if (mode === "f1") ctx.scale(1, -1);
  ctx.beginPath();
  ctx.moveTo(-chord / 2, 0);
  ctx.bezierCurveTo(-chord / 4, p.topCurve, chord / 6, p.topCurve * 0.8, chord / 2, 0);
  ctx.bezierCurveTo(chord / 6, p.bottomCurve, -chord / 4, p.bottomCurve, -chord / 2, 0);
  ctx.closePath();
  ctx.fillStyle = "#1e293b";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = angleOfAttack > p.stallAngle ? "#ff5252" : "#ef4444";
  ctx.stroke();
  ctx.restore();

  const aero = calculateAerodynamics();
  const vLen = Math.min(150, Math.sqrt(Math.max(0, aero.liftForceN)) * 1.6);
  const dLen = Math.min(180, Math.sqrt(Math.max(0, aero.dragForceN)) * 2.5);
  if (vLen > 10) drawVectorArrow(ctx, cx, cy, cx, mode === "f1" ? cy + vLen : cy - vLen, "#ef4444", mode === "f1" ? `DOWNFORCE (${Math.round(aero.liftForceN)} N)` : `LIFT (${Math.round(aero.liftForceN)} N)`);
  if (dLen > 10) drawVectorArrow(ctx, cx, cy, cx + dLen, cy, "#ffab40", `DRAG (${Math.round(aero.dragForceN)} N)`);
}

function drawVectorArrow(context, x1, y1, x2, y2, color, label) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  context.strokeStyle = color; context.fillStyle = color; context.lineWidth = 3;
  context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke();
  context.beginPath(); context.moveTo(x2, y2);
  context.lineTo(x2 - 10 * Math.cos(angle - Math.PI / 6), y2 - 10 * Math.sin(angle - Math.PI / 6));
  context.lineTo(x2 - 10 * Math.cos(angle + Math.PI / 6), y2 - 10 * Math.sin(angle + Math.PI / 6));
  context.closePath(); context.fill();
  context.font = "bold 12px sans-serif";
  context.fillText(label, x2 + 8, y2 + 4);
}

// ==================== F1 & MOTORSPORT: VEHICLE AERO EXPLORER ====================
const carCanvas = document.getElementById("carCanvas");
const carCtx = carCanvas.getContext("2d");

const carSelect = document.getElementById("car-select");
const carSpeedSlider = document.getElementById("car-speed-slider");
const carSpeedValue = document.getElementById("car-speed-value");
const rideHeightSlider = document.getElementById("ride-height-slider");
const rideHeightValue = document.getElementById("ride-height-value");
const drsControlGroup = document.getElementById("drs-control-group");
const drsToggleBtn = document.getElementById("drs-toggle-btn");
const drsHint = document.getElementById("drs-hint");
const expDoubleSpeedBtn = document.getElementById("exp-double-speed");
const carEngineerNote = document.getElementById("car-engineer-note");

const carDfVal = document.getElementById("car-df-val");
const carDfEquiv = document.getElementById("car-df-equiv");
const carDragVal = document.getElementById("car-drag-val");
const carDragEquiv = document.getElementById("car-drag-equiv");
const carFloorShare = document.getElementById("car-floor-share");
const carStateVal = document.getElementById("car-state-val");
const carEfficiencySub = document.getElementById("car-efficiency-sub");

let selectedCar = "f1";
let carSpeedKmh = 260;
let rideHeightMm = 25;
let drsOpen = false;

const carParticles = [];
for (let r = 0; r < 9; r++) {
  const by = 85 + (r / 8) * 235;
  for (let i = 0; i < 6; i++) {
    carParticles.push({ x: (i / 6) * carCanvas.width + Math.random() * 50, baseY: by });
  }
}

carSelect.addEventListener("change", (e) => {
  selectedCar = e.target.value;
  drsControlGroup.style.display = selectedCar === "f1" ? "block" : "none";
  if (selectedCar !== "f1") drsOpen = false;
  updateCarPhysicsAndUI();
});

carSpeedSlider.addEventListener("input", (e) => {
  carSpeedKmh = Number(e.target.value);
  carSpeedValue.textContent = `${carSpeedKmh} km/h`;
  updateCarPhysicsAndUI();
});

rideHeightSlider.addEventListener("input", (e) => {
  rideHeightMm = Number(e.target.value);
  rideHeightValue.textContent = `${rideHeightMm} mm`;
  updateCarPhysicsAndUI();
});

drsToggleBtn.addEventListener("click", () => {
  drsOpen = !drsOpen;
  drsToggleBtn.textContent = drsOpen ? "DRS: OPEN (Low Drag Straight Mode)" : "DRS: CLOSED (High Grip Mode)";
  drsToggleBtn.classList.toggle("open", drsOpen);
  drsHint.textContent = drsOpen ? "Upper rear-wing slot opened! Drag drops, but rear cornering grip is reduced." : "Flap closed for maximum cornering downforce.";
  updateCarPhysicsAndUI();
});

expDoubleSpeedBtn.addEventListener("click", () => {
  carSpeedKmh = carSpeedKmh < 220 ? 300 : 150;
  carSpeedSlider.value = carSpeedKmh;
  carSpeedValue.textContent = `${carSpeedKmh} km/h`;
  updateCarPhysicsAndUI();
});

function calculateCarAero() {
  const vMs = carSpeedKmh / 3.6;
  const q = 0.5 * AIR_DENSITY * vMs * vMs;
  const isBottoming = selectedCar === "f1" && rideHeightMm < 20;

  if (selectedCar === "f1") {
    const area = 1.5;
    let floorCl = isBottoming ? 0.9 : Math.max(0.8, 2.4 - (rideHeightMm - 20) * 0.024);
    let wingCl = drsOpen ? 1.15 : 1.75;
    let totalCl = floorCl + wingCl;
    let totalCd = (drsOpen ? 0.72 : 1.02) + (isBottoming ? 0.18 : 0);
    const df = q * totalCl * area;
    const drag = q * totalCd * area;
    return { df, drag, floorShare: Math.round((floorCl / totalCl) * 100), ld: df / drag, isBottoming };
  } else if (selectedCar === "gt3") {
    const area = 2.05;
    const floorCl = Math.max(0.25, 0.75 - (rideHeightMm - 20) * 0.008);
    const wingCl = 0.85;
    const totalCl = floorCl + wingCl;
    const totalCd = 0.44;
    const df = q * totalCl * area;
    const drag = q * totalCd * area;
    return { df, drag, floorShare: Math.round((floorCl / totalCl) * 100), ld: df / drag, isBottoming: false };
  } else {
    const area = 2.3;
    const df = q * -0.08 * area;
    const drag = q * 0.27 * area;
    return { df, drag, floorShare: 0, ld: df / drag, isBottoming: false };
  }
}

function updateCarPhysicsAndUI() {
  const c = calculateCarAero();
  carDfVal.textContent = `${Math.round(c.df).toLocaleString()} N`;
  carDfEquiv.textContent = c.df >= 0 ? `≈ ${Math.round(c.df / GRAVITY).toLocaleString()} kg pushing tyres down` : `≈ ${Math.abs(Math.round(c.df / GRAVITY))} kg slight lift!`;
  carDragVal.textContent = `${Math.round(c.drag).toLocaleString()} N`;
  carDragEquiv.textContent = `≈ ${Math.round(c.drag / GRAVITY).toLocaleString()} kg air resistance`;
  carFloorShare.textContent = `${c.floorShare}%`;
  carEfficiencySub.textContent = `L/D Efficiency: ${c.ld.toFixed(2)}`;

  if (c.isBottoming) {
    carStateVal.textContent = "Porpoising!";
    carStateVal.className = "metric-number red-text";
    carEngineerNote.textContent = `Floor Stall (${rideHeightMm} mm): Ride height is too low! Airflow chokes under the Venturi tunnels, causing violent bouncing (porpoising) and sudden downforce loss.`;
  } else if (selectedCar === "f1" && drsOpen) {
    carStateVal.textContent = "DRS Active";
    carStateVal.className = "metric-number amber-text";
    carEngineerNote.textContent = `DRS Open at ${carSpeedKmh} km/h: Opening the rear flap shrinks the high-pressure red zone and cuts drag to ${Math.round(c.drag)} N—boosting straight-line speed, but close it before braking!`;
  } else if (selectedCar === "f1") {
    carStateVal.textContent = "Ground Effect";
    carStateVal.className = "metric-number green-text";
    carEngineerNote.textContent = `At ${rideHeightMm} mm ride height, ${c.floorShare}% of your ${Math.round(c.df / GRAVITY)} kg downforce comes from the blue low-pressure Venturi underfloor—creating huge grip with low drag.`;
  } else if (selectedCar === "gt3") {
    carStateVal.textContent = "Track Balanced";
    carStateVal.className = "metric-number green-text";
    carEngineerNote.textContent = `GT3 aerodynamics rely heavily on the front splitter and rear wing (${100 - c.floorShare}% of total downforce) because road-based flat floors can't match F1 Venturi tunnels.`;
  } else {
    carStateVal.textContent = "Low Drag Road";
    carStateVal.className = "metric-number";
    carEngineerNote.textContent = `Road sedans are shaped to minimize drag (${Math.round(c.drag)} N) for fuel/battery efficiency, rather than creating downforce.`;
  }
}

function drawCarScene(time) {
  carCtx.clearRect(0, 0, carCanvas.width, carCanvas.height);
  const groundY = 335;

  // Asphalt track & grid
  carCtx.strokeStyle = "#162238";
  carCtx.lineWidth = 1;
  for (let x = 0; x < carCanvas.width; x += 40) { carCtx.beginPath(); carCtx.moveTo(x, 0); carCtx.lineTo(x, groundY); carCtx.stroke(); }
  carCtx.fillStyle = "#1e293b";
  carCtx.fillRect(0, groundY, carCanvas.width, carCanvas.height - groundY);
  carCtx.strokeStyle = "#334155";
  carCtx.lineWidth = 2;
  carCtx.beginPath(); carCtx.moveTo(0, groundY); carCtx.lineTo(carCanvas.width, groundY); carCtx.stroke();

  carCtx.fillStyle = "#94a3b8";
  carCtx.font = "13px sans-serif";
  carCtx.fillText(`Track Wind Tunnel: ${carSpeedKmh} km/h  |  Ride Height: ${rideHeightMm} mm  →`, 20, 28);

  const clearancePx = Math.max(4, rideHeightMm * 0.35);
  const floorY = groundY - clearancePx;
  const speedIntensity = Math.min(1, Math.pow(carSpeedKmh / 300, 1.5));

  // Pressure Heatmap Glows (Red = High Pressure Push, Blue = Low Pressure Suction)
  const drawPressureBlob = (x, y, r, color, alpha) => {
    const grad = carCtx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, `rgba(${color}, ${alpha})`);
    grad.addColorStop(1, `rgba(${color}, 0)`);
    carCtx.fillStyle = grad;
    carCtx.beginPath(); carCtx.arc(x, y, r, 0, Math.PI * 2); carCtx.fill();
  };

  if (selectedCar === "f1") {
    drawPressureBlob(215, floorY - 12, 48, "255, 82, 82", 0.65 * speedIntensity);
    drawPressureBlob(555, floorY - 78, 52, "255, 82, 82", (drsOpen ? 0.22 : 0.75) * speedIntensity);
    const suctionAlpha = rideHeightMm < 20 ? 0.2 : Math.min(0.85, (1 - rideHeightMm / 95) * speedIntensity * 1.1);
    drawPressureBlob(385, groundY - 4, 115, "59, 130, 246", suctionAlpha);
    drawPressureBlob(225, groundY - 3, 45, "59, 130, 246", 0.65 * speedIntensity);
  } else if (selectedCar === "gt3") {
    drawPressureBlob(220, floorY - 22, 55, "255, 82, 82", 0.65 * speedIntensity);
    drawPressureBlob(350, floorY - 68, 50, "255, 171, 64", 0.45 * speedIntensity);
    drawPressureBlob(550, floorY - 78, 48, "255, 82, 82", 0.65 * speedIntensity);
    drawPressureBlob(390, groundY - 4, 85, "59, 130, 246", 0.45 * speedIntensity);
  } else {
    drawPressureBlob(225, floorY - 28, 55, "255, 82, 82", 0.55 * speedIntensity);
    drawPressureBlob(345, floorY - 72, 50, "255, 171, 64", 0.45 * speedIntensity);
  }

  // Animated Streamlines + Rear Vortices
  const stepPx = (carSpeedKmh / 60) * 4.2;
  carParticles.forEach((pt) => {
    pt.x += stepPx;
    if (pt.x > carCanvas.width + 60) pt.x = -60;
    const streak = 42 + (carSpeedKmh / 340) * 35;
    carCtx.beginPath();
    for (let s = 0; s <= streak; s += 6) {
      const sx = pt.x - s;
      let sy = pt.baseY;
      if (sx > 190 && sx < 580 && sy < groundY - 12 && sy > 175) {
        const bodyArch = Math.sin(((sx - 190) / 390) * Math.PI) * (selectedCar === "f1" ? 48 : 65);
        sy -= bodyArch * Math.exp(-Math.pow((pt.baseY - 260) / 65, 2));
      }
      if (sx > 555 && Math.abs(pt.baseY - 245) < 55) {
        const vortexAmp = drsOpen ? 3 : (selectedCar === "f1" ? 13 : 8);
        sy += Math.sin(sx * 0.09 - time * 14 + pt.baseY) * vortexAmp;
      }
      if (s === 0) carCtx.moveTo(sx, sy); else carCtx.lineTo(sx, sy);
    }
    carCtx.strokeStyle = "rgba(56, 189, 248, 0.7)";
    carCtx.lineWidth = 2;
    carCtx.stroke();
  });

  // Draw Vehicle Silhouette
  carCtx.fillStyle = "#1e293b";
  carCtx.strokeStyle = "#ef4444";
  carCtx.lineWidth = 2.5;

  if (selectedCar === "f1") {
    carCtx.beginPath();
    carCtx.moveTo(205, floorY - 4);
    carCtx.lineTo(275, floorY - 24);
    carCtx.lineTo(355, floorY - 44);
    carCtx.lineTo(425, floorY - 62);
    carCtx.lineTo(525, floorY - 34);
    carCtx.lineTo(545, floorY - 18);
    carCtx.lineTo(490, floorY);
    carCtx.lineTo(290, floorY);
    carCtx.closePath();
    carCtx.fill(); carCtx.stroke();

    carCtx.fillRect(535, floorY - 72, 26, 7);
    carCtx.save();
    carCtx.translate(548, floorY - 82);
    carCtx.rotate(drsOpen ? 0.05 : -0.45);
    carCtx.fillStyle = drsOpen ? "#ffab40" : "#ef4444";
    carCtx.fillRect(-14, -4, 28, 6);
    carCtx.restore();
  } else if (selectedCar === "gt3") {
    carCtx.beginPath();
    carCtx.moveTo(205, floorY);
    carCtx.lineTo(215, floorY - 34);
    carCtx.lineTo(310, floorY - 44);
    carCtx.lineTo(365, floorY - 82);
    carCtx.lineTo(475, floorY - 80);
    carCtx.lineTo(550, floorY - 48);
    carCtx.lineTo(555, floorY);
    carCtx.closePath();
    carCtx.fill(); carCtx.stroke();
    carCtx.fillStyle = "#ef4444";
    carCtx.fillRect(535, floorY - 84, 34, 6);
  } else {
    carCtx.beginPath();
    carCtx.moveTo(210, floorY);
    carCtx.lineTo(220, floorY - 38);
    carCtx.lineTo(310, floorY - 48);
    carCtx.lineTo(365, floorY - 86);
    carCtx.lineTo(470, floorY - 86);
    carCtx.lineTo(535, floorY - 52);
    carCtx.lineTo(555, floorY - 44);
    carCtx.lineTo(555, floorY);
    carCtx.closePath();
    carCtx.fill(); carCtx.stroke();
  }

  // Wheels
  [275, 505].forEach((wx) => {
    carCtx.beginPath();
    carCtx.arc(wx, groundY - 24, 24, 0, Math.PI * 2);
    carCtx.fillStyle = "#0f172a";
    carCtx.fill();
    carCtx.strokeStyle = "#94a3b8";
    carCtx.lineWidth = 3;
    carCtx.stroke();
  });
}

// ==================== DESIGN BATTLES: HEAD-TO-HEAD ====================
const battleCanvas = document.getElementById("battleCanvas");
const bCtx = battleCanvas.getContext("2d");

const battleSpeedSlider = document.getElementById("battle-speed");
const battleSpeedVal = document.getElementById("battle-speed-val");
const wingAProfile = document.getElementById("wingA-profile");
const wingAAoa = document.getElementById("wingA-aoa");
const wingAAoaVal = document.getElementById("wingA-aoa-val");
const wingBProfile = document.getElementById("wingB-profile");
const wingBAoa = document.getElementById("wingB-aoa");
const wingBAoaVal = document.getElementById("wingB-aoa-val");
const battleVerdict = document.getElementById("battle-verdict");

const bADf = document.getElementById("b-a-df");
const bAKg = document.getElementById("b-a-kg");
const bADrag = document.getElementById("b-a-drag");
const bALd = document.getElementById("b-a-ld");
const bBDf = document.getElementById("b-b-df");
const bBKg = document.getElementById("b-b-kg");
const bBDrag = document.getElementById("b-b-drag");
const bBLd = document.getElementById("b-b-ld");

let battleSpeed = 250;
let setupA = { profile: "symmetrical", aoa: 4 };
let setupB = { profile: "high-camber", aoa: 11 };

const battleParticles = [];
for (let r = 0; r < 8; r++) {
  const by = 45 + (r / 7) * (battleCanvas.height - 90);
  for (let i = 0; i < 6; i++) {
    battleParticles.push({ x: (i / 6) * battleCanvas.width + Math.random() * 40, baseY: by });
  }
}

document.getElementById("preset-monza-monaco").addEventListener("click", () => {
  setupA = { profile: "symmetrical", aoa: 3 };
  setupB = { profile: "high-camber", aoa: 13 };
  syncBattleControls();
});

document.getElementById("preset-stall-test").addEventListener("click", () => {
  setupA = { profile: "cambered", aoa: 8 };
  setupB = { profile: "high-camber", aoa: 18 };
  syncBattleControls();
});

function syncBattleControls() {
  wingAProfile.value = setupA.profile;
  wingAAoa.value = setupA.aoa;
  wingAAoaVal.textContent = `${setupA.aoa}°`;
  wingBProfile.value = setupB.profile;
  wingBAoa.value = setupB.aoa;
  wingBAoaVal.textContent = `${setupB.aoa}°`;
  updateBattlePhysicsAndUI();
}

battleSpeedSlider.addEventListener("input", (e) => {
  battleSpeed = Number(e.target.value);
  battleSpeedVal.textContent = `${battleSpeed} km/h`;
  updateBattlePhysicsAndUI();
});

wingAProfile.addEventListener("change", (e) => { setupA.profile = e.target.value; updateBattlePhysicsAndUI(); });
wingAAoa.addEventListener("input", (e) => { setupA.aoa = Number(e.target.value); wingAAoaVal.textContent = `${setupA.aoa}°`; updateBattlePhysicsAndUI(); });
wingBProfile.addEventListener("change", (e) => { setupB.profile = e.target.value; updateBattlePhysicsAndUI(); });
wingBAoa.addEventListener("input", (e) => { setupB.aoa = Number(e.target.value); wingBAoaVal.textContent = `${setupB.aoa}°`; updateBattlePhysicsAndUI(); });

function computeSingleWing(setup) {
  const p = profiles[setup.profile];
  const vMs = battleSpeed / 3.6;
  const q = 0.5 * AIR_DENSITY * vMs * vMs;
  const area = 0.8;
  let cl = (setup.aoa - p.zeroLiftAngle) * 0.105;
  const stalled = setup.aoa > p.stallAngle;
  if (stalled) cl = Math.max(0.2, cl * Math.pow(0.84, setup.aoa - p.stallAngle));
  let cd = p.baseCd + 0.042 * cl * cl + (stalled ? (setup.aoa - p.stallAngle) * 0.045 : 0);
  const df = q * cl * area;
  const drag = q * cd * area;
  return { df, drag, kg: df / GRAVITY, ld: df / drag, stalled };
}

function updateBattlePhysicsAndUI() {
  const resA = computeSingleWing(setupA);
  const resB = computeSingleWing(setupB);

  bADf.textContent = `${Math.round(resA.df).toLocaleString()} N`;
  bAKg.textContent = `≈ ${Math.round(resA.kg)} kg grip${resA.stalled ? " (STALLED)" : ""}`;
  bADrag.textContent = `${Math.round(resA.drag).toLocaleString()} N`;
  bALd.textContent = `Efficiency (L/D): ${resA.ld.toFixed(1)}`;

  bBDf.textContent = `${Math.round(resB.df).toLocaleString()} N`;
  bBKg.textContent = `≈ ${Math.round(resB.kg)} kg grip${resB.stalled ? " (STALLED)" : ""}`;
  bBDrag.textContent = `${Math.round(resB.drag).toLocaleString()} N`;
  bBLd.textContent = `Efficiency (L/D): ${resB.ld.toFixed(1)}`;

  if (resA.stalled && !resB.stalled) {
    battleVerdict.textContent = `Wing B wins! Wing A is stalled at ${setupA.aoa}°, losing grip while creating huge turbulent drag.`;
  } else if (resB.stalled && !resA.stalled) {
    battleVerdict.textContent = `Wing A wins! Wing B is pushed past its stall angle (${setupB.aoa}°), causing airflow separation.`;
  } else if (resB.df > resA.df && resA.drag < resB.drag) {
    const extraKg = Math.round(resB.kg - resA.kg);
    const extraDrag = Math.round(resB.drag - resA.drag);
    battleVerdict.textContent = `Classic F1 Trade-Off: Wing B generates +${extraKg} kg more downforce for cornering, but pays a +${extraDrag} N drag penalty on the straights compared to Wing A.`;
  } else if (resA.df >= resB.df && resA.drag <= resB.drag) {
    battleVerdict.textContent = `Wing A dominates! It produces equal or more downforce with less drag (higher L/D efficiency).`;
  } else {
    battleVerdict.textContent = `Wing B dominates! It produces more downforce with less drag than Wing A.`;
  }
}

function drawBattleWing(centerX, centerY, setup, borderColor) {
  const p = profiles[setup.profile];
  const chord = 200;
  bCtx.save();
  bCtx.translate(centerX, centerY);
  bCtx.rotate((setup.aoa * Math.PI) / 180);
  bCtx.scale(1, -1);
  bCtx.beginPath();
  bCtx.moveTo(-chord / 2, 0);
  bCtx.bezierCurveTo(-chord / 4, p.topCurve * 0.85, chord / 6, p.topCurve * 0.7, chord / 2, 0);
  bCtx.bezierCurveTo(chord / 6, p.bottomCurve * 0.85, -chord / 4, p.bottomCurve * 0.85, -chord / 2, 0);
  bCtx.closePath();
  bCtx.fillStyle = "#1e293b";
  bCtx.fill();
  bCtx.lineWidth = 3;
  bCtx.strokeStyle = setup.aoa > p.stallAngle ? "#ff5252" : borderColor;
  bCtx.stroke();
  bCtx.restore();
}

function drawBattleScene(time) {
  bCtx.clearRect(0, 0, battleCanvas.width, battleCanvas.height);

  // Split divider line
  bCtx.strokeStyle = "#1f2d47";
  bCtx.lineWidth = 2;
  bCtx.setLineDash([6, 6]);
  bCtx.beginPath(); bCtx.moveTo(400, 0); bCtx.lineTo(400, battleCanvas.height); bCtx.stroke();
  bCtx.setLineDash([]);

  // Streamlines across both chambers
  const speedPx = (battleSpeed / 60) * 3.5;
  battleParticles.forEach((pt) => {
    pt.x += speedPx;
    if (pt.x > battleCanvas.width + 50) pt.x = -50;
    const isLeft = pt.x < 400;
    const activeSetup = isLeft ? setupA : setupB;
    const cx = isLeft ? 200 : 600;
    const p = profiles[activeSetup.profile];

    bCtx.beginPath();
    for (let s = 0; s <= 45; s += 6) {
      const sx = pt.x - s;
      const dx = sx - cx;
      const dy = pt.baseY - 190;
      const vf = Math.exp(-(dy * dy) / 9500);
      const wake = dx > -70 ? -(activeSetup.aoa - p.zeroLiftAngle * 0.5) * 1.8 * Math.min(1, (dx + 70) / 180) * vf : 0;
      const turb = (activeSetup.aoa > p.stallAngle && dx > 15 && vf > 0.25)
        ? Math.sin(sx * 0.09 - time * 12 + pt.baseY) * (activeSetup.aoa - p.stallAngle + 1) * 3 * vf : 0;
      const sy = pt.baseY + wake + turb;
      if (s === 0) bCtx.moveTo(sx, sy); else bCtx.lineTo(sx, sy);
    }
    bCtx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    bCtx.lineWidth = 2;
    bCtx.stroke();
  });

  // Labels & Wings
  bCtx.font = "bold 13px sans-serif";
  bCtx.fillStyle = "#ef4444";
  bCtx.fillText(`WING A (${setupA.aoa}°)`, 24, 28);
  bCtx.fillStyle = "#38bdf8";
  bCtx.fillText(`WING B (${setupB.aoa}°)`, 424, 28);

  drawBattleWing(200, 190, setupA, "#ef4444");
  drawBattleWing(600, 190, setupB, "#38bdf8");
}

// ==================== MASTER ANIMATION LOOP ====================
function masterLoop(timestamp) {
  const time = timestamp * 0.001;
  if (activeTab === "wing") {
    drawWingScene(time);
  } else if (activeTab === "f1") {
    drawCarScene(time);
  } else {
    drawBattleScene(time);
  }
  requestAnimationFrame(masterLoop);
}

updatePhysicsAndUI();
updateCarPhysicsAndUI();
updateBattlePhysicsAndUI();
requestAnimationFrame(masterLoop);
