'use strict';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#game');
const stage = $('#stage');
const frame = $('#frame');
const compactLayout = matchMedia('(max-width: 760px)');
const dialog = $('#modal');
const dialogBody = $('#dialog-body');
const ctx = canvas.getContext('2d');
const H = 600;
const FLOOR = 553;
const R = 17;
const MIN_ALTITUDE = 27;
const MAX_ALTITUDE = FLOOR - R - 8;
const ALTITUDE_STEP = 48;
const COURSE_CHUNK = 720;
const PREDATOR_RANGE = 425;
const TAU = Math.PI * 2;
const STORAGE = 'wormy-wings-v1';
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, f) => a + (b - a) * f;
const random = (min, max) => lerp(min, max, Math.random());
const mod = (n, m) => ((n % m) + m) % m;
const format = (value) => value.toLocaleString('ru-RU');

const zones = [
  { name: 'Цветочная поляна', min: 0, icon: '✿', speed: 190, spacing: 405, sky: ['#83cce9', '#e1f5e2'], hills: ['#a8d5ba', '#77bfa0', '#65ad74'], turf: ['#add777', '#589e56'] },
  { name: 'Волшебный лес', min: 500, icon: '♣', speed: 213, spacing: 400, sky: ['#86bfc7', '#d3ebcf'], hills: ['#9dbdb4', '#72a993', '#508b72'], turf: ['#8fc58b', '#43816c'] },
  { name: 'Горная долина', min: 1500, icon: '▲', speed: 237, spacing: 415, sky: ['#a6c9ee', '#fbe0d4'], hills: ['#b8b3dc', '#9dadd4', '#8099c3'], turf: ['#a9b5d3', '#6b8aa7'] },
  { name: 'Облачное королевство', min: 3000, icon: '☁', speed: 267, spacing: 433, sky: ['#b9b4e8', '#ffded7'], hills: ['#e4c9e7', '#c0b3e9', '#a697d7'], turf: ['#d7c6eb', '#9285bf'] },
  { name: 'Ночной мир', min: 5000, icon: '☾', speed: 292, spacing: 450, sky: ['#282750', '#6a598e'], hills: ['#66598b', '#5b4e84', '#4f4779'], turf: ['#7169a5', '#403b67'] }
];
const worms = [
  { name: 'Зелёный', color: '#9ddd65', dark: '#426a3d', radius: 8, value: 10, probability: 0.55 },
  { name: 'Синий', color: '#83d9ff', dark: '#355a86', radius: 10, value: 25, probability: 0.22 },
  { name: 'Фиолетовый', color: '#c9a7f4', dark: '#675285', radius: 12, value: 50, probability: 0.14 },
  { name: 'Золотой', color: '#ffd970', dark: '#986026', radius: 8, value: 100, probability: 0.03, rare: true },
  { name: 'Розовый', color: '#ffa6c4', dark: '#9d4d6e', radius: 10, value: 30, probability: 0.045, rare: true, extra: '+1 жизнь' },
  { name: 'Радужный', color: '#91dfd7', dark: '#6b4f80', radius: 12, value: 50, probability: 0.015, rare: true, extra: '×2 · 10 с' }
];
const powers = {
  shield: { name: 'Щит', icon: '⬟', color: '#ffda79', duration: 0, detail: 'Защищает от одного столкновения.' },
  magnet: { name: 'Магнит', icon: '∩', color: '#ff9fb8', duration: 8, detail: 'Притягивает ближайших червячков 8 секунд.' },
  slow: { name: 'Снежинка', icon: '❄', color: '#a6e7fa', duration: 5, detail: 'Замедляет препятствия на 5 секунд.' },
  feather: { name: 'Перо', icon: '❧', color: '#e0c3ff', duration: 5, detail: 'Даёт неуязвимость на 5 секунд.' },
  star: { name: 'Звезда', icon: '★', color: '#ffef9c', detail: 'Даёт 75 очков.' },
  clover: { name: 'Клевер', icon: '✤', color: '#c9efac', detail: 'Восстанавливает одну жизнь. При полных сердечках даёт 25 очков.' },
  dew: { name: 'Роса', icon: '♦', color: '#b8f3ed', detail: 'Снимает эффекты тумана и репейника и добавляет 20 очков.' }
};
const penalties = {
  fog: { name: 'Туман', icon: '≈', color: '#e3c6e9', duration: 5, detail: 'На 5 секунд слегка затуманивает видимость вдали.' },
  burr: { name: 'Репейник', icon: '✷', color: '#ffccaf', duration: 5, detail: 'На 5 секунд замедляет смену высоты.' },
  leak: { name: 'Трещина', icon: 'ϟ', color: '#f1afd2', detail: 'Отнимает до 30 очков.' }
};
const achievements = [
  { id: 'flight', name: 'Первый полёт', detail: 'Набрать 100 очков', icon: '✦' },
  { id: 'hunter', name: 'Охотник за червячками', detail: 'Собрать 50 червячков за одну игру', icon: '◉' },
  { id: 'gold', name: 'Золотая удача', detail: 'Поймать золотого червячка', icon: '★' },
  { id: 'master', name: 'Мастер полёта', detail: 'Преодолеть 30 препятствий без столкновений', icon: '❋' },
  { id: 'legend', name: 'Легенда небес', detail: 'Набрать 5000 очков', icon: '✶' }
];
const skins = [
  { name: 'Жёлтая птичка', colors: ['#fff19c', '#ffc245', '#f4a234', '#9b5a2c'] },
  { name: 'Розовый фламинго', award: 'flight', colors: ['#ffe0ea', '#f68ab0', '#e46d9c', '#884664'] },
  { name: 'Голубой попугай', award: 'hunter', colors: ['#dffbff', '#6fc6ef', '#439ddd', '#3d627a'] },
  { name: 'Маленькая сова', award: 'master', colors: ['#ffe3bd', '#b98264', '#98664f', '#6c473d'] },
  { name: 'Птичка-единорог', award: 'legend', colors: ['#fff3ff', '#e2bff8', '#b98de2', '#76548d'] },
  { name: 'Золотая птичка', award: 'gold', colors: ['#fff7af', '#ffcc37', '#f5a514', '#8c551f'] }
];
const skinAvailable = (index, profile) => Boolean(skins[index] &&
  (profile.openSkins.includes(index) || profile.awards.includes(skins[index].award)));

function loadProfile() {
  const defaults = { best: 0, sound: true, awards: [], openSkins: [0], skin: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE));
    if (!raw || typeof raw !== 'object') return defaults;
    const profile = {
      best: Number.isSafeInteger(raw.best) && raw.best >= 0 ? raw.best : 0,
      sound: raw.sound !== false,
      awards: achievements.filter(({ id }) => raw.awards?.includes?.(id)).map(({ id }) => id),
      openSkins: [0, ...skins.flatMap((skin, index) =>
        index && raw.openSkins?.includes?.(index) ? [index] : [])],
      skin: Number.isInteger(raw.skin) ? raw.skin : 0
    };
    if (!skinAvailable(profile.skin, profile)) profile.skin = 0;
    return profile;
  } catch {
    return defaults;
  }
}

const profile = loadProfile();
function saveProfile() {
  try { localStorage.setItem(STORAGE, JSON.stringify(profile)); }
  catch { /* The game can continue when browser storage is unavailable. */ }
}

let W = 1120;
let drawScale = 1;
let run;
let mode = 'menu';
let panel = '';
let sceneTime = 0;
let menuDistance = 0;
let lastFrame = 0;
let accumulator = 0;
let lastHud = '';

function resize() {
  const { width, height } = stage.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  drawScale = canvas.height / H;
  W = canvas.width / drawScale;
}
const forwardAnchor = () => clamp(W * 0.23, 63, 258);
const birdX = () => lerp(forwardAnchor(), W - forwardAnchor(), run?.look ?? 0);
new ResizeObserver(resize).observe(stage);
resize();

// Web Audio synthesizes the soundtrack and short effects using local oscillators.
let audio;
let audioBus;
let musicBus;
let effectBus;
let nextNote = 0;
let musicIndex = 0;
const melody = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 81, 77, 76, 74];
const effects = {
  flap: [57, 69], worm: [76, 84], rare: [72, 79, 84, 91], hit: [47, 37],
  heal: [65, 69, 74, 81], power: [64, 71, 76, 83], start: [67, 72, 79],
  record: [67, 72, 76, 79, 84, 79, 84, 88, 91]
};

function wakeAudio() {
  if (!profile.sound || document.hidden) return;
  try {
    const AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!audio && AudioClass) {
      audio = new AudioClass();
      audioBus = audio.createGain();
      musicBus = audio.createGain();
      effectBus = audio.createGain();
      musicBus.connect(audioBus);
      effectBus.connect(audioBus);
      audioBus.connect(audio.destination);
      nextNote = audio.currentTime;
    }
    if (audio?.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Some browsers disable audio output. */ }
}

function syncAudio() {
  if (!audio) return;
  const now = audio.currentTime;
  audioBus.gain.setTargetAtTime(profile.sound && !document.hidden ? 0.55 : 0, now, 0.02);
  musicBus.gain.setTargetAtTime(mode === 'running' ? 1 : 0, now, 0.035);
}

function note(midi, time, length, volume, type, destination) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
  oscillator.connect(gain).connect(destination);
  oscillator.start(time);
  oscillator.stop(time + length + 0.02);
}

