const $ = id => document.getElementById(id);
const MAX_RPM = 9000, MAX_MPH = 200;
let speedMs = 0, leftOn = false, rightOn = false, blink = true;

// Speedometer 0-200 MPH: starts at 142 deg, sweeps 256 deg
const pt = (deg, r, cx = 188, cy = 104) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
const svg = (tag, attr, parent) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attr) e.setAttribute(k, attr[k]);
  return parent.appendChild(e);
};
for (let i = 0; i <= 20; i++) {
  const a = 142 + i * 12.8, big = i % 2 === 0;
  const [x1, y1] = pt(a, big ? 85 : 90), [x2, y2] = pt(a, 99);
  svg('line', { x1, y1, x2, y2, stroke: i >= 17 ? '#ff3030' : '#e8f6ff', 'stroke-width': big ? 4 : 2 }, $('ticks'));
}
for (let i = 0; i <= 10; i++) {
  const [x, y] = pt(142 + i * 25.6, 70);
  const t = svg('text', { x, y: y + 6 }, $('nums'));
  t.textContent = i * 20;
  if (i >= 9) t.style.fill = '#ff3030';
}

function setRPM(rpm) {
  if (rpm <= 1.5) rpm *= MAX_RPM;               // also accepts 0-1 values from FiveM
  const v = Math.min(Math.max(rpm, 0), MAX_RPM) / MAX_RPM;
  rpmTarget = v;
}
// Small tachometer 0-9: starts at 135 deg, sweeps 270 deg
for (let i = 0; i <= 18; i++) {
  const a = 135 + i * 15, big = i % 2 === 0;
  const [x1, y1] = pt(a, big ? 44 : 47, 60, 208), [x2, y2] = pt(a, 52, 60, 208);
  svg('line', { x1, y1, x2, y2, stroke: i >= 16 ? '#ff3030' : '#e8f6ff', 'stroke-width': big ? 3 : 1.5 }, $('tachTicks'));
}
for (let i = 0; i <= 9; i++) {
  const [x, y] = pt(135 + i * 30, 35, 60, 208);
  const t = svg('text', { x, y: y + 4 }, $('tachNums'));
  t.textContent = i;
  if (i >= 8) t.style.fill = '#ff3030';
}
function drawSpeed() {}                            // drawn by animate()
let speedNow = 0, rpmTarget = 0, rpmNow = 0, last = 0;
function animate(time) {                           // both needles share one easing
  const k = 1 - Math.exp(-Math.min(time - last, 100) / 120);
  last = time;
  const target = Math.abs(speedMs) * 2.236936;     // always MPH
  const elapsed = Math.max(time - bootStart, 0);
  const p = Math.max(elapsed - INTRO_MS, 0) / BOOT_MS;
  $('hud').classList.toggle('intro', elapsed < INTRO_MS + 700); // overlaps the sweep
  $('hud').classList.toggle('boot', elapsed >= INTRO_MS && p < 1);
  if (p < 1) {                                     // needles go to max and back
    const sweep = Math.sin(Math.PI * p);
    speedNow = sweep * MAX_MPH;
    rpmNow = sweep;
  } else {
    speedNow += (target - speedNow) * k;
    rpmNow += (rpmTarget - rpmNow) * k;
  }
  $('speed').textContent = Math.round(speedNow);
  $('warn').classList.toggle('over', p >= 1 && Math.round(target) > 60);   // red blink above 60 MPH
  $('needle').style.transform = `rotate(${142 + Math.min(speedNow, MAX_MPH) / MAX_MPH * 256}deg)`;
  $('tach').style.transform = `rotate(${135 + rpmNow * 270}deg)`;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
function setSpeed(v) { speedMs = v; drawSpeed(); }
function setSpeedMode() {}                     // locked to MPH
const INTRO_MS = 1800, BOOT_MS = 1600;              // name intro, then needle sweep
let engineOn = false, bootStart = performance.now();   // sweep on first load
function setEngine(on) {
  if (on && !engineOn) bootStart = performance.now();  // and on every engine start
  engineOn = !!on;
  $('hud').classList.toggle('off', !on);
}
function setGear(g) { $('gear').textContent = g === 0 || g === -1 ? 'R' : g; }
function bar(id, v, color) {
  v = Math.min(Math.max(v, 0), 1);
  const c = v < .2 ? '#ff3b3b' : color;          // red below 20%
  $(id).setAttribute('stroke-dasharray', `${100 * v} 200`);
  $(id).style.opacity = v ? 1 : 0;
  $(id).style.stroke = $(id + 'Pct').style.fill = c;
  $(id + 'Pct').textContent = Math.round(v * 100) + '%';
}
function setFuel(v) { bar('fuel', v, '#7fd4ff'); }
function setHealth(v) { bar('health', v, '#e8f6ff'); }
function icon(id, on, color) {
  $(id).classList.toggle('on', !!on);
  $(id).style.fill = on ? color : '#fff';
}
function setHeadlights(s) { icon('light', s, s === 2 ? '#7fd4ff' : '#e8f6ff'); } // 0 off, 1 low beam, 2 high beam
function setSeatbelts(on) {                       // red when unfastened
  beltOn = !!on;
  if (beltOn) stopChime(); else startChime();
  icon('belt', true, on ? '#e8f6ff' : '#ff3b3b');
}
function setDoorLock(on) {                       // red = locked, blue = unlocked
  $('lock').classList.add('on');                // always lit
  $('lock').setAttribute('color', on ? '#ff3b3b' : '#7fd4ff');
  $('shackle').setAttribute('d', on ? 'M-4 -2V-5a4 4 0 0 1 8 0V-2' : 'M-4 -2V-7a4 4 0 0 1 8 0V-5');
}
// Same behaviour as the template: any truthy value means locked
function setLocked(state) { setDoorLock(!!state); }
function setVehicleLocked(v) { setLocked(v); }
function setDoorsLocked(v) { setLocked(v); }
function setLock(v) { setLocked(v); }
window.addEventListener('message', e => {
  if (e.data && e.data.locked !== undefined) setLocked(e.data.locked);
});
// Seatbelt chime (generated, no audio file needed)
const CHIME_VOLUME = 0.15;                          // 0-1
let beltOn = null, audio = null, chimeTimer = null;
const voices = new Set();
function chime() {                                  // two pings and an echo
  audio.resume();
  tone(1175, 0); tone(1760, .1, .16);
  tone(1760, .28, .2, .3);
}
function startChime() {                             // repeats until fastened
  if (chimeTimer) return;                           // safe if called every frame
  audio = audio || new AudioContext();
  chime();
  chimeTimer = setInterval(chime, 900);
}
function stopChime() {                              // cuts the sound at once
  clearInterval(chimeTimer); chimeTimer = null;
  voices.forEach(o => { o.stop(); o.disconnect(); });
  voices.clear();
}
function tone(freq, delay, len = .09, vol = 1) {    // short digital blip
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq * .94, t);
  o.frequency.exponentialRampToValueAtTime(freq, t + .03);
  g.gain.setValueAtTime(.001, t);
  g.gain.exponentialRampToValueAtTime(CHIME_VOLUME * vol, t + .008);
  g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + len + .01);
  voices.add(o); o.onended = () => voices.delete(o);
}
document.addEventListener('click', () => audio && audio.resume()); // browsers need one click
function setIndicators(l, r) {
  if (!!l === leftOn && !!r === rightOn) return;   // unchanged: keep blink rhythm
  leftOn = !!l; rightOn = !!r; blink = true;
  drawSigns();
}
function setLeftIndicator(on) { setIndicators(on, rightOn); }
function setRightIndicator(on) { setIndicators(leftOn, on); }
window.addEventListener('message', e => {          // from client.lua
  if (e.data && e.data.type === 'indicator') setIndicators(e.data.left, e.data.right);
});
function drawSigns() {
  icon('left', leftOn && blink, '#7fd4ff');
  icon('right', rightOn && blink, '#7fd4ff');
}
setInterval(() => { blink = !blink; drawSigns(); }, 450);
function setOdometer() {}                      // not displayed

setRPM(0); setFuel(1); setHealth(1); setSpeed(0); setDoorLock(false);