function sound(id) {
  if (!profile.sound || !audio || audio.state === 'closed') return;
  const long = id === 'record';
  const volume = id === 'flap' ? 0.057 : 0.11;
  effects[id].forEach((midi, index) => note(midi, audio.currentTime + index * (long ? 0.115 : 0.061),
    long ? 0.31 : 0.145, volume, id === 'hit' ? 'triangle' : 'sine', effectBus));
}

function music() {
  if (!profile.sound || audio?.state !== 'running' || mode !== 'running') return;
  const now = audio.currentTime;
  if (nextNote < now - 0.12) nextNote = now;
  while (nextNote < now + 0.11) {
    const index = musicIndex++ % melody.length;
    note(melody[index], nextNote, 0.37, 0.05, 'sine', musicBus);
    if (index % 4 === 0) note([48, 50, 48, 53][index / 4], nextNote, 0.84, 0.027, 'triangle', musicBus);
    nextNote += index % 2 === 0 ? 0.31 : 0.22;
  }
}

// The fixed simulation clock also drives active abilities. Pause freezes both.
function newRun() {
  return {
    t: 0, y: 290, targetY: 290, vy: 0, lives: 3, score: 0, count: 0, passed: 0,
    clean: 0, combo: 0, bestAtStart: profile.best, awards: [],
    zone: 0, lastZone: 0, transition: 0, distance: 0, speed: zones[0].speed,
    invulnerable: 0, rainbow: 0, double: 0, shield: false,
    magnet: 0, slow: 0, feather: 0, flapUntil: 0, eatUntil: 0,
    joyUntil: 0, hitUntil: 0, noticeUntil: 0, powerAt: 3, penaltyAt: 13, fog: 0, burr: 0, caught: null,
    facing: 1, look: 0, steering: 0, steerUntil: 0, heldSteering: new Map(),
    course: new Map(), ahead: { count: 0, y: 292, x: 0 }, behind: { count: 0, y: 292, x: -420 },
    hazards: [], pickups: [], particles: [], labels: []
  };
}

function active(key) {
  return run[key] > run.t;
}

function showNotice(message, length = 2.5) {
  $('#notice').textContent = message;
  $('#notice').hidden = false;
  run.noticeUntil = run.t + length;
}

function award(id) {
  if (profile.awards.includes(id)) return;
  profile.awards.push(id);
  run.awards.push(id);
  const index = skins.findIndex((skin) => skin.award === id);
  if (!profile.openSkins.includes(index)) profile.openSkins.push(index);
  saveProfile();
  showNotice('✦  ' + achievements.find((item) => item.id === id).name);
}

function addScore(base, x, y, color = '#fff7cb') {
  const earned = base * (active('double') || active('rainbow') ? 2 : 1);
  run.score += earned;
  run.labels.push({ x, y, value: '+' + earned, color, life: 0.9 });
  if (run.score > profile.best) {
    profile.best = run.score;
    saveProfile();
  }
  const next = zones.findLastIndex((zone) => run.score >= zone.min);
  if (next > run.zone) {
    run.lastZone = run.zone;
    run.zone = next;
    run.transition = run.t;
    showNotice(zones[next].icon + '  ' + zones[next].name, 3);
  }
  if (run.score >= 100) award('flight');
  if (run.score >= 5000) award('legend');
}

function getWormType() {
  let weight = Math.random();
  for (let index = 0; index < worms.length; index++) {
    weight -= worms[index].probability;
    if (weight < 0) return index;
  }
  return 0;
}

function pickup(chunk, x, y, type, kind = 'worm') {
  chunk.pickups.push({ x, y, type, kind, phase: random(0, TAU), gone: false });
}

// The worm trail leads around terrain with gradual height changes. Predators
// can cross the trail during a chase, so a clear approach still leaves room to dodge.
const habitat = [
  ['flowers', 'grove', 'flowers', 'branch'],
  ['grove', 'branch', 'predator', 'grove'],
  ['ridge', 'predator', 'ridge', 'cloud'],
  ['island', 'cloud', 'predator', 'island'],
  ['crystals', 'branch', 'predator', 'island', 'cloud']
];
const hazardWidths = { flowers: 152, grove: 146, branch: 155, ridge: 188, predator: 152, island: 182, cloud: 177, crystals: 158 };

function spawnHazard(x, direction, trail) {
  const index = trail.count++;
  const kinds = habitat[run.zone];
  const kind = index % 4 === 3 && run.zone === 0 ? 'predator' : kinds[index % kinds.length];
  const safeY = clamp(trail.y + random(-88, 88), 167, 371);
  trail.y = safeY;
  const side = safeY < 240 ? 1 : safeY > 345 ? -1 : (index % 2 ? -1 : 1);
  const edge = kind === 'branch' ? safeY - 92 : Math.min(safeY + 93, FLOOR - 90);
  const flying = ['predator', 'cloud', 'island'].includes(kind);
  const y = flying ? clamp(safeY + side * (kind === 'island' ? 159 : 142), 48, 496) : edge;
  const hazard = { x, y, width: hazardWidths[kind], kind, safeY, homeX: x, homeY: y,
    facing: -direction, from: -direction, vx: 0, vy: 0, chasingUntil: 0, restUntil: 0,
    motion: 0, phase: random(0, TAU), done: false, touched: false, contact: false };

  const key = Math.floor(x / COURSE_CHUNK);
  if (!run.course.has(key)) run.course.set(key, { hazards: [], pickups: [] });
  const chunk = run.course.get(key);
  chunk.hazards.push(hazard);

  for (let i = 0; i < 3; i++) {
    pickup(chunk, x + direction * (-124 + i * 50), safeY + (i - 1) * 16, getWormType());
  }
  pickup(chunk, x + direction * 100, safeY + random(-18, 18), getWormType());

  if (run.t >= run.powerAt) {
    const items = Object.keys(powers);
    pickup(chunk, x + direction * 157, safeY, items[Math.floor(random(0, items.length))], 'power');
    run.powerAt = run.t + random(5, 8);
  }
  if (run.t >= run.penaltyAt) {
    const items = Object.keys(penalties);
    pickup(chunk, x + direction * 153, safeY + (safeY > 275 ? -76 : 76),
      items[Math.floor(random(0, items.length))], 'penalty');
    run.penaltyAt = run.t + random(5, 9);
  }
}

function screenX(worldX) {
  return worldX - run.distance + birdX();
}

function updateCourse() {
  const left = run.distance - birdX();
  const right = left + W;
  const spacing = zones[run.zone].spacing;
  while (run.ahead.x <= right + 210) {
    spawnHazard(run.ahead.x, 1, run.ahead);
    run.ahead.x += spacing;
  }
  while (run.behind.x >= left - 210) {
    spawnHazard(run.behind.x, -1, run.behind);
    run.behind.x -= spacing;
  }

  // Keep authored encounters and their collected/cleared state on backtracking.
  // Only chunks near the camera need simulation or drawing.
  const padding = PREDATOR_RANGE + 110;
  run.hazards = [];
  run.pickups = [];
  for (let key = Math.floor((left - padding) / COURSE_CHUNK);
    key <= Math.floor((right + padding) / COURSE_CHUNK); key++) {
    const chunk = run.course.get(key);
    if (!chunk) continue;
    run.hazards.push(...chunk.hazards);
    for (const item of chunk.pickups) {
      if (!item.gone) run.pickups.push(item);
    }
  }
}

function steer(direction, source, held) {
  if (mode !== 'running') return;
  run.steering = direction;
  if (held) run.heldSteering.set(source, direction);
  run.steerUntil = run.t + (direction < 0 ? 0.34 : 0.24);
}

function releaseSteering(source) {
  if (!run?.heldSteering.delete(source)) return;
  if (run.heldSteering.size) run.steering = [...run.heldSteering.values()].at(-1);
}

function clearSteering() {
  if (!run) return;
  run.heldSteering.clear();
  run.steerUntil = 0;
}

function steeringActive() {
  return run.heldSteering.size > 0 || run.t < run.steerUntil;
}

function setAltitude(y) {
  if (mode !== 'running') return;
  const next = clamp(y, MIN_ALTITUDE, MAX_ALTITUDE);
  if (Math.abs(run.targetY - next) < 0.5) return;
  run.targetY = next;
  run.flapUntil = run.t + 0.19;
  burst(birdX() - run.facing * 21, run.y + 6, '#fff6ca', 3, 43);
  sound('flap');
}

function changeAltitude(direction) {
  if (mode === 'running') setAltitude(run.targetY + direction * ALTITUDE_STEP);
}

function burst(x, y, color, count, speed = 125) {
  for (let i = 0; i < count; i++) {
    const angle = random(0, TAU);
    const velocity = random(speed * 0.3, speed);
    const life = random(0.22, 0.63);
    run.particles.push({
      x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity,
      life, max: life, size: random(2, 5), color
    });
  }
}

function collect(item, y) {
  item.gone = true;
  const x = screenX(item.x);
  if (item.kind === 'penalty') {
    const penalty = penalties[item.type];
    if (item.type === 'leak') {
      const lost = Math.min(30, run.score);
      run.score -= lost;
      if (lost) run.labels.push({ x, y, value: '−' + lost, color: penalty.color, life: 0.95 });
    } else {
      run[item.type] = run.t + penalty.duration;
    }
    burst(x, y, penalty.color, 16);
    showNotice(penalty.icon + '  ' + penalty.name);
    sound('hit');
    return;
  }
  if (item.kind === 'power') {
    const power = powers[item.type];
    if (item.type === 'shield') run.shield = true;
    if (power.duration) run[item.type] = run.t + power.duration;
    if (item.type === 'star') addScore(75, x, y, power.color);
    if (item.type === 'clover') {
      if (run.lives < 5) {
        run.lives++;
        run.labels.push({ x, y, value: '+1 ♥', color: power.color, life: 1 });
      } else {
        addScore(25, x, y, power.color);
      }
    }
    if (item.type === 'dew') {
      run.fog = 0;
      run.burr = 0;
      addScore(20, x, y, power.color);
    }
    run.joyUntil = run.t + 0.55;
    burst(x, y, power.color, 20);
    showNotice(power.icon + '  ' + power.name);
    sound(item.type === 'clover' ? 'heal' : 'power');
    return;
  }
  const worm = worms[item.type];
  run.count++;
  run.combo++;
  run.eatUntil = run.t + 0.27;
  addScore(worm.value, x, y, worm.color);
  burst(x, y, worm.color, worm.rare ? 22 : 10);
  if (worm.rare) run.joyUntil = run.t + 0.63;

  // A triggering pickup pays its usual value before activating a new ×2.
  if (item.type === 3) award('gold');
  if (item.type === 4) {
    if (run.lives < 5) {
      run.lives++;
      run.labels.push({ x: x + 12, y: y + 23, value: '+1 ♥', color: '#ffc0d5', life: 1 });
      sound('heal');
    } else {
      sound('rare');
    }
  } else {
    sound(worm.rare ? 'rare' : 'worm');
  }
  if (item.type === 5) {
    run.rainbow = run.t + 10;
    showNotice('✦  Радужный червячок · ×2');
  }
  if (run.combo === 5) {
    run.combo = 0;
    run.double = run.t + 10;
    showNotice('✦  Комбо · ×2');
    sound('power');
  }
  if (run.count >= 50) award('hunter');
}

function collide(x, y, predator) {
  run.combo = 0;
  run.clean = 0;
  if (active('invulnerable') || active('feather')) return;
  run.hitUntil = run.t + 0.43;
  if (run.shield) {
    run.shield = false;
    run.invulnerable = run.t + 2;
    burst(x, y, '#ffe99e', 21);
    showNotice('Щит защитил птичку');
    sound('power');
    return;
  }
  run.lives--;
  run.invulnerable = run.t + 2;
  if (predator) {
    predator.chasingUntil = 0;
    predator.restUntil = run.t + 3.2;
    run.caught = { hazard: predator, until: run.t + 0.37 };
    showNotice('Хищная птица поймала птичку!');
  }
  burst(x, y, '#ffc69f', 20);
  sound('hit');
  if (run.lives <= 0) {
    if (predator) setMode('finishing');
    else endRun();
  }
}

function hazardY(hazard) {
  const phase = hazard.motion * 1.65 + hazard.phase;
  if (hazard.kind === 'predator') return hazard.y;
  if (hazard.kind === 'cloud') return hazard.y + Math.sin(phase * .75) * 24;
  if (hazard.kind === 'island') return hazard.y + Math.sin(phase * .6) * 13;
  return hazard.y;
}

// Predators steer toward a point ahead of the player, then break off to recover.
function movePredator(hazard, dt, speedScale) {
  const dx = run.distance - hazard.x;
  const dy = run.y - hazard.y;
  if (run.t >= hazard.restUntil && Math.abs(dx) < 248 && Math.abs(dy) < 172) {
    hazard.chasingUntil = run.t + 3.4;
    hazard.restUntil = hazard.chasingUntil + 3.1;
  }
  const chasing = run.t < hazard.chasingUntil;
  const phase = hazard.motion * 1.13 + hazard.phase;
  const left = hazard.homeX - PREDATOR_RANGE;
  const right = hazard.homeX + PREDATOR_RANGE;
  const targetX = chasing
    ? clamp(run.distance + run.speed * .14, left, right)
    : hazard.homeX + Math.sin(phase) * 47;
  const targetY = chasing
    ? clamp(run.y + run.vy * .13, MIN_ALTITUDE, MAX_ALTITUDE)
    : hazard.homeY + Math.sin(phase * 1.35) * 29;
  const speed = zones[run.zone].speed * speedScale * (chasing ? 1.28 : .76);
  const steer = Math.min(dt * (chasing ? 3.9 : 2.5), 1);
  hazard.vx = lerp(hazard.vx, clamp((targetX - hazard.x) * 2.6, -speed, speed), steer);
  hazard.vy = lerp(hazard.vy, clamp((targetY - hazard.y) * 3.1, -155 * speedScale, 155 * speedScale), steer);
  hazard.x = clamp(hazard.x + hazard.vx * dt, left, right);
  hazard.y = clamp(hazard.y + hazard.vy * dt, MIN_ALTITUDE, MAX_ALTITUDE);
  if (Math.abs(hazard.vx) > 25) hazard.facing = Math.sign(hazard.vx);
}

// Collision circles follow the solid shapes. Decorative leaves, wing tips and
// wisps leave some visual clearance for the player.
const hazardCircles = {
  flowers: [[-48, 33, 19], [-17, 20, 23], [18, 32, 21], [49, 46, 17]],
  grove: [[-40, 42, 26], [-18, 29, 32], [18, 45, 27], [45, 65, 20]],
  branch: [[-53, -41, 23], [-17, -22, 22], [22, -35, 21], [55, -57, 19]],
  ridge: [[-50, 69, 34], [-12, 35, 30], [26, 59, 33], [63, 92, 26]],
  island: [[-56, 1, 22], [-20, 4, 31], [23, 7, 32], [61, 0, 18], [4, 36, 21]],
  cloud: [[-52, 12, 24], [-18, 1, 30], [21, -8, 32], [57, 7, 25]],
  crystals: [[-46, 55, 22], [-13, 30, 23], [16, 46, 23], [46, 69, 23]],
  predator: [[-36, 2, 17], [-12, 0, 21], [15, 5, 19], [36, 2, 13]]
};

function circleRect(x, y, radius, left, top, width, height) {
  const dx = x - clamp(x, left, left + width);
  const dy = y - clamp(y, top, top + height);
  return dx * dx + dy * dy < radius * radius;
}

function hitsHazard(hazard, y, x) {
  if (Math.abs(hazard.x - x) > hazard.width / 2 + R) return false;
  if (hazardCircles[hazard.kind].some(([dx, dy, radius]) =>
    Math.hypot(x - hazard.x - (hazard.kind === 'predator' ? -hazard.facing * dx : dx), run.y - y - dy) < R + radius)) return true;
  if (['flowers', 'grove', 'ridge', 'crystals'].includes(hazard.kind)) {
    return circleRect(x, run.y, R, hazard.x - 38, y + 76, 76, Math.max(0, FLOOR - y - 76));
  }
  if (hazard.kind === 'branch') {
    return circleRect(x, run.y, R, hazard.x - 56, 0, 101, y - 50);
  }
  return false;
}

function step(dt) {
  run.t += dt;
  const zone = zones[run.zone];
  const speedScale = active('slow') ? .63 : 1;
  const steering = steeringActive() ? run.steering : 0;
  const targetSpeed = zone.speed * speedScale * (steering < 0 ? -.98 : steering > 0 ? 1.76 : 1);
  run.speed = lerp(run.speed, targetSpeed, Math.min(dt * 10, 1));
  run.distance += run.speed * dt;
  if (Math.abs(run.speed) > 20) run.facing = Math.sign(run.speed);
  run.look = lerp(run.look, steering < 0 || run.speed < 0 ? .9 : 0, Math.min(dt * 5, 1));
  const x = birdX();

  // Move toward the commanded height and stop there exactly, even after a hit.
  const glide = active('burr') ? 186 : 415;
  const difference = run.targetY - run.y;
  const shift = Math.abs(difference) < 0.6 ? difference : clamp(difference * 9.5, -glide, glide) * dt;
  run.y += shift;
  run.vy = shift / dt;

  updateCourse();
  for (const hazard of run.hazards) {
    const predator = hazard.kind === 'predator';
    hazard.motion += dt * speedScale;
    if (predator) movePredator(hazard, dt, speedScale);
    const contact = hitsHazard(hazard, hazardY(hazard), run.distance);
    if (contact && !hazard.contact) {
      hazard.touched = true;
      collide(x, run.y, predator ? hazard : undefined);
      if (mode !== 'running') return;
    }
    hazard.contact = contact;
    const separation = run.distance - hazard.homeX;
    if (!hazard.done && separation * hazard.from < -(hazard.width / 2 + R)) {
      hazard.done = true;
      if (!hazard.touched) {
        run.passed++;
        run.clean++;
        addScore(5, x + run.facing * 25, run.y - 30);
        if (run.clean >= 30) award('master');
      }
    }
  }

  for (const item of run.pickups) {
    let y = item.y + Math.sin(run.t * 4 + item.phase) * 6;
    let dx = run.distance - item.x;
    let separation = Math.hypot(dx, run.y - y);
    if (item.kind === 'worm' && active('magnet') && separation < 150 && separation > 1) {
      const pull = Math.min(1, 370 * dt / separation);
      item.x += dx * pull;
      item.y += (run.y - y) * pull;
      y = item.y + Math.sin(run.t * 4 + item.phase) * 6;
      dx = run.distance - item.x;
      separation = Math.hypot(dx, run.y - y);
    }
    if (separation < R + (item.kind === 'worm' ? worms[item.type].radius + 13 : 19)) collect(item, y);
  }
  run.particles = run.particles.filter((particle) => particle.life > 0);
  for (const particle of run.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 106 * dt;
  }
  run.labels = run.labels.filter((label) => label.life > 0);
  for (const label of run.labels) {
    label.life -= dt;
    label.y -= 46 * dt;
    label.x -= 12 * dt;
  }
  if (run.noticeUntil <= run.t) $('#notice').hidden = true;
}

// All scenery and sprites are painted in Canvas. The distance multipliers
// keep the sky, hills and foreground scrolling at different speeds.
const hash = (n) => mod(Math.sin(n * 127.1 + 31.7) * 43758.5453, 1);

function ellipse(x, y, rx, ry, fill, stroke, line = 1, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

function shape(fill, stroke, line, draw) {
  ctx.beginPath();
  draw();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

function box(x, y, width, height, radius, fill, stroke, line = 1) {
  if (width <= 0 || height <= 0) return;
  shape(fill, stroke, line, () => ctx.roundRect(x, y, width, height, radius));
}

function gradient(x1, y1, x2, y2, stops) {
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  stops.forEach(([stop, color]) => g.addColorStop(stop, color));
  return g;
}

function mix(a, b, f) {
  const first = Number.parseInt(a.slice(1), 16);
  const second = Number.parseInt(b.slice(1), 16);
  const parts = [16, 8, 0].map((shift) =>
    Math.round(lerp((first >> shift) & 255, (second >> shift) & 255, f)));
  return '#' + parts.map((value) => value.toString(16).padStart(2, '0')).join('');
}

function spark(x, y, size, color) {
  shape(color, null, 0, () => {
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.16, y - size * 0.17, x + size, y);
    ctx.quadraticCurveTo(x + size * 0.17, y + size * 0.16, x, y + size);
    ctx.quadraticCurveTo(x - size * 0.16, y + size * 0.17, x - size, y);
    ctx.quadraticCurveTo(x - size * 0.17, y - size * 0.16, x, y - size);
    ctx.closePath();
  });
}

function cloud(x, y, scale, alpha = 1, color = '#fffaf0') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= alpha;
  shape(color, null, 0, () => {
    ctx.moveTo(-76, 17);
    ctx.bezierCurveTo(-99, 16, -93, -11, -72, -13);
    ctx.bezierCurveTo(-61, -15, -60, -34, -38, -33);
    ctx.bezierCurveTo(-23, -32, -18, -27, -13, -21);
    ctx.bezierCurveTo(-1, -62, 45, -57, 53, -22);
    ctx.bezierCurveTo(72, -27, 85, -15, 86, -3);
    ctx.bezierCurveTo(112, -5, 111, 18, 86, 19);
    ctx.bezierCurveTo(43, 23, -48, 22, -76, 17);
    ctx.closePath();
  });
  ctx.restore();
}

function hillLayer(y, amplitude, length, offset, color, angular) {
  const start = -mod(offset, length);
  shape(color, null, 0, () => {
    ctx.moveTo(start - length, y);
    for (let x = start - length; x < W + length; x += length) {
      if (angular) {
        ctx.lineTo(x + length * .29, y - amplitude * .62);
        ctx.lineTo(x + length * .49, y - amplitude);
        ctx.lineTo(x + length * .72, y - amplitude * .36);
        ctx.lineTo(x + length, y);
      } else {
        ctx.bezierCurveTo(x + length * .24, y, x + length * .35, y - amplitude, x + length * .61, y - amplitude);
        ctx.bezierCurveTo(x + length * .79, y - amplitude, x + length * .84, y - amplitude * .18, x + length, y);
      }
    }
    ctx.lineTo(W + length * 2, H);
    ctx.lineTo(-length * 2, H);
    ctx.closePath();
  });
}

function tree(x, y, size, color, shade) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  shape(shade, null, 0, () => {
    ctx.moveTo(-5, 1); ctx.quadraticCurveTo(-3, -31, -5, -52);
    ctx.lineTo(6, -58); ctx.quadraticCurveTo(3, -37, 9, 1); ctx.closePath();
  });
  ellipse(-12, -40, 25, 29, color);
  ellipse(12, -50, 27, 36, color);
  ellipse(30, -33, 18, 23, color);
  ellipse(6, -67, 9, 12, '#ffffff15', null, 1, -.28);
  shape(null, shade, 2, () => {
    ctx.moveTo(3, -1); ctx.lineTo(1, -49); ctx.moveTo(2, -31); ctx.lineTo(15, -44);
    ctx.moveTo(2, -26); ctx.lineTo(-10, -37);
  });
  ctx.restore();
}

const flowers = ['#fff9e4', '#ffd966', '#ffcba4', '#f7aacd', '#c9b6e4', '#a8ddf0'];
function flower(x, y, scale, palette, time, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 1.7 + phase) * 0.14);
  ctx.scale(scale, scale);
  shape(null, '#418251', 2.6, () => {
    ctx.moveTo(0, 1); ctx.quadraticCurveTo(-3, -12, 1, -29);
  });
  ellipse(-5, -7, 7, 2.75, '#4f9857', null, 0, .55);
  ellipse(5, -13, 7, 2.7, '#76ad56', null, 0, -.5);
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5;
    ellipse(1 + 6 * Math.cos(a), -30 + 6 * Math.sin(a), 5.3, 4.5, palette, null, 0, a);
  }
  ellipse(1, -30, 3.5, 3.5, '#df9c36');
  ellipse(0, -31, 1.4, 1.4, '#fff0ab');
  ctx.restore();
}

function background(distance, time, zoneIndex, previous, blend, menu) {
  const zone = zones[zoneIndex];
  const old = zones[previous];
  const sky = zone.sky.map((color, i) => mix(old.sky[i], color, blend));
  const hills = zone.hills.map((color, i) => mix(old.hills[i], color, blend));
  const turf = zone.turf.map((color, i) => mix(old.turf[i], color, blend));
  const night = lerp(previous === 4 ? 1 : 0, zoneIndex === 4 ? 1 : 0, blend);
  const mountain = lerp(previous === 2 ? 1 : 0, zoneIndex === 2 ? 1 : 0, blend);
  ctx.fillStyle = gradient(0, 0, 0, H, [[0, sky[0]], [0.75, sky[1]]]);
  ctx.fillRect(0, 0, W, H);
  const sunX = W * .69;
  const sunY = menu && compactLayout.matches ? 294 : 158;
  const aura = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, 196);
  aura.addColorStop(0, '#fff1b5b0');
  aura.addColorStop(.45, '#fff4c64e');
  aura.addColorStop(1, '#fff8d100');
  ellipse(sunX, sunY, 196, 196, aura);
  ellipse(sunX, sunY, 56, 56, mix('#fff3be', '#f1e8ff', night));
  for (let i = 0; i < 29; i++) {
    const sx = mod(hash(i + 12) * (W + 100) - distance * .047, W + 100) - 30;
    const sy = 28 + hash(i + 31) * 310;
    const size = 1 + hash(i + 123) * (2 + night * 3);
    ctx.globalAlpha = (.25 + night * .55) * (.68 + .32 * Math.sin(time * 1.45 + i));
    spark(sx, sy, size, '#fff5d8');
  }
  ctx.globalAlpha = 1;
  const cloudWidth = Math.max(W + 285, 740);
  for (let i = 0; i < 8; i++) {
    const x = mod(i * cloudWidth / 8 - distance * (.059 + (i % 3) * .019) + 20, cloudWidth) - 112;
    cloud(x, 90 + hash(i + 31) * 234, .48 + hash(i + 16) * .86,
      .43 - night * .21 + (i % 2) * .2, mix('#fffdf4', '#d2c7ee', night));
  }
  hillLayer(443, 110, 545, distance * .14 + 54, hills[0], false);
  if (mountain > 0.001) {
    ctx.globalAlpha = mountain;
    hillLayer(460, 175, 465, distance * .17, mix(hills[0], '#dedcf3', .38), true);
    ctx.globalAlpha = 1;
  }
  hillLayer(481, 119, 430, distance * .235 + 230, hills[1], false);
  const forest = lerp(previous === 1 ? 1 : 0, zoneIndex === 1 ? 1 : 0, blend);
  const treeStride = 182 - forest * 65;
  const treeDistance = distance * .34;
  let treeIndex = Math.floor(treeDistance / treeStride);
  for (let x = -mod(treeDistance, treeStride) - treeStride; x < W + 100; x += treeStride) {
    const n = treeIndex++;
    const px = x + hash(n + 67) * 50;
    const py = 465 + hash(n + 73) * 57;
    const shade = mix(hills[2], '#305a50', .25);
    tree(px, py, .66 + hash(n - 4) * .83 + forest * .22, mix(hills[1], hills[2], .54), shade);
    if (n % 2 === 0) tree(px + 48, py + 22, .57, hills[2], shade);
  }
  const field = gradient(0, 435, 0, H, [[0, mix(hills[2], turf[0], .56)], [1, turf[1]]]);
  hillLayer(563, 77, 490, distance * .44 + 12, field, false);

  if (menu && !compactLayout.matches) {
    shape('#f5dd9d88', null, 0, () => {
      ctx.moveTo(W * .63, 461);
      ctx.bezierCurveTo(W * .76, 487, W * .69, 516, W * .89, 553);
      ctx.lineTo(W * .76, 553);
      ctx.bezierCurveTo(W * .61, 512, W * .74, 501, W * .63, 461);
      ctx.closePath();
    });
  }

  const flowerDistance = distance * .77;
  let flowerIndex = Math.floor(flowerDistance / 39);
  for (let x = -mod(flowerDistance, 39) - 39; x < W + 30; x += 39) {
    const n = flowerIndex++;
    const y = FLOOR - 3 - hash(n + 48) * 19;
    const fx = x + 20 * hash(n - 6);
    const size = .42 + hash(n + 28) * .69;
    flower(fx, y, size, mix(flowers[mod(n, flowers.length)], '#c9b6e4', night * .52), time, n);
    if (n % 2 === 0) ellipse(fx + 12, y - 2, 9, 2.5, '#edffad55', null, 0, -.18);
  }

  const front = gradient(0, FLOOR, 0, H, [[0, turf[0]], [.16, mix(turf[0], turf[1], .38)], [1, turf[1]]]);
  shape(front, null, 0, () => {
    ctx.moveTo(0, FLOOR + 3);
    for (let x = 0; x <= W + 36; x += 18) {
      ctx.lineTo(x, FLOOR + Math.sin((x + distance * .9) / 27) * 3);
    }
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  });
  let n = Math.floor(distance / 29);
  for (let x = -mod(distance, 29); x < W + 12; x += 29) {
    n++;
    const yy = FLOOR + 8 + hash(n + 11) * 33;
    const f = hash(n + 17);
    shape(null, f > .5 ? '#e1f3ab77' : '#3b74525e', 2.2, () => {
      ctx.moveTo(x, yy + 4);
      ctx.quadraticCurveTo(x - 5, yy - 5, x - 9, yy - 5);
      ctx.moveTo(x, yy + 4);
      ctx.quadraticCurveTo(x + 2, yy - 4, x + 5, yy - 6);
    });
    if (menu && n % 3 === 0) flower(x, yy + 10, .65 + f * .7, flowers[mod(n, 6)], time, n);
  }
}

function bird(context, x, y, scale, options = {}) {
  // The same sprite also paints the logo and skin previews.
  const c = context;
  const colors = skins[options.skin ?? 0].colors;
  const [light, base, dark, border] = colors;
  const time = options.time || 0;
  const wing = options.flap ? -.55 + Math.sin(time * 55) * .55 : Math.sin(time * 13) * .41;
  const oval = (px, py, rx, ry, fill, stroke, angle = 0, line = 1.3) => {
    c.beginPath(); c.ellipse(px, py, rx, ry, angle, 0, TAU);
    c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke(); }
  };
  const bezier = (fill, stroke, draw, line = 1.35) => {
    c.beginPath(); draw();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke(); }
  };
  c.save();
  c.translate(x, y);
  c.scale(options.facing ?? 1, 1);
  c.rotate(options.angle || 0);
  c.scale(scale, scale);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (options.aura) {
    c.save();
    c.shadowBlur = 15;
    c.shadowColor = options.aura;
    oval(0, 0, 27, 25, '#fff7cc44', options.aura, 0, 1.2);
    c.restore();
  }
  bezier(dark, border, () => {
    c.moveTo(-15, 3); c.quadraticCurveTo(-34, -14, -41, -8);
    c.quadraticCurveTo(-43, -1, -34, 4); c.quadraticCurveTo(-44, 3, -37, 11);
    c.quadraticCurveTo(-25, 16, -16, 12); c.closePath();
  });
  const body = c.createLinearGradient(-9, -25, 12, 19);
  body.addColorStop(0, light); body.addColorStop(.61, base); body.addColorStop(1, dark);
  oval(0, 1, 25, 22, body, border, -.2, 1.55);
  oval(6, 12, 16, 9.6, '#fff4b98e', null, -.16);
  oval(-12, -11, 10, 4, '#ffffff39', null, -.66);
  bezier(base, border, () => {
    c.moveTo(-6, -19); c.quadraticCurveTo(-18, -34, -10, -36);
    c.quadraticCurveTo(-2, -34, 0, -23);
    c.quadraticCurveTo(1, -36, 8, -34);
    c.quadraticCurveTo(14, -31, 6, -21);
  });
  if (options.skin === 3) {
    oval(2, -5, 11, 12, '#ffefd5');
    oval(15, -7, 9, 11, '#ffefd5');
  }
  if (options.skin === 4) {
    bezier('#ffe4a0', '#8d61a7', () => {
      c.moveTo(7, -20); c.lineTo(14, -39); c.quadraticCurveTo(17, -40, 17, -37); c.lineTo(17, -18); c.closePath();
    });
    bezier(null, '#d38fd7', () => { c.moveTo(10, -28); c.lineTo(17, -25); });
  }
  c.save();
  c.translate(-10, 4);
  c.rotate(wing);
  bezier(gradientForWing(), border, () => {
    c.moveTo(4, -6);
    c.bezierCurveTo(-8, -12, -25, -1, -28, 8);
    c.quadraticCurveTo(-23, 16, -15, 11);
    c.quadraticCurveTo(-14, 17, -6, 11);
    c.quadraticCurveTo(4, 7, 7, 1);
    c.quadraticCurveTo(8, -3, 4, -6);
    c.closePath();
  });
  c.restore();
  function gradientForWing() {
    const g = c.createLinearGradient(-6, -8, -11, 15);
    g.addColorStop(0, light); g.addColorStop(.72, dark); return g;
  }
  const blink = options.hit || (mod(time + 1.1, 4.9) < .085);
  for (const [ex, ey, s] of [[9, -5, 1], [20, -8, .65]]) {
    if (blink || options.joy) {
      bezier(null, '#513b38', () => {
        c.moveTo(ex - 3.6 * s, ey);
        c.quadraticCurveTo(ex, ey + (options.hit ? 4 : -5) * s, ex + 4.2 * s, ey);
      }, 1.6);
    } else {
      oval(ex, ey, 6.1 * s, 7.3 * s, '#fffdf3', '#704e36', -.1, .9);
      oval(ex + 1.6 * s, ey + .4 * s, 3.8 * s, 5.1 * s, '#283235');
      oval(ex + 2.4 * s, ey - 1.9 * s, 1.35 * s, 1.45 * s, '#fff');
    }
  }
  oval(11, 5.1, 5.2, 2.8, '#ef8e88', null, -.12);
  bezier(options.skin === 1 ? '#da7392' : '#ffab46', '#99552d', () => {
    c.moveTo(20, -1); c.quadraticCurveTo(27, -4, 34, 2);
    c.quadraticCurveTo(35, 5, 27, 7 + (options.eat ? 3 : 0));
    c.quadraticCurveTo(22, 8, 20, 5); c.closePath();
  }, 1);
  bezier(null, '#a65e36', () => {
    c.moveTo(23, 3); c.quadraticCurveTo(28, 5 + (options.eat ? 2 : 0), 33, 3);
  }, .9);
  if (options.skin === 5) {
    c.fillStyle = '#fff8b3'; c.font = 'bold 12px sans-serif'; c.fillText('✦', -7, 14);
  }
  c.restore();
}

function drawWorm(x, y, index, time, phase = 0, scale = 1) {
  const worm = worms[index];
  const radius = worm.radius;
  const rainbow = ['#ffd28d', '#f0a1d0', '#c5a3f3', '#85dbf2', '#9ae6a9'];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (worm.rare) {
    const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, radius * 3);
    aura.addColorStop(0, worm.color + 'bb');
    aura.addColorStop(1, worm.color + '00');
    ellipse(0, 0, radius * 3, radius * 3, aura);
    for (let i = 0; i < 3; i++) {
      const angle = time * 2.05 + i * TAU / 3 + phase;
      spark(Math.cos(angle) * (radius + 14), Math.sin(angle) * (radius + 9),
        2.2 + (1 + Math.sin(angle * 3)) * 1.3, '#fff2be');
    }
  }
  for (let i = 0; i < 4; i++) {
    const wave = Math.sin(time * 7 + phase - i * .92) * radius * .38;
    ellipse((i - 1.35) * radius * .77, wave + 2, radius * (.59 + i * .064), radius * (.55 + i * .07),
      index === 5 ? rainbow[i] : worm.color, worm.dark, 1.35, -.25);
  }
  const headX = radius * 1.35;
  ellipse(headX, -3, radius * .86, radius * .87, index === 5 ? rainbow[4] : worm.color, worm.dark, 1.4);
  ellipse(headX - 2, -5, radius * .255, radius * .31, '#fffaf0');
  ellipse(headX + radius * .43, -5.7, radius * .24, radius * .30, '#fffaf0');
  ellipse(headX - 1, -4.8, radius * .116, radius * .17, '#263939');
  ellipse(headX + radius * .48, -5.5, radius * .102, radius * .15, '#263939');
  shape(null, worm.dark, 1, () => {
    ctx.moveTo(headX + 1, 0); ctx.quadraticCurveTo(headX + 3.1, 3, headX + 5.1, -.5);
  });
  ctx.restore();
}

// Natural silhouettes are drawn in local coordinates around their collision shapes.
function drawPredator(hazard) {
  const phase = hazard.motion * 19 + hazard.phase;
  const pursuing = run.t < hazard.chasingUntil;
  const lunge = pursuing && Math.abs(hazard.x - run.distance) < 110 && Math.abs(hazard.y - run.y) < 64;
  const caught = run.caught?.hazard === hazard && run.t < run.caught.until;
  const ink = '#514050';
  ctx.save();
  ctx.scale(-hazard.facing, 1);
  ctx.rotate(Math.sin(hazard.motion * 1.65 + hazard.phase) * .085 +
    clamp(hazard.vy / 630, -.23, .23));
  shape('#8f5c54', ink, 2.7, () => {
    ctx.moveTo(17, -9); ctx.lineTo(56, -20);
    ctx.lineTo(68, -12); ctx.lineTo(54, 0);
    ctx.lineTo(67, 4); ctx.quadraticCurveTo(54, 14, 19, 13);
    ctx.closePath();
  });
  ellipse(8, 3, 35, 22, '#bd8462', ink, 2.7, .09);
  ellipse(-5, 14, 21, 9, '#e5b585', null, 0, .07);

  const wing = Math.sin(phase) * 34 - 21;
  shape('#945d55', ink, 2.7, () => {
    ctx.moveTo(-5, -2); ctx.bezierCurveTo(7, wing * .8, 33, wing - 22, 67, wing - 7);
    ctx.quadraticCurveTo(56, wing + 5, 48, wing + 7);
    ctx.quadraticCurveTo(48, wing + 16, 32, wing + 19);
    ctx.quadraticCurveTo(28, wing + 24, 20, wing + 24);
    ctx.quadraticCurveTo(11, 10, -5, -2); ctx.closePath();
  });
  shape(null, '#d19a79', 2, () => {
    ctx.moveTo(10, -2); ctx.quadraticCurveTo(34, wing + 6, 53, wing - 3);
  });
  ellipse(-25, -3, 23, 23, '#f4deb9', ink, 2.7, -.15);
  ellipse(-32, -7, 7, 7.6, '#fff9eb', ink, 1.2);
  ellipse(-34, -7, 3.5, 4.7, '#352d3f');
  ellipse(-35, -8.7, 1.35, 1.4, '#fff9eb');
  shape(null, '#785345', 2.4, () => {
    ctx.moveTo(-39, -14); ctx.quadraticCurveTo(-30, -21, -23, -14);
  });
  shape(lunge || caught ? '#915450' : '#e6a04f', ink, 2.4, () => {
    ctx.moveTo(-45, -2); ctx.quadraticCurveTo(-61, -4, -65, 8);
    ctx.quadraticCurveTo(-56, caught ? 16 : lunge ? 20 : 9, -45, 12);
    ctx.closePath();
  });
  shape('#f6bb65', ink, 2.4, () => {
    ctx.moveTo(-43, -6); ctx.quadraticCurveTo(-58, -8, -68, 1);
    ctx.quadraticCurveTo(-67, 11, -60, 9); ctx.lineTo(-56, 4);
    ctx.quadraticCurveTo(-45, 8, -42, 3); ctx.closePath();
  });
  ctx.restore();
}

function groundHazard(kind, height, ink, fill) {
  shape(fill, ink, 2.4, () => {
    ctx.moveTo(-83, height + 13);
    ctx.bezierCurveTo(-66, height - 22, -44, 55, -34, 44);
    ctx.quadraticCurveTo(-13, 13, 4, 45);
    ctx.bezierCurveTo(28, 56, 58, height - 35, 82, height + 13);
    ctx.closePath();
  });
  if (kind === 'flowers') {
    for (const [dx, dy, scale, color] of [[-48, 61, 1.01, '#ffc3db'], [-17, 51, 1.34, '#fff5a4'],
      [18, 56, 1.09, '#eac5f7'], [49, 73, .87, '#ffd0ad']]) {
      const top = dy - scale * 29;
      ellipse(dx, top, 16 * scale, 14 * scale, color, ink, 2);
      flower(dx, dy, scale, color, run.t, dx);
    }
  } else {
    for (const [x, y, size] of [[-38, 73, .76], [-11, 94, 1.14], [26, 91, .69], [49, 107, .65]]) {
      tree(x, y, size, '#7aa66d', '#4d6653');
    }
  }
}

function rockHazard(kind, height, ink, fill) {
  const crystals = kind === 'crystals';
  shape(fill, ink, 2.6, () => {
    ctx.moveTo(-93, height + 12); ctx.lineTo(-69, 87);
    ctx.lineTo(-45, 35); ctx.lineTo(-32, 47);
    ctx.lineTo(-12, 5); ctx.lineTo(12, 26);
    ctx.lineTo(31, 58); ctx.lineTo(50, 47);
    ctx.lineTo(80, 107); ctx.lineTo(96, height + 12); ctx.closePath();
  });
  shape(crystals ? '#dec7ff' : '#e4eff7', ink, 1.4, () => {
    ctx.moveTo(-12, 5); ctx.lineTo(12, 26); ctx.lineTo(31, 58);
    ctx.lineTo(8, 44); ctx.lineTo(-10, 48); ctx.lineTo(-17, 30);
    ctx.lineTo(-32, 47); ctx.closePath();
  });
  shape(null, ink + '86', 2, () => {
    ctx.moveTo(-46, 45); ctx.lineTo(-54, 84); ctx.lineTo(-25, height);
    ctx.moveTo(12, 48); ctx.lineTo(17, 103); ctx.lineTo(41, height);
  });
  if (crystals) {
    spark(-23, 62, 8, '#f5dcff');
    spark(47, 79, 6, '#f7efff');
  }
}

function drawHazard(hazard) {
  const y = hazardY(hazard);
  const height = FLOOR - y;
  ctx.save();
  ctx.translate(screenX(hazard.x), y);
  ctx.lineJoin = 'round';
  if (hazard.kind === 'predator') {
    drawPredator(hazard);
  } else if (hazard.kind === 'branch') {
    const ink = '#685145';
    shape('#9f7659', ink, 2.8, () => {
      ctx.moveTo(-73, -y - 12); ctx.lineTo(13, -y - 12);
      ctx.quadraticCurveTo(9, -74, 72, -65);
      ctx.quadraticCurveTo(83, -49, 57, -48);
      ctx.quadraticCurveTo(15, -44, 0, -9);
      ctx.quadraticCurveTo(-15, 8, -51, -26);
      ctx.quadraticCurveTo(-66, -40, -73, -y - 12); ctx.closePath();
    });
    for (const [x, dy, a] of [[-53, -43, -.6], [-17, -19, .6], [22, -35, -.6], [55, -57, .6]]) {
      ellipse(x, dy, 24, 14, '#8ac080', '#526e4e', 2, a);
      ellipse(x, dy - 1, 12, 3, '#b1d99a', null, 1, a);
    }
    shape(null, '#704e45', 2, () => {
      ctx.moveTo(-50, -y); ctx.quadraticCurveTo(-46, -57, -24, -35);
    });
  } else if (hazard.kind === 'flowers' || hazard.kind === 'grove') {
    groundHazard(hazard.kind, height, '#497759',
      gradient(0, 28, 0, height, [[0, '#a8d778'], [1, '#609368']]));
  } else if (hazard.kind === 'island') {
    const ink = '#746481';
    shape('#b2a1c2', ink, 2.6, () => {
      ctx.moveTo(-84, -6); ctx.quadraticCurveTo(-67, 30, -39, 30);
      ctx.lineTo(-18, 49); ctx.lineTo(10, 60); ctx.lineTo(35, 43);
      ctx.quadraticCurveTo(71, 26, 84, -6); ctx.closePath();
    });
    shape('#bddda8', '#62765e', 2.6, () => {
      ctx.moveTo(-87, -3); ctx.quadraticCurveTo(-75, -18, -50, -16);
      ctx.quadraticCurveTo(-6, -29, 27, -17);
      ctx.quadraticCurveTo(61, -21, 87, -7);
      ctx.quadraticCurveTo(78, 10, 48, 6);
      ctx.quadraticCurveTo(9, 19, -27, 9);
      ctx.quadraticCurveTo(-63, 14, -87, -3); ctx.closePath();
    });
    flower(-20, -15, .64, '#ffe39c', run.t, 1);
    flower(25, -12, .56, '#faabd2', run.t, 5);
  } else if (hazard.kind === 'cloud') {
    cloud(-2, 5, .91, 1, '#77769d');
    cloud(-3, 0, .86, 1, '#9d9bb9');
    cloud(-11, -10, .59, .82, '#c0c2d7');
    if (Math.sin(hazard.motion * 9 + hazard.phase) > .2) {
      shape('#ffeb97', '#72628b', 1.5, () => {
        ctx.moveTo(10, 18); ctx.lineTo(-5, 34); ctx.lineTo(4, 35);
        ctx.lineTo(-2, 47); ctx.lineTo(16, 31); ctx.lineTo(6, 30); ctx.closePath();
      });
    }
  } else {
    const crystals = hazard.kind === 'crystals';
    rockHazard(hazard.kind, height, crystals ? '#5f507b' : '#5a7190',
      gradient(-60, 24, 70, 120, [[0, crystals ? '#a68ee1' : '#9cb2ca'], [1, crystals ? '#7761ac' : '#637e9d']]));
  }
  ctx.restore();
}

function menuArt(time) {
  const compact = compactLayout.matches;
  const x = W * (compact ? .61 : .743);
  const y = (compact ? 438 : 305) + Math.sin(time * 2.35) * 11;
  const scale = compact ? clamp(W / 166, 1.45, 2.82) : clamp(W / 272, 2.65, 4.25);
  const radius = scale * 39;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, radius * 1.7);
  glow.addColorStop(0, '#fff6c483');
  glow.addColorStop(1, '#fff6c400');
  ellipse(x, y, radius * 1.7, radius * 1.7, glow);
  ctx.save();
  ctx.setLineDash([5, 10]);
  shape(null, '#fff9d9a8', 2.5, () => {
    ctx.moveTo(x - radius * 1.57, y + radius * .4);
    ctx.bezierCurveTo(x - radius * 1.27, y + radius * .16, x - radius * 1.47, y - radius * .52, x - radius * .83, y - radius * .44);
  });
  ctx.restore();
  bird(ctx, x, y, scale, { time, angle: -.15 + Math.sin(time * 2) * .07, skin: profile.skin });
  drawWorm(clamp(x + radius * .85, 40, W - 33), y + radius * .48, 0, time, .8, compact ? 1.22 : 1.65);
  drawWorm(x - radius * .88, y + radius * .68, 2, time, 1.3, compact ? 1 : 1.2);
  const stars = [[-.94, -.70, 10], [.76, -.7, 12], [1.05, -.4, 6], [-.47, .66, 8], [.59, .78, 7], [-1.17, .14, 5]];
  stars.forEach(([dx, dy, size], i) => spark(x + dx * radius, y + dy * radius,
    size * (.87 + .18 * Math.sin(time * 2.4 + i)), i % 2 ? '#fff2ae' : '#fffce8'));

  if (!compact) {
    [[.034, 589, 1.52, 3], [.07, 602, 1.3, 0], [.116, 582, .94, 1],
      [.89, 596, 1.07, 4], [.92, 580, 1.55, 3], [.965, 604, 2.01, 0], [.985, 572, 1.45, 1]]
      .forEach(([fx, fy, fs, fc], i) => flower(W * fx, fy, fs, flowers[fc], time, 2 + i));
  }
}

function render() {
  ctx.setTransform(drawScale, 0, 0, drawScale, 0, 0);
  if (mode === 'menu') {
    background(menuDistance, sceneTime, 0, 0, 1, true);
    menuArt(sceneTime);
    return;
  }
  const progress = run.zone === 0 ? 1 : clamp((run.t - run.transition) / 2.1, 0, 1);
  const eased = progress * progress * (3 - 2 * progress);
  background(run.distance + forwardAnchor() - birdX(), run.t, run.zone, run.lastZone, eased, false);
  for (const hazard of run.hazards) {
    const x = screenX(hazard.x);
    if (x >= -110 && x <= W + 110) drawHazard(hazard);
  }
  for (const item of run.pickups) {
    const x = screenX(item.x);
    if (item.gone || x < -55 || x > W + 55) continue;
    const y = item.y + Math.sin(run.t * 4 + item.phase) * 6;
    if (item.kind === 'worm') {
      drawWorm(x, y, item.type, run.t, item.phase);
      continue;
    }
    const danger = item.kind === 'penalty';
    const entry = (danger ? penalties : powers)[item.type];
    if (danger) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      box(-15, -15, 30, 30, 5, entry.color, '#a5556c', 2.5);
      ctx.restore();
      spark(x + 18, y - 16, 4, '#d7647f');
    } else {
      ellipse(x, y, 25, 25, entry.color + '78');
      ellipse(x, y, 19, 19, entry.color, '#5a5674', 2);
      spark(x + 16, y - 17, 6, '#fff4c6');
    }
    ctx.fillStyle = danger ? '#73374d' : '#393650';
    ctx.font = 'bold 21px system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(entry.icon, x, y + 1);
  }
  if (active('fog')) {
    const edge = run.facing === 1 ? W : 0;
    const start = birdX() + run.facing * 46;
    const mist = gradient(start, 0, edge, 0, [[0, '#efe1f200'], [.65, '#efe1f285'], [1, '#efe1f2c7']]);
    ctx.fillStyle = mist;
    ctx.fillRect(Math.min(start, edge), 0, Math.abs(edge - start), H);
  }
  for (const particle of run.particles) {
    ctx.globalAlpha = clamp(particle.life / particle.max, 0, 1);
    spark(particle.x, particle.y, particle.size, particle.color);
  }
  ctx.globalAlpha = active('invulnerable') && mod(run.t, .17) < .073 ? .5 : 1;
  const aura = active('feather') ? '#f4daff' : run.shield ? '#ffea92'
    : active('magnet') ? '#ffc1dc' : active('slow') ? '#c3edff'
    : active('rainbow') || active('double') ? '#fff095' : null;
  const caught = run.caught && run.t < run.caught.until;
  const swallowed = caught ? clamp((run.caught.until - run.t) / .37, 0, 1) : 1;
  if (caught) ctx.globalAlpha = swallowed;
  bird(ctx, caught ? lerp(screenX(run.caught.hazard.x) + run.caught.hazard.facing * 58, birdX(), swallowed) : birdX(),
    caught ? lerp(hazardY(run.caught.hazard) + 5, run.y, swallowed) : run.y,
    .9 * (caught ? Math.max(.05, swallowed) : 1), {
    time: run.t, facing: run.facing, angle: clamp(run.vy / 680, -.44, .52) + (active('hitUntil') ? Math.sin(run.t * 54) * .11 : 0),
    flap: active('flapUntil') || (steeringActive() && run.steering > 0), eat: active('eatUntil'), hit: active('hitUntil'), joy: active('joyUntil'), aura, skin: profile.skin
  });
  ctx.globalAlpha = 1;
  ctx.font = '900 24px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  for (const label of run.labels) {
    ctx.globalAlpha = Math.min(label.life * 3, 1);
    ctx.lineWidth = 4; ctx.strokeStyle = '#34544c'; ctx.fillStyle = label.color;
    ctx.strokeText(label.value, label.x, label.y - 14);
    ctx.fillText(label.value, label.x, label.y - 14);
  }
  ctx.globalAlpha = 1;
}

function updateHud() {
  const timers = Object.entries(powers).flatMap(([key, power]) => {
    if (key === 'shield') return run.shield ? [[power.icon, power.name, '1 удар']] : [];
    return active(key) ? [[power.icon, power.name, Math.ceil(run[key] - run.t) + ' с']] : [];
  });
  for (const [key, penalty] of Object.entries(penalties)) {
    if (active(key)) timers.push([penalty.icon, penalty.name, Math.ceil(run[key] - run.t) + ' с', true]);
  }
  if (active('double') || active('rainbow')) {
    timers.push(['✦', '×2 очки', Math.ceil(Math.max(run.double, run.rainbow) - run.t) + ' с']);
  }
  if (active('invulnerable') && !active('feather')) {
    timers.push(['◇', 'Неуязвимость', Math.ceil(run.invulnerable - run.t) + ' с']);
  }
  if (steeringActive()) {
    timers.push(['', run.steering < 0 ? 'Полёт назад' : 'Ускорение', '']);
  }
  const hudSignature = JSON.stringify([run.lives, run.score, profile.best, run.zone, run.combo, timers]);
  if (lastHud === hudSignature) return;
  lastHud = hudSignature;
  $('#lives').innerHTML = '♥'.repeat(run.lives) + '<span class="empty">' + '♡'.repeat(5 - run.lives) + '</span>';
  $('#lives').setAttribute('aria-label', run.lives + ' из 5 жизней');
  $('#score').textContent = format(run.score);
  $('#best').textContent = format(profile.best);
  $('#zone').textContent = zones[run.zone].icon + ' ' + zones[run.zone].name;
  $('#powers').innerHTML = '<span class="power-chip combo">Комбо ' + run.combo + '/5</span>' +
    timers.map(([icon, name, time, danger]) => '<span class="power-chip' + (danger ? ' penalty' : '') + '">' + icon + ' ' + name + (time ? ' · ' + time : '') + '</span>').join('');
}

function setMode(nextMode) {
  if (nextMode !== 'running') clearSteering();
  mode = nextMode;
  frame.dataset.mode = mode;
  $('#menu').hidden = mode !== 'menu';
  $('#hud').hidden = mode === 'menu';
  $('#powers').hidden = mode === 'menu';
  $('#notice').hidden = true;
  $('#menu-best').textContent = format(profile.best);
  syncAudio();
  resize();
}

function syncSoundButtons() {
  for (const button of document.querySelectorAll('[data-action="sound"]')) {
    button.setAttribute('aria-pressed', String(profile.sound));
    button.title = profile.sound ? 'Выключить звук' : 'Включить звук';
    if (button.classList.contains('secondary')) button.textContent = profile.sound ? 'Выключить звук' : 'Включить звук';
  }
}

function openPanel(name, html, canClose = true) {
  panel = name;
  dialogBody.innerHTML = html;
  $('#dialog-close').hidden = !canClose;
  if (!dialog.open) dialog.showModal();
  const target = dialogBody.querySelector('.primary, button:not([disabled])') || $('#dialog-close');
  if (!target.hidden) target.focus();
  syncSoundButtons();
}

function closePanel() {
  panel = '';
  if (dialog.open) dialog.close();
}

function actionButtons(buttons) {
  return '<div class="dialog-actions">' + buttons.map(([id, label, primary]) =>
    '<button type="button" data-action="' + id + '" class="' + (primary ? 'primary' : 'secondary') + '">' + label + '</button>').join('') + '</div>';
}

function startRun() {
  closePanel();
  run = newRun();
  lastHud = '';
  accumulator = 0;
  setMode('running');
  run.ahead.x = Math.max(353, W * .64 - birdX());
  updateCourse();
  updateHud();
  showNotice(matchMedia('(pointer: coarse)').matches ? 'Коснись поля на нужной высоте' : '↑ ↓ меняют высоту, ← назад, → ускорение', 3.3);
  wakeAudio();
  syncAudio();
  sound('start');
  stage.focus({ preventScroll: true });
}

function home() {
  closePanel();
  setMode('menu');
  run = undefined;
  $('[data-action="start"]').focus({ preventScroll: true });
}

function pause() {
  if (mode !== 'running') return;
  setMode('paused');
  pausePanel();
}

function pausePanel() {
  openPanel('pause', '<h2 id="dialog-title">Пауза</h2>' +
    actionButtons([['resume', 'Продолжить', true], ['start', 'Начать заново'], ['home', 'Главное меню'], ['sound', 'Звук']]));
}

function resume() {
  if (mode !== 'paused') return;
  closePanel();
  accumulator = 0;
  wakeAudio();
  setMode('running');
  if (active('noticeUntil')) $('#notice').hidden = false;
  stage.focus({ preventScroll: true });
}

function endRun() {
  setMode('over');
  updateHud();
  const record = run.score > run.bestAtStart;
  const summary = [
    ['Червячки', format(run.count)], ['Препятствия', format(run.passed)],
    ['Локация', zones[run.zone].name], ['Личный рекорд', format(profile.best)]
  ];
  const awards = run.awards.length
    ? run.awards.map((id) => achievements.find((item) => item.id === id).name).join(', ')
    : 'В этом полёте нет новых достижений.';
  openPanel('over', '<h2 id="dialog-title">Полёт окончен!</h2>' +
    (record ? '<div class="record-banner">✦ Новый личный рекорд!</div>' : '') +
    '<div class="result-score">' + format(run.score) + ' очков</div><dl class="stats">' +
    summary.map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>').join('') +
    '</dl><h3>Достижения за полёт</h3><p>' + awards + '</p>' +
    actionButtons([['start', 'Играть снова', true], ['home', 'Главное меню']]), false);
  if (record) {
    sound('record');
    for (let i = 0; i < 34; i++) {
      const piece = document.createElement('i');
      piece.className = 'confetti';
      piece.setAttribute('aria-hidden', 'true');
      piece.style.setProperty('--left', random(2, 96) + '%');
      piece.style.setProperty('--delay', random(0, .5) + 's');
      piece.style.setProperty('--drift', random(-65, 65) + 'px');
      piece.style.setProperty('--color', flowers[i % flowers.length]);
      dialogBody.append(piece);
    }
  }
}

function helpPanel() {
  openPanel('help', '<h2 id="dialog-title">Как играть</h2>' +
    '<p><strong>↑</strong> или <strong>Пробел</strong> поднимают птичку, <strong>↓</strong> опускает. Можно кликнуть или коснуться поля на нужной высоте. Птичка держит высоту до следующей команды. Удерживай <strong>→</strong> для ускорения или <strong>←</strong> для полёта назад. После отпускания птичка снова летит вперёд. <strong>Esc</strong> ставит игру на паузу.</p>' +
    '<p>Следуй за червячками и обходи заросли, скалы, грозовые облака и хищных птиц. Хищники поворачивают за птичкой и меняют высоту. Ускорься или смени направление, чтобы оторваться. Если хищник поймает птичку, она теряет одно сердечко. За каждое пройденное препятствие получишь 5 очков. После удара у тебя 2 секунды неуязвимости.</p>' +
    '<h3>Червячки</h3><ul class="detail-list">' + worms.map((worm, i) =>
      '<li><span class="worm-dot" style="background:' + (i === 5 ? 'linear-gradient(120deg,#ffa6c4,#ffe38e,#a8ddf0)' : worm.color) + '"></span><span>' +
      worm.name + ' · <strong>+' + worm.value + '</strong>' + (worm.extra ? ' · ' + worm.extra : '') + '</span></li>').join('') +
    '</ul><p>Собери 5 червячков подряд без столкновений, чтобы удвоить очки на 10 секунд. Максимальный множитель — ×2.</p>' +
    '<h3>Суперспособности</h3><ul class="detail-list">' + Object.values(powers).map((power) =>
      '<li><span aria-hidden="true">' + power.icon + '</span><span><strong>' + power.name + '</strong><small>' + power.detail + '</small></span></li>').join('') +
    '</ul><h3>Антибонусы</h3><ul class="detail-list">' + Object.values(penalties).map((penalty) =>
      '<li><span aria-hidden="true">' + penalty.icon + '</span><span><strong>' + penalty.name + '</strong><small>' + penalty.detail + '</small></span></li>').join('') +
    '</ul><h3>Исходный код</h3><div class="source-links"><a download href="index.html">index.html</a>' +
    '<a download href="style.css">style.css</a><a download href="game.js">game.js</a></div>');
}

function awardsPanel() {
  openPanel('awards', '<h2 id="dialog-title">Достижения</h2><ul class="detail-list">' +
    achievements.map((item) => {
      const earned = profile.awards.includes(item.id);
      return '<li class="' + (earned ? 'earned' : '') + '"><span aria-hidden="true">' +
        (earned ? '✓' : item.icon) + '</span><span><strong>' + item.name + '</strong><small>' +
        item.detail + ' · ' + (earned ? 'Получено' : 'Закрыто') + '</small></span></li>';
    }).join('') + '</ul>');
}

function skinsPanel() {
  openPanel('skins', '<h2 id="dialog-title">Образы птички</h2><div class="skins">' +
    skins.map((skin, i) => {
      const unlocked = skinAvailable(i, profile);
      const awardName = achievements.find((item) => item.id === skin.award)?.name || '';
      return '<button type="button" class="skin-card" data-action="skin-' + i + '" aria-pressed="' +
        (i === profile.skin) + '"' + (unlocked ? '' : ' disabled') + '><canvas width="122" height="112" aria-hidden="true"></canvas>' +
        '<span>' + skin.name + '</span><small>' + (unlocked ? (i === profile.skin ? 'Выбран' : 'Доступен') : '«' + awardName + '»') +
        '</small></button>';
    }).join('') + '</div>');
  dialogBody.querySelectorAll('canvas').forEach((preview, i) =>
    bird(preview.getContext('2d'), 62, 62, 1.42, { skin: i, angle: -.12, time: 0.8 }));
}

const actions = {
  start: startRun, home, pause, resume, help: helpPanel, awards: awardsPanel, skins: skinsPanel,
  higher: () => changeAltitude(-1), lower: () => changeAltitude(1),
  brand: () => { if (mode === 'running') pause(); else if (mode === 'menu') closePanel(); },
  close: () => {
    if (panel === 'pause') resume();
    else if (mode === 'paused') pausePanel();
    else if (panel !== 'over') closePanel();
  },
  sound: () => {
    profile.sound = !profile.sound;
    saveProfile();
    wakeAudio();
    syncAudio();
    syncSoundButtons();
  }
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action.startsWith('skin-')) {
    const skin = Number(action.slice(5));
    if (skinAvailable(skin, profile)) {
      profile.skin = skin;
      saveProfile();
      skinsPanel();
      dialogBody.querySelector('[data-action="' + action + '"]').focus();
    }
    return;
  }
  if (mode === 'running' && ['help', 'awards', 'skins'].includes(action)) setMode('paused');
  actions[action]?.();
});

dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  actions.close();
});
document.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && mode === 'running') {
    event.preventDefault();
    pause();
  }
  if (mode !== 'running' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
    event.preventDefault();
    if (!event.repeat) steer(event.code === 'ArrowLeft' ? -1 : 1, event.code, true);
    return;
  }
  const directions = { ArrowUp: -1, ArrowDown: 1, Space: -1 };
  const direction = directions[event.code];
  if (direction && !(event.code === 'Space' && event.target?.closest('button'))) {
    event.preventDefault();
    changeAltitude(direction);
  }
});
document.addEventListener('keyup', (event) => releaseSteering(event.code));
window.addEventListener('blur', clearSteering);
for (const button of document.querySelectorAll('[data-steer]')) {
  const direction = Number(button.dataset.steer);
  button.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    steer(direction, event.pointerId, true);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, (pointer) => releaseSteering(pointer.pointerId));
  }
  button.addEventListener('click', (event) => {
    if (event.detail === 0) steer(direction, button, false);
  });
}
stage.tabIndex = -1;
stage.addEventListener('pointerdown', (event) => {
  if (mode !== 'running' || event.button !== 0) return;
  event.preventDefault();
  wakeAudio();
  const { top, height } = stage.getBoundingClientRect();
  setAltitude((event.clientY - top) * H / height);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'running') pause();
  syncAudio();
  lastFrame = 0;
});

bird($('#logo').getContext('2d'), 45, 48, .94, { angle: -.17, time: .5 });
syncSoundButtons();
setMode('menu');

// Fixed 120 Hz collision steps stay stable even when rendering is slower.
const STEP = 1 / 120;
function animate(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .065) : 0;
  lastFrame = timestamp;
  if (mode === 'running') {
    accumulator += dt;
    while (accumulator >= STEP && mode === 'running') {
      step(STEP);
      accumulator -= STEP;
    }
    updateHud();
    music();
  } else if (mode === 'finishing') {
    run.t += dt;
    run.caught.hazard.x += run.caught.hazard.facing * zones[run.zone].speed * dt;
    if (run.t >= run.caught.until) endRun();
  } else if (mode === 'menu' && !dialog.open) {
    sceneTime += dt;
    menuDistance += 11 * dt;
  }
  render();
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
