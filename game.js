/**
 * Sugar Cube Stacker (각설탕 타워 챌린지) — v1.0 (MVP)
 * 순수 HTML5 Canvas 2D 기반 2.5D 아이소메트릭 타이밍 스태커
 */

// ─── DOM 요소 참조 ──────────────────────────────────────────────────────────
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const hudEl = document.getElementById("hud");
const stageBadgeEl = document.getElementById("stage-badge");
const floorValueEl = document.getElementById("floor-value");
const floorGoalEl = document.getElementById("floor-goal");
const scoreValueEl = document.getElementById("score-value");
const comboValueEl = document.getElementById("combo-value");
const hudBestEl = document.getElementById("hud-best");
const playHintEl = document.getElementById("play-hint");

const recordsBtnEl = document.getElementById("records-btn");
const recordsScreenEl = document.getElementById("records-screen");
const recordsListEl = document.getElementById("records-list");
const recordsEmptyEl = document.getElementById("records-empty");
const recordsCloseBtnEl = document.getElementById("records-close-btn");

const muteBtnEl = document.getElementById("mute-btn");
const iconSoundOnEl = document.getElementById("icon-sound-on");
const iconSoundOffEl = document.getElementById("icon-sound-off");

const startScreenEl = document.getElementById("start-screen");
const startStageInfoEl = document.getElementById("start-stage-info");
const startBestScoreEl = document.getElementById("start-best-score");
const startBtnEl = document.getElementById("start-btn");

const stageclearScreenEl = document.getElementById("stageclear-screen");
const stageclearTitleEl = document.getElementById("stageclear-title");
const clearRecordBadgeEl = document.getElementById("clear-record-badge");
const clearFloorEl = document.getElementById("clear-floor");
const clearGoalEl = document.getElementById("clear-goal");
const clearScoreEl = document.getElementById("clear-score");
const clearMaxComboEl = document.getElementById("clear-max-combo");
const nextSpeedHintEl = document.getElementById("next-speed-hint");
const nextStageBtnEl = document.getElementById("next-stage-btn");
const clearHomeBtnEl = document.getElementById("clear-home-btn");

const gameoverScreenEl = document.getElementById("gameover-screen");
const gameoverStageEl = document.getElementById("gameover-stage");
const gameoverRecordBadgeEl = document.getElementById("gameover-record-badge");
const finalFloorEl = document.getElementById("final-floor");
const finalGoalEl = document.getElementById("final-goal");
const finalScoreEl = document.getElementById("final-score");
const finalMaxComboEl = document.getElementById("final-max-combo");
const restartBtnEl = document.getElementById("restart-btn");

// ─── 게임 설정 상수 ─────────────────────────────────────────────────────────
const INITIAL_SIZE = 92;         // 0층 각설탕 가로·세로 초기 크기 (정육면체 1:1 비율)
const BLOCK_HEIGHT = 88;         // 각설탕 한 층의 높이 (가로와 거의 같은 정육면체)
const MOVE_LIMIT = 148;          // 각설탕이 왕복하는 최대 거리
const BASE_SPEED = 155;          // 기본 이동 속도 (끝에서 끝까지 약 1.9초)
const SPEED_VARIATION_STEP = 0.05; // 스테이지 클리어마다 넓어지는 속도 변동 폭 (±5%)
const MAX_SPEED_VARIATION = 0.45;  // 속도 변동 최대 한도 (±45%)
const MAX_STAGE_GOAL = 99;       // 스테이지 최대 목표 각설탕 개수
const PERFECT_TOLERANCE = 0.05;  // 퍼펙트 판정 허용 오차 (±5%)
const PERFECT_GUIDE_RANGE = 0.30; // 퍼펙트 타이밍 빛 효과가 켜지기 시작하는 거리 비율
const RECOVERY_COMBO_STEP = 5;   // 몇 연속 퍼펙트마다 폭을 회복할지
const RECOVERY_AMOUNT = 14;      // 폭 회복량
const GRAVITY = 1150;            // 잘린 조각의 중력 가속도

// 2.5D 아이소메트릭 투영 비율 (평면 위에 입체 상자처럼 그리는 각도)
const ISO_X = 0.86;
const ISO_Y = 0.48;

// 브라우저 localStorage 저장 키 (v2: 스테이지별 구 기록과 분리해 게임 사이클 총점만 저장)
const STORAGE_BEST_SCORE_KEY = "sugarCubeBestScore_v2";
const STORAGE_BEST_FLOOR_KEY = "sugarCubeBestFloor_v2";
const STORAGE_TOP_RECORDS_KEY = "sugarCubeTopRecords_v2";
const STORAGE_MUTE_KEY = "sugarCubeMuted";
const MAX_TOP_RECORDS = 10;

// 퍼펙트 콤보 음계 (C5 도 ~ C6 높은 도)
const PERFECT_SCALE_HZ = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];

// ─── 게임 상태 변수 ─────────────────────────────────────────────────────────
let gameState = "title";         // "title" | "playing" | "gameover" | "clear"
let currentStage = 1;            // 현재 스테이지 번호
let stageGoal = 3;               // 현재 스테이지 목표 개수 (스테이지 × 3, 최대 99)
let brownSugarQuota = 0;         // 이번 스테이지에 반드시 등장해야 하는 흑설탕 수
let brownSugarSpawned = 0;       // 이번 스테이지에서 지금까지 등장한 흑설탕 수
let stack = [];                  // 쌓인 각설탕 목록 (0번은 기준 각설탕)
let currentBlock = null;         // 현재 좌우/앞뒤로 움직이는 각설탕
let fallingPieces = [];          // 잘려서 떨어지는 조각들
let sugarParticles = [];         // 설탕 결정 부스러기 파티클
let floatingEffects = [];        // PERFECT 텍스트, 고리(halo), 반짝임 효과

let floor = 0;
let score = 0;
let combo = 0;
let maxCombo = 0;
let bestScore = 0;               // localStorage에 저장되는 최고 점수
let bestFloor = 0;               // localStorage에 저장되는 최고 층수
let topRecords = [];             // 전체 TOP 10 기록 목록 [{ score, maxCombo }]
let isRecordsOpen = false;       // 최고 기록 팝업이 열려 있는지 여부
let isMuted = false;             // 음소거 여부
let audioCtx = null;             // Web Audio API 컨텍스트 (첫 입력 시 생성)
let endScreenTime = 0;           // 게임오버/클리어 직후 실수 입력 방지용 시각
let elapsedTime = 0;             // 반짝임 맥동(펄스) 애니메이션용 시간

// 화면 & 카메라 상태
let viewWidth = window.innerWidth;
let viewHeight = window.innerHeight;
let dpr = 1;
let baseScale = 1;               // 화면 크기에 맞춘 기본 확대 비율
let cameraY = 0;                 // 현재 카메라 높이
let targetCameraY = 0;           // 카메라가 부드럽게 따라갈 목표 높이
let cameraZoom = 1;              // 게임오버 시 전체 타워를 보기 위한 줌
let targetCameraZoom = 1;

// 배경 은은한 빛방울 (고정 배치)
const ambientBokeh = [
  { rx: 0.16, ry: 0.56, r: 16, a: 0.28 },
  { rx: 0.82, ry: 0.24, r: 11, a: 0.34 },
  { rx: 0.80, ry: 0.68, r: 14, a: 0.24 },
  { rx: 0.25, ry: 0.30, r: 9, a: 0.25 },
  { rx: 0.72, ry: 0.42, r: 7, a: 0.32 }
];

// 스테이지별 배경 테마 (아침 → 오후 → 밤 → 아침 순환)
const STAGE_THEMES = [
  {
    key: "morning",
    label: "아침 카페",
    top: [249, 214, 179],
    mid: [251, 229, 204],
    bottom: [255, 247, 237],
    stars: 0,
    bokehScale: 1
  },
  {
    key: "sunset",
    label: "오후 노을",
    top: [240, 152, 128],
    mid: [249, 194, 152],
    bottom: [255, 232, 202],
    stars: 0,
    bokehScale: 0.9
  },
  {
    key: "night",
    label: "밤하늘",
    top: [19, 28, 56],
    mid: [36, 51, 88],
    bottom: [66, 78, 118],
    stars: 1,
    bokehScale: 0.35
  }
];

// 밤하늘 고정 별 위치 (깜빡이는 위상 포함)
const nightStars = Array.from({ length: 34 }, (_, i) => ({
  rx: seededRandom(i * 17 + 3),
  ry: seededRandom(i * 31 + 7) * 0.78,
  r: 1.0 + seededRandom(i * 43 + 11) * 1.9,
  phase: seededRandom(i * 59 + 13) * Math.PI * 2,
  speed: 1.4 + seededRandom(i * 71 + 17) * 2.2
}));

// 현재 화면에 부드럽게 보간되는 배경 색상
let currentBgTop = [...STAGE_THEMES[0].top];
let currentBgMid = [...STAGE_THEMES[0].mid];
let currentBgBottom = [...STAGE_THEMES[0].bottom];
let currentStarOpacity = 0;
let currentBokehScale = 1;

// ─── 유틸리티 함수 ──────────────────────────────────────────────────────────
/** 블록 번호(seed)마다 항상 같은 위치에 점이 찍히도록 만드는 간단한 난수 */
function seededRandom(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** 3D 월드 좌표(x, y, z)를 2D 캔버스 화면 좌표(sx, sy)로 변환 */
function project(x, y, z) {
  const scale = baseScale * cameraZoom;
  const originX = viewWidth * 0.5;
  // 타워가 화면 아래쪽 코스터에서 시작해 위쪽으로 쌓이도록 기준선 설정
  const originY = viewHeight * 0.72;
  const sx = originX + (x - z) * ISO_X * scale;
  const sy = originY + ((x + z) * ISO_Y - (y - cameraY)) * scale;
  return { x: sx, y: sy };
}

/** 스테이지 목표 개수 계산 (스테이지 번호 × 3, 최대 99개) */
function getStageGoal(stage) {
  return Math.min(MAX_STAGE_GOAL, stage * 3);
}

/** 스테이지별 속도 변동 비율 계산 (클리어마다 ±5%, 최대 ±45%) */
function getSpeedVariation(stage) {
  return Math.min(MAX_SPEED_VARIATION, Math.max(0, stage - 1) * SPEED_VARIATION_STEP);
}

/** 현재 스테이지 속도 범위 안에서 랜덤 이동 속도 생성 */
function getRandomStageSpeed(stage) {
  const v = getSpeedVariation(stage);
  if (v <= 0) return BASE_SPEED;
  const factor = 1 + (Math.random() * 2 - 1) * v;
  return BASE_SPEED * factor;
}

// ─── 저장소(localStorage) & 사운드(Web Audio API) ──────────────────────────
/** 브라우저 localStorage에서 최고 기록과 음소거 설정 불러오기 */
function loadSavedData() {
  try {
    // 이전 방식(스테이지별 저장)의 구 기록이 남아 있으면 깨끗하게 제거
    window.localStorage.removeItem("sugarCubeBestScore");
    window.localStorage.removeItem("sugarCubeBestFloor");
    window.localStorage.removeItem("sugarCubeTopRecords");

    const savedScore = Number(window.localStorage.getItem(STORAGE_BEST_SCORE_KEY) || "0");
    const savedFloor = Number(window.localStorage.getItem(STORAGE_BEST_FLOOR_KEY) || "0");
    bestScore = Number.isFinite(savedScore) && savedScore > 0 ? savedScore : 0;
    bestFloor = Number.isFinite(savedFloor) && savedFloor > 0 ? savedFloor : 0;
    isMuted = window.localStorage.getItem(STORAGE_MUTE_KEY) === "1";

    const rawRecords = window.localStorage.getItem(STORAGE_TOP_RECORDS_KEY);
    const parsed = rawRecords ? JSON.parse(rawRecords) : [];
    if (Array.isArray(parsed)) {
      topRecords = parsed
        .filter((r) => r && Number.isFinite(Number(r.score)) && Number(r.score) > 0)
        .map((r) => ({
          score: Math.round(Number(r.score)),
          maxCombo: Math.max(0, Math.round(Number(r.maxCombo) || 0))
        }))
        .sort((a, b) => b.score - a.score || b.maxCombo - a.maxCombo)
        .slice(0, MAX_TOP_RECORDS);
    } else {
      topRecords = [];
    }
  } catch {
    bestScore = 0;
    bestFloor = 0;
    topRecords = [];
    isMuted = false;
  }
  updateMuteButtonUI();
  renderRecordsList();
}

/** 최고 기록 TOP 10 목록을 팝업 UI에 그리기 (순위 · 점수 · 최대 콤보) */
function renderRecordsList() {
  recordsListEl.innerHTML = "";

  if (topRecords.length === 0) {
    recordsEmptyEl.classList.remove("hidden");
    return;
  }

  recordsEmptyEl.classList.add("hidden");
  topRecords.forEach((rec, index) => {
    const rank = index + 1;
    const li = document.createElement("li");
    li.className = rank <= 3 ? `record-row rank-${rank}` : "record-row";

    const rankEl = document.createElement("span");
    rankEl.className = "record-rank";
    rankEl.textContent = `${rank}위`;

    const scoreEl = document.createElement("span");
    scoreEl.textContent = `${rec.score}점`;

    const comboEl = document.createElement("span");
    comboEl.textContent = `${rec.maxCombo}콤보`;

    li.append(rankEl, scoreEl, comboEl);
    recordsListEl.appendChild(li);
  });
}

/** 최고 기록 팝업 열기 */
function openRecordsModal() {
  isRecordsOpen = true;
  renderRecordsList();
  recordsScreenEl.classList.remove("hidden");
}

/** 최고 기록 팝업 닫기 */
function closeRecordsModal() {
  isRecordsOpen = false;
  recordsScreenEl.classList.add("hidden");
}

/** 최고 기록을 확인하고 갱신 시 true 반환 */
function checkAndSaveBestRecord() {
  let isNewRecord = false;
  if (score > bestScore && score > 0) {
    bestScore = score;
    isNewRecord = true;
  }
  if (floor > bestFloor) {
    bestFloor = floor;
  }

  // 0점보다 큰 기록만 TOP 10 목록에 추가 후 점수 내림차순 정렬
  if (score > 0) {
    topRecords.push({ score, maxCombo });
    topRecords.sort((a, b) => b.score - a.score || b.maxCombo - a.maxCombo);
    topRecords = topRecords.slice(0, MAX_TOP_RECORDS);
  }

  try {
    window.localStorage.setItem(STORAGE_BEST_SCORE_KEY, String(bestScore));
    window.localStorage.setItem(STORAGE_BEST_FLOOR_KEY, String(bestFloor));
    window.localStorage.setItem(STORAGE_TOP_RECORDS_KEY, JSON.stringify(topRecords));
  } catch {
    // 일부 프라이빗 브라우징 환경에서는 저장이 제한될 수 있음
  }
  renderRecordsList();
  updateHUD();
  updateStartStageInfo();
  return isNewRecord;
}

/** 음소거 버튼 아이콘 및 접근성 상태 갱신 */
function updateMuteButtonUI() {
  muteBtnEl.classList.toggle("muted", isMuted);
  muteBtnEl.setAttribute("aria-pressed", String(isMuted));
  muteBtnEl.setAttribute("aria-label", isMuted ? "효과음 켜기" : "효과음 끄기");
  iconSoundOnEl.classList.toggle("hidden-icon", isMuted);
  iconSoundOffEl.classList.toggle("hidden-icon", !isMuted);
}

/** 음소거 토글 */
function toggleMute() {
  isMuted = !isMuted;
  try {
    window.localStorage.setItem(STORAGE_MUTE_KEY, isMuted ? "1" : "0");
  } catch {
    // 저장 불가 환경 무시
  }
  updateMuteButtonUI();
  if (!isMuted) {
    ensureAudioContext();
    playTone(659.25, 0.08, "triangle", 0.08, 0);
  }
}

/** 첫 사용자 입력 시 Web Audio API 컨텍스트 생성/재개 */
function ensureAudioContext() {
  if (isMuted) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** 지정한 음정과 길이로 짧은 신시사이저 음 재생 */
function playTone(freq, duration, type = "sine", volume = 0.12, delay = 0, slideTo = null) {
  const ac = ensureAudioContext();
  if (!ac) return;

  const now = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ac.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** 일반 착지음: 경쾌한 나무/설탕 '톡!' 소리 */
function playPlaceSound() {
  playTone(300, 0.085, "triangle", 0.16, 0, 145);
  playTone(920, 0.03, "sine", 0.04, 0, 420);
}

/** 퍼펙트 콤보음: 콤보가 올라갈수록 음정이 높아지는 도레미 음계 */
function playPerfectSound(currentCombo) {
  const idx = Math.min(PERFECT_SCALE_HZ.length - 1, Math.max(0, currentCombo - 1));
  const freq = PERFECT_SCALE_HZ[idx];
  playTone(freq, 0.24, "sine", 0.16, 0);
  playTone(freq * 1.5, 0.16, "triangle", 0.06, 0.015);
}

/** 5연속 퍼펙트 폭 회복 차임벨 */
function playRecoveryChime() {
  playTone(523.25, 0.26, "sine", 0.12, 0.02);
  playTone(659.25, 0.26, "sine", 0.11, 0.08);
  playTone(783.99, 0.30, "sine", 0.11, 0.14);
  playTone(1046.5, 0.42, "triangle", 0.12, 0.20);
}

/** 스테이지 클리어 팡파르 */
function playStageClearSound() {
  playTone(523.25, 0.18, "triangle", 0.12, 0);
  playTone(659.25, 0.18, "triangle", 0.12, 0.09);
  playTone(783.99, 0.22, "triangle", 0.12, 0.18);
  playTone(1046.5, 0.45, "sine", 0.15, 0.28);
}

/** 게임오버 부드러운 하강음 */
function playGameOverSound() {
  playTone(392.0, 0.22, "triangle", 0.12, 0, 329.63);
  playTone(329.63, 0.24, "triangle", 0.11, 0.14, 246.94);
  playTone(220.0, 0.40, "sine", 0.10, 0.28, 164.81);
}

// ─── 설탕 결정 부스러기 파티클 생성 ─────────────────────────────────────────
/** 잘린 단면 또는 퍼펙트 테두리에서 설탕 결정 입자를 터뜨림 */
function spawnSugarParticles(x, y, z, count, options = {}) {
  const spreadX = options.spreadX ?? 26;
  const spreadZ = options.spreadZ ?? 26;
  const pushX = options.pushX ?? 0;
  const pushZ = options.pushZ ?? 0;
  const isGold = options.gold ?? false;
  const isBrown = options.brown ?? false;

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const burst = 45 + Math.random() * 115;
    let color;
    if (isGold) {
      color = i % 2 === 0 ? "#ffe58a" : "#fff7d6";
    } else if (isBrown) {
      color = i % 3 === 0 ? "#e2b270" : i % 3 === 1 ? "#c68e47" : "#9c682b";
    } else {
      color = i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#f1f2f4" : "#dadde2";
    }

    sugarParticles.push({
      x: x + (Math.random() - 0.5) * spreadX,
      y: y + Math.random() * 34,
      z: z + (Math.random() - 0.5) * spreadZ,
      vx: pushX + Math.cos(angle) * burst,
      vz: pushZ + Math.sin(angle) * burst,
      vy: 90 + Math.random() * 185,
      size: 2.6 + Math.random() * 3.4,
      rot: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 9,
      life: 0.55 + Math.random() * 0.45,
      maxLife: 1.0,
      color
    });
  }
}

/** 스테이지별 흑설탕 등장 수량 (3스테이지부터 스테이지 번호 - 1개) */
function getBrownSugarQuota(stage) {
  if (stage < 3) return 0;
  return Math.min(stage - 1, Math.max(0, getStageGoal(stage) - 2));
}

/** 현재 스테이지에 해당하는 배경 테마 반환 (아침 → 오후 → 밤 무한 순환) */
function getStageTheme(stage) {
  const index = Math.max(0, stage - 1) % STAGE_THEMES.length;
  return STAGE_THEMES[index];
}

/** body의 data-theme 속성을 갱신해 글씨색·버튼색을 배경에 맞춤 */
function applyThemeUI(stage) {
  const theme = getStageTheme(stage);
  document.body.dataset.theme = theme.key;
}

/** RGB 배열을 목표 색상으로 부드럽게 이동 */
function lerpRgb(current, target, rate) {
  for (let i = 0; i < 3; i++) {
    current[i] += (target[i] - current[i]) * rate;
  }
}

/** 시작 화면 스테이지 안내 문구 갱신 */
function updateStartStageInfo() {
  const goal = getStageGoal(currentStage);
  const theme = getStageTheme(currentStage);
  const brownCount = getBrownSugarQuota(currentStage);
  const brownText = brownCount > 0 ? ` · 흑설탕 ${brownCount}개` : "";
  startStageInfoEl.textContent = `STAGE ${currentStage} · ${theme.label} · 목표 ${goal}개${brownText}`;
  startBestScoreEl.textContent = `최고 기록 ${bestScore}점`;
}

/** 이동 중인 각설탕이 퍼펙트 타이밍에 얼마나 가까운지 계산 */
function getPerfectTimingInfo(block) {
  if (!block || stack.length === 0) {
    return { inZone: false, proximity: 0 };
  }
  const prev = stack[stack.length - 1];
  const axis = block.axis;
  const sizeKey = axis === "x" ? "w" : "d";
  const prevSize = prev[sizeKey];
  const absDelta = Math.abs(block[axis] - prev[axis]);
  const perfectLimit = prevSize * PERFECT_TOLERANCE;
  const guideLimit = prevSize * PERFECT_GUIDE_RANGE;

  const inZone = absDelta <= perfectLimit;
  const raw = 1 - absDelta / guideLimit;
  const proximity = inZone ? 1 : Math.max(0, Math.min(0.82, raw));
  return { inZone, proximity };
}

/** HUD 숫자를 화면에 반영 */
function updateHUD() {
  stageBadgeEl.textContent = `STAGE ${currentStage}`;
  floorValueEl.textContent = String(floor);
  floorGoalEl.textContent = `/ ${stageGoal}`;
  scoreValueEl.textContent = `${score}점`;
  comboValueEl.textContent = `콤보 ${combo}`;
  hudBestEl.textContent = `BEST ${bestScore}점`;
}

/** 캔버스 크기를 현재 창 크기와 고해상도(Retina 등)에 맞춤 */
function resizeCanvas() {
  viewWidth = window.innerWidth;
  viewHeight = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(viewWidth * dpr);
  canvas.height = Math.round(viewHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 모바일 세로 화면과 데스크톱 모두 보기 좋은 기본 크기 계산
  const byWidth = viewWidth / 440;
  const byHeight = viewHeight / 780;
  baseScale = Math.max(0.68, Math.min(1.18, Math.min(byWidth, byHeight) * 1.05));
}

// ─── 게임 초기화 & 진행 ─────────────────────────────────────────────────────
/** 시작 화면 및 스테이지 전환용 탑 준비 (keepRunStats가 true면 총점·콤보 유지) */
function setupPreviewScene(keepRunStats = false) {
  stack = [
    {
      x: 0,
      z: 0,
      y: 0,
      w: INITIAL_SIZE,
      d: INITIAL_SIZE,
      h: BLOCK_HEIGHT,
      seed: 1,
      type: "white",
      goldGlow: 0
    }
  ];
  currentBlock = null;
  fallingPieces = [];
  sugarParticles = [];
  floatingEffects = [];
  floor = 0;
  if (!keepRunStats) {
    score = 0;
    combo = 0;
    maxCombo = 0;
  }
  stageGoal = getStageGoal(currentStage);
  brownSugarQuota = getBrownSugarQuota(currentStage);
  brownSugarSpawned = 0;
  cameraY = 0;
  targetCameraY = 0;
  cameraZoom = 1;
  targetCameraZoom = 1;
  applyThemeUI(currentStage);
  updateHUD();
  updateStartStageInfo();
}

/** 다음 층의 움직이는 각설탕을 생성 (홀수 층 X축, 짝수 층 Z축) */
function spawnNextBlock() {
  const prev = stack[stack.length - 1];
  const nextFloor = stack.length; // 1층부터 시작
  const axis = nextFloor % 2 === 1 ? "x" : "z";
  const speed = getRandomStageSpeed(currentStage);

  // 흑설탕 등장 판정: 3스테이지 이상, 3번째 각설탕부터 50% 확률 (지정 수량 필수 보장)
  let blockType = "white";
  const remainingBrown = brownSugarQuota - brownSugarSpawned;
  const remainingEligible = stageGoal - nextFloor + 1;
  if (nextFloor >= 3 && remainingBrown > 0) {
    if (remainingBrown >= remainingEligible || Math.random() < 0.5) {
      blockType = "brown";
      brownSugarSpawned += 1;
    }
  }

  // 시작 방향을 좌/우 번갈아 살짝 다채롭게 배치
  const startSign = -1;

  currentBlock = {
    x: axis === "x" ? startSign * MOVE_LIMIT : prev.x,
    z: axis === "z" ? startSign * MOVE_LIMIT : prev.z,
    y: prev.y + BLOCK_HEIGHT,
    w: prev.w,
    d: prev.d,
    h: BLOCK_HEIGHT,
    axis,
    dir: 1,
    speed,
    seed: nextFloor + 10,
    type: blockType,
    goldGlow: 0,
    trail: []
  };

  // 타워가 높아지면 카메라가 부드럽게 따라 올라감
  if (nextFloor >= 3) {
    targetCameraY = (nextFloor - 2.4) * BLOCK_HEIGHT;
  } else {
    targetCameraY = 0;
  }
}

/** 새 게임 사이클 시작 (STAGE 1, 총점 0점부터) */
function startGame() {
  currentStage = 1;
  setupPreviewScene(false);
  gameState = "playing";

  startScreenEl.classList.add("hidden");
  gameoverScreenEl.classList.add("hidden");
  stageclearScreenEl.classList.add("hidden");
  hudEl.classList.remove("hidden");
  playHintEl.classList.remove("hidden");

  spawnNextBlock();
}

/** 시작하기 버튼이 있는 메인 화면으로 복귀 (다음 플레이는 STAGE 1부터) */
function returnToTitle() {
  // 스테이지 클리어 화면에서 메인 화면으로 나가는 경우, 지금까지 쌓은 총점을 하나의 기록으로 저장
  if (gameState === "clear" && score > 0) {
    checkAndSaveBestRecord();
  }

  currentStage = 1;
  setupPreviewScene(false);
  gameState = "title";

  hudEl.classList.add("hidden");
  playHintEl.classList.add("hidden");
  gameoverScreenEl.classList.add("hidden");
  stageclearScreenEl.classList.add("hidden");
  startScreenEl.classList.remove("hidden");
}

/** 다음 스테이지로 이동 (총점·콤보·최대 콤보 유지) */
function startNextStage() {
  currentStage += 1;
  setupPreviewScene(true);
  gameState = "playing";

  startScreenEl.classList.add("hidden");
  gameoverScreenEl.classList.add("hidden");
  stageclearScreenEl.classList.add("hidden");
  hudEl.classList.remove("hidden");
  playHintEl.classList.remove("hidden");

  spawnNextBlock();
}

/** 타워 전체가 화면에 들어오도록 줌아웃 계산 */
function zoomOutToFullTower() {
  const towerHeight = Math.max(BLOCK_HEIGHT * 4, (stack.length + 1.5) * BLOCK_HEIGHT);
  const availablePx = viewHeight * 0.56;
  const neededScale = availablePx / (towerHeight * baseScale);
  targetCameraZoom = Math.max(0.32, Math.min(1, neededScale));
  targetCameraY = towerHeight * 0.36;
}

/** 스테이지 클리어 처리 (게임 사이클이 계속되므로 기록 저장은 종료 시점에 수행) */
function triggerStageClear() {
  gameState = "clear";
  endScreenTime = performance.now();
  currentBlock = null;
  playStageClearSound();

  playHintEl.classList.add("hidden");
  stageclearTitleEl.textContent = `STAGE ${currentStage} 클리어!`;
  clearRecordBadgeEl.classList.add("hidden");
  clearFloorEl.textContent = String(floor);
  clearGoalEl.textContent = `/ ${stageGoal}개`;
  clearScoreEl.textContent = `${score}점`;
  clearMaxComboEl.textContent = `${maxCombo}콤보`;

  const nextGoal = getStageGoal(currentStage + 1);
  const nextTheme = getStageTheme(currentStage + 1);
  const nextBrown = getBrownSugarQuota(currentStage + 1);
  const nextBrownText = nextBrown > 0 ? ` · 흑설탕 ${nextBrown}개` : "";
  nextSpeedHintEl.textContent = `다음: STAGE ${currentStage + 1} · ${nextTheme.label} (${nextGoal}개${nextBrownText})`;

  zoomOutToFullTower();

  window.setTimeout(() => {
    if (gameState === "clear") {
      stageclearScreenEl.classList.remove("hidden");
    }
  }, 420);
}

/** 게임오버 처리 및 타워 전체가 보이도록 줌아웃 */
function triggerGameOver() {
  gameState = "gameover";
  endScreenTime = performance.now();
  const isNewRecord = checkAndSaveBestRecord();
  playGameOverSound();

  playHintEl.classList.add("hidden");
  gameoverStageEl.textContent = `STAGE ${currentStage} · GAME OVER`;
  gameoverRecordBadgeEl.classList.toggle("hidden", !isNewRecord);
  finalFloorEl.textContent = String(floor);
  finalGoalEl.textContent = `/ ${stageGoal}개`;
  finalScoreEl.textContent = `${score}점`;
  finalMaxComboEl.textContent = `${maxCombo}콤보`;

  zoomOutToFullTower();

  // 떨어지는 모습을 잠깐 보여준 뒤 결과 카드 표시
  window.setTimeout(() => {
    if (gameState === "gameover") {
      gameoverScreenEl.classList.remove("hidden");
    }
  }, 420);
}

/** 현재 움직이는 각설탕을 멈추고 겹침·컷팅·퍼펙트 판정 */
function placeCurrentBlock() {
  if (gameState !== "playing" || !currentBlock) return;

  const prev = stack[stack.length - 1];
  const cur = currentBlock;
  const axis = cur.axis; // "x" or "z"
  const sizeKey = axis === "x" ? "w" : "d";

  const prevSize = prev[sizeKey];
  const delta = cur[axis] - prev[axis];
  const absDelta = Math.abs(delta);
  const overlap = prevSize - absDelta;

  // 1. 겹치는 영역이 전혀 없으면 게임오버
  if (overlap <= 0.5) {
    fallingPieces.push({
      x: cur.x,
      y: cur.y,
      z: cur.z,
      w: cur.w,
      d: cur.d,
      h: cur.h,
      vx: axis === "x" ? cur.dir * cur.speed * 0.25 : 0,
      vz: axis === "z" ? cur.dir * cur.speed * 0.25 : 0,
      vy: 40,
      rot: 0,
      rotSpeed: cur.dir * 2.1,
      seed: cur.seed,
      type: cur.type,
      life: 3.0
    });
    currentBlock = null;
    triggerGameOver();
    return;
  }

  // 2. 퍼펙트 판정 (중심 오차가 허용 범위 ±5% 이내)
  const isPerfect = absDelta <= prevSize * PERFECT_TOLERANCE;
  const isBrown = cur.type === "brown";
  let placedBlock;

  if (isPerfect) {
    floor += 1;
    combo += 1;
    if (combo > maxCombo) maxCombo = combo;

    // 기본 층 점수 + 퍼펙트 콤보 보너스 (흑설탕은 퍼펙트 시 2배!)
    const perfectScore = (10 + combo * 10) * (isBrown ? 2 : 1);
    score += perfectScore;

    placedBlock = {
      x: prev.x,
      z: prev.z,
      y: cur.y,
      w: cur.w,
      d: cur.d,
      h: cur.h,
      seed: cur.seed,
      type: cur.type,
      goldGlow: isBrown ? 1.15 : 0.75
    };

    let recovered = false;
    // 5연속 퍼펙트마다 현재 이동 축의 폭을 살짝 회복 (초기 최대 폭 상한)
    if (combo % RECOVERY_COMBO_STEP === 0 && placedBlock[sizeKey] < INITIAL_SIZE) {
      placedBlock[sizeKey] = Math.min(INITIAL_SIZE, placedBlock[sizeKey] + RECOVERY_AMOUNT);
      placedBlock.goldGlow = 1.4;
      recovered = true;
    }

    stack.push(placedBlock);

    // 사운드: 퍼펙트 도레미 음계 (+5연속 폭 회복 시 화음 차임벨)
    playPerfectSound(combo);
    if (recovered) {
      playRecoveryChime();
    }

    // 퍼펙트 금빛 설탕 반짝임 파티클
    spawnSugarParticles(placedBlock.x, placedBlock.y + placedBlock.h * 0.8, placedBlock.z, recovered || isBrown ? 22 : 12, {
      spreadX: placedBlock.w * 0.85,
      spreadZ: placedBlock.d * 0.85,
      gold: true
    });

    // 반짝임 · 고리 · PERFECT! xN 효과 추가
    floatingEffects.push({
      type: "perfect",
      x: placedBlock.x,
      y: placedBlock.y + placedBlock.h * 0.95,
      z: placedBlock.z,
      w: placedBlock.w,
      d: placedBlock.d,
      combo,
      recovered,
      doubleBonus: isBrown,
      age: 0,
      duration: 1.05
    });
  } else {
    // 3. 일반 착지 — 겹치는 영역만 남기고 삐져나온 조각을 잘라냄
    floor += 1;
    combo = 0;
    score += 10;
    playPlaceSound();

    const direction = delta >= 0 ? 1 : -1;
    const remainCenter = prev[axis] + delta * 0.5;
    const cutSize = absDelta;
    const cutCenter = remainCenter + direction * (overlap * 0.5 + cutSize * 0.5);

    placedBlock = {
      x: axis === "x" ? remainCenter : prev.x,
      z: axis === "z" ? remainCenter : prev.z,
      y: cur.y,
      w: axis === "x" ? overlap : cur.w,
      d: axis === "z" ? overlap : cur.d,
      h: cur.h,
      seed: cur.seed,
      type: cur.type,
      goldGlow: 0
    };
    stack.push(placedBlock);

    // 잘려나간 각설탕 조각 낙하 등록
    fallingPieces.push({
      x: axis === "x" ? cutCenter : prev.x,
      z: axis === "z" ? cutCenter : prev.z,
      y: cur.y,
      w: axis === "x" ? cutSize : cur.w,
      d: axis === "z" ? cutSize : cur.d,
      h: cur.h,
      vx: axis === "x" ? direction * 78 : 0,
      vz: axis === "z" ? direction * 78 : 0,
      vy: 60,
      rot: 0,
      rotSpeed: direction * 2.8,
      seed: cur.seed + 500,
      type: cur.type,
      life: 2.2
    });

    // 잘린 단면에서 흩날리는 설탕 결정 부스러기 파티클
    const seamPos = remainCenter + direction * (overlap * 0.5);
    spawnSugarParticles(
      axis === "x" ? seamPos : prev.x,
      cur.y + cur.h * 0.35,
      axis === "z" ? seamPos : prev.z,
      18,
      {
        spreadX: axis === "x" ? 10 : cur.w * 0.8,
        spreadZ: axis === "z" ? 10 : cur.d * 0.8,
        pushX: axis === "x" ? direction * 75 : 0,
        pushZ: axis === "z" ? direction * 75 : 0,
        brown: isBrown
      }
    );
  }

  updateHUD();

  // 스테이지 목표 개수를 채웠으면 클리어!
  if (floor >= stageGoal) {
    triggerStageClear();
    return;
  }

  spawnNextBlock();
}

// ─── 업데이트 루프 ──────────────────────────────────────────────────────────
function update(dt) {
  elapsedTime += dt;

  // 현재 스테이지 테마 색상으로 부드럽게 전환
  const theme = getStageTheme(currentStage);
  const bgRate = 1 - Math.exp(-3.2 * dt);
  lerpRgb(currentBgTop, theme.top, bgRate);
  lerpRgb(currentBgMid, theme.mid, bgRate);
  lerpRgb(currentBgBottom, theme.bottom, bgRate);
  currentStarOpacity += (theme.stars - currentStarOpacity) * bgRate;
  currentBokehScale += (theme.bokehScale - currentBokehScale) * bgRate;

  // 카메라 높이·줌 부드럽게 보간
  const followRate = 1 - Math.exp(-6.5 * dt);
  cameraY += (targetCameraY - cameraY) * followRate;
  cameraZoom += (targetCameraZoom - cameraZoom) * (1 - Math.exp(-4.5 * dt));

  // 쌓인 블록의 퍼펙트 골드 광택 서서히 감쇠
  for (let i = 0; i < stack.length; i++) {
    if (stack[i].goldGlow > 0) {
      stack[i].goldGlow = Math.max(0, stack[i].goldGlow - dt * 1.15);
    }
  }

  // 이동 중인 각설탕 왕복 처리 (기록 팝업이 열려 있으면 잠시 멈춤)
  if (gameState === "playing" && currentBlock && !isRecordsOpen) {
    const b = currentBlock;
    b[b.axis] += b.dir * b.speed * dt;

    if (b[b.axis] >= MOVE_LIMIT) {
      b[b.axis] = MOVE_LIMIT;
      b.dir = -1;
    } else if (b[b.axis] <= -MOVE_LIMIT) {
      b[b.axis] = -MOVE_LIMIT;
      b.dir = 1;
    }

    // 잔상(모션 트레일) 좌표 기록
    b.trail.push({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > 7) b.trail.shift();
  }

  // 잘려서 떨어지는 조각 물리 업데이트
  for (let i = fallingPieces.length - 1; i >= 0; i--) {
    const p = fallingPieces[i];
    p.vy -= GRAVITY * dt;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.y += p.vy * dt;
    p.rot += p.rotSpeed * dt;
    p.life -= dt;

    // 떨어지는 조각에서 간간이 설탕 부스러기 흘리기
    if (p.life > 0.6 && Math.random() < dt * 11) {
      spawnSugarParticles(p.x, p.y + p.h * 0.4, p.z, 1, {
        spreadX: p.w * 0.5,
        spreadZ: p.d * 0.5,
        pushX: p.vx * 0.2,
        pushZ: p.vz * 0.2,
        brown: p.type === "brown"
      });
    }

    if (p.life <= 0) {
      fallingPieces.splice(i, 1);
    }
  }

  // 설탕 결정 부스러기 파티클 업데이트
  for (let i = sugarParticles.length - 1; i >= 0; i--) {
    const sp = sugarParticles[i];
    sp.vy -= GRAVITY * 0.72 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.z += sp.vz * dt;
    sp.rot += sp.rotSpeed * dt;
    sp.life -= dt;
    if (sp.life <= 0) {
      sugarParticles.splice(i, 1);
    }
  }

  // 퍼펙트 효과 시간 경과
  for (let i = floatingEffects.length - 1; i >= 0; i--) {
    const fx = floatingEffects[i];
    fx.age += dt;
    if (fx.age >= fx.duration) {
      floatingEffects.splice(i, 1);
    }
  }
}

// ─── 그리기 함수 ────────────────────────────────────────────────────────────
/** 스테이지별 배경(아침 → 오후 → 밤 → 아침)과 별빛·빛방울 그리기 */
function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, viewHeight);
  grad.addColorStop(0, `rgb(${Math.round(currentBgTop[0])}, ${Math.round(currentBgTop[1])}, ${Math.round(currentBgTop[2])})`);
  grad.addColorStop(0.48, `rgb(${Math.round(currentBgMid[0])}, ${Math.round(currentBgMid[1])}, ${Math.round(currentBgMid[2])})`);
  grad.addColorStop(1, `rgb(${Math.round(currentBgBottom[0])}, ${Math.round(currentBgBottom[1])}, ${Math.round(currentBgBottom[2])})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // 밤하늘 별빛 반짝임
  if (currentStarOpacity > 0.02) {
    ctx.save();
    for (const s of nightStars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsedTime * s.speed + s.phase);
      const alpha = currentStarOpacity * twinkle * 0.88;
      ctx.fillStyle = `rgba(255, 248, 222, ${alpha})`;
      ctx.beginPath();
      ctx.arc(viewWidth * s.rx, viewHeight * s.ry, s.r * baseScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 은은한 보케(빛망울)
  for (const b of ambientBokeh) {
    ctx.beginPath();
    ctx.arc(viewWidth * b.rx, viewHeight * b.ry, b.r * baseScale, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 240, ${b.a * currentBokehScale})`;
    ctx.fill();
  }
}

/** 0층 아래 나무 코스터(받침대) 그리기 */
function drawWoodenCoaster() {
  const scale = baseScale * cameraZoom;
  const center = project(0, -10, 0);
  const rx = 148 * scale;
  const ry = 76 * scale;
  const thickness = 18 * scale;

  ctx.save();

  // 바닥 그림자
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + thickness + 10 * scale, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(116, 75, 42, 0.16)";
  ctx.fill();

  // 코스터 옆면 (두께감)
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + thickness, rx, ry, 0, 0, Math.PI);
  ctx.lineTo(center.x - rx, center.y);
  ctx.ellipse(center.x, center.y, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  const sideGrad = ctx.createLinearGradient(center.x - rx, center.y, center.x + rx, center.y);
  sideGrad.addColorStop(0, "#b67e4c");
  sideGrad.addColorStop(0.5, "#cf9660");
  sideGrad.addColorStop(1, "#9c6638");
  ctx.fillStyle = sideGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(1, 1.8 * scale);
  ctx.strokeStyle = "rgba(110, 68, 36, 0.55)";
  ctx.stroke();

  // 코스터 바깥쪽 테두리 윗면
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
  const rimGrad = ctx.createLinearGradient(center.x, center.y - ry, center.x, center.y + ry);
  rimGrad.addColorStop(0, "#e5b787");
  rimGrad.addColorStop(1, "#c88d57");
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.stroke();

  // 코스터 안쪽 오목한 원
  const innerRx = rx * 0.84;
  const innerRy = ry * 0.82;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 1.5 * scale, innerRx, innerRy, 0, 0, Math.PI * 2);
  const innerGrad = ctx.createLinearGradient(center.x - innerRx, center.y - innerRy, center.x + innerRx, center.y + innerRy);
  innerGrad.addColorStop(0, "#cf955f");
  innerGrad.addColorStop(0.5, "#dead7c");
  innerGrad.addColorStop(1, "#c48852");
  ctx.fillStyle = innerGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(1, 1.4 * scale);
  ctx.strokeStyle = "rgba(118, 72, 38, 0.42)";
  ctx.stroke();

  // 가벼운 나뭇결 선
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(130, 82, 42, 0.16)";
  ctx.lineWidth = Math.max(1, 1.3 * scale);
  for (let i = -3; i <= 3; i++) {
    const offset = i * 18 * scale;
    ctx.beginPath();
    ctx.moveTo(center.x - innerRx, center.y + offset + 12 * scale);
    ctx.quadraticCurveTo(
      center.x,
      center.y + offset - 6 * scale,
      center.x + innerRx,
      center.y + offset + 6 * scale
    );
    ctx.stroke();
  }
  ctx.restore();

  // 각설탕 바로 아래 부드러운 접촉 그림자
  const baseShadow = project(0, 0, 0);
  ctx.beginPath();
  ctx.ellipse(baseShadow.x, baseShadow.y + 4 * scale, 56 * scale, 30 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(92, 56, 28, 0.24)";
  ctx.fill();

  ctx.restore();
}

/** 다각형의 각 변을 잘게 나눠 살짝 울퉁불퉁한 각설탕 모서리 경로 생성 */
function traceRoughPolygon(points, seed, roughness) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const nx = len > 0.001 ? -dy / len : 0;
    const ny = len > 0.001 ? dx / len : 0;
    const steps = Math.max(2, Math.min(8, Math.round(len / 12)));

    if (i === 0) ctx.moveTo(a.x, a.y);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const jitter = (seededRandom(seed * 19.3 + i * 7.1 + s * 3.7) - 0.5) * 2 * roughness;
      ctx.lineTo(a.x + dx * t + nx * jitter, a.y + dy * t + ny * jitter);
    }
    ctx.lineTo(b.x, b.y);
  }
  ctx.closePath();
}

/** 면 하나에 촘촘한 설탕 결정 알갱이(반짝임 + 미세 음영) 질감 채우기 */
function drawCrystalFaceTexture(a, b, c, d, seed, palette, scale, density) {
  const count = Math.min(115, Math.max(24, Math.round(density)));
  const minSize = Math.max(1.0, 1.5 * scale);
  const maxVar = Math.max(1.4, 2.8 * scale);

  for (let i = 0; i < count; i++) {
    const u = seededRandom(seed * 13.7 + i * 2.91);
    const v = seededRandom(seed * 23.1 + i * 5.37);
    const cPick = seededRandom(seed * 31.7 + i * 7.13);
    const sPick = seededRandom(seed * 41.3 + i * 11.7);

    // 4개 꼭짓점(a, b, c, d) 내부로 쌍선형 보간
    const px = (1 - u) * (1 - v) * a.x + u * (1 - v) * b.x + u * v * c.x + (1 - u) * v * d.x;
    const py = (1 - u) * (1 - v) * a.y + u * (1 - v) * b.y + u * v * c.y + (1 - u) * v * d.y;
    const gs = minSize + sPick * maxVar;

    ctx.fillStyle = cPick > 0.62 ? palette[0] : cPick > 0.30 ? palette[1] : palette[2];
    ctx.fillRect(px - gs * 0.5, py - gs * 0.5, gs, gs * 0.9);
  }
}

/** 2.5D 아이소메트릭 각설탕 1개 그리기 (정육면체 비율 + 거친 결정질 질감 + 흑설탕 지원) */
function drawSugarCube(block, options = {}) {
  const { x, y, z, w, d, h, seed = 1, goldGlow = 0, type = "white" } = block;
  const isBrown = type === "brown";
  const alpha = options.alpha ?? 1;
  const perfectGlow = options.perfectGlow ?? 0;   // 0~1: 퍼펙트 타이밍 접근 빛
  const inPerfectZone = options.inPerfectZone ?? false;
  const isTargetGuide = options.isTargetGuide ?? false;
  const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 16);
  const scale = baseScale * cameraZoom;
  const hx = w * 0.5;
  const hz = d * 0.5;
  const rough = Math.max(0.6, 1.45 * scale);

  // 윗면 4개 꼭짓점과 아랫면 3개 보이는 꼭짓점 계산
  const topN = project(x - hx, y + h, z - hz); // 뒤쪽 꼭짓점
  const topE = project(x + hx, y + h, z - hz); // 오른쪽
  const topS = project(x + hx, y + h, z + hz); // 앞쪽 중앙
  const topW = project(x - hx, y + h, z + hz); // 왼쪽

  const botE = project(x + hx, y, z - hz);
  const botS = project(x + hx, y, z + hz);
  const botW = project(x - hx, y, z + hz);

  // 면별 결정 밀도 계산 (작아진 조각은 적당히 조절)
  const topDensity = (w * d) / 95;
  const leftDensity = (w * h) / 85;
  const rightDensity = (d * h) / 85;

  // 백설탕 / 흑설탕 색상 팔레트 (첨부 사진 기준)
  const topColors = isBrown ? ["#e0b477", "#cc9855"] : ["#ffffff", "#f1f2f5"];
  const leftColors = isBrown ? ["#c79250", "#ae7737"] : ["#eaecf0", "#dcdfe4"];
  const rightColors = isBrown ? ["#ad7738", "#8f5f28"] : ["#d7dadf", "#c5c9d0"];

  const topGrains = isBrown
    ? ["rgba(255, 232, 188, 0.58)", "rgba(214, 162, 92, 0.45)", "rgba(148, 96, 40, 0.34)"]
    : ["rgba(255, 255, 255, 0.9)", "rgba(232, 235, 240, 0.65)", "rgba(182, 188, 198, 0.42)"];
  const leftGrains = isBrown
    ? ["rgba(245, 206, 146, 0.5)", "rgba(176, 118, 52, 0.48)", "rgba(122, 74, 28, 0.42)"]
    : ["rgba(255, 255, 255, 0.72)", "rgba(216, 220, 228, 0.58)", "rgba(162, 168, 178, 0.42)"];
  const rightGrains = isBrown
    ? ["rgba(226, 178, 112, 0.44)", "rgba(148, 94, 38, 0.5)", "rgba(96, 56, 20, 0.45)"]
    : ["rgba(250, 252, 255, 0.55)", "rgba(198, 203, 212, 0.56)", "rgba(142, 148, 160, 0.44)"];

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1) 왼쪽 앞면
  traceRoughPolygon([topW, topS, botS, botW], seed + 1, rough);
  const leftGrad = ctx.createLinearGradient(topW.x, topW.y, botS.x, botS.y);
  leftGrad.addColorStop(0, leftColors[0]);
  leftGrad.addColorStop(1, leftColors[1]);
  ctx.fillStyle = leftGrad;
  ctx.fill();
  ctx.save();
  ctx.clip();
  drawCrystalFaceTexture(topW, topS, botS, botW, seed + 11, leftGrains, scale, leftDensity);
  ctx.restore();

  // 2) 오른쪽 앞면
  traceRoughPolygon([topS, topE, botE, botS], seed + 2, rough);
  const rightGrad = ctx.createLinearGradient(topS.x, topS.y, botE.x, botE.y);
  rightGrad.addColorStop(0, rightColors[0]);
  rightGrad.addColorStop(1, rightColors[1]);
  ctx.fillStyle = rightGrad;
  ctx.fill();
  ctx.save();
  ctx.clip();
  drawCrystalFaceTexture(topS, topE, botE, botS, seed + 22, rightGrains, scale, rightDensity);
  ctx.restore();

  // 3) 윗면 (가장 밝고 반짝이는 설탕 표면)
  traceRoughPolygon([topN, topE, topS, topW], seed + 3, rough);
  const topGrad = ctx.createLinearGradient(topN.x, topN.y, topS.x, topS.y);
  topGrad.addColorStop(0, topColors[0]);
  topGrad.addColorStop(1, topColors[1]);
  ctx.fillStyle = topGrad;
  ctx.fill();
  ctx.save();
  ctx.clip();
  drawCrystalFaceTexture(topN, topE, topS, topW, seed + 33, topGrains, scale, topDensity);
  ctx.restore();

  // 퍼펙트 / 5연속 회복 시 골드·카라멜 광택
  if (goldGlow > 0) {
    const glowAlpha = Math.min(0.65, goldGlow * 0.48);
    ctx.fillStyle = `rgba(255, 214, 112, ${glowAlpha})`;
    ctx.fill();
  }

  // 퍼펙트 타이밍 진입/접근 시 윗면 실시간 골드 하이라이트
  if (perfectGlow > 0.08) {
    const tintAlpha = inPerfectZone
      ? 0.34 + pulse * 0.16
      : perfectGlow * (isTargetGuide ? 0.24 : 0.2);
    ctx.fillStyle = `rgba(255, 224, 118, ${tintAlpha})`;
    ctx.fill();
  }

  // 외곽선 (살짝 거친 각설탕 실루엣 + 퍼펙트 골드 강조)
  const isBrightGold = inPerfectZone || goldGlow > 0.15;
  ctx.lineWidth = Math.max(1, (inPerfectZone ? 2.8 + pulse * 0.8 : 1.35) * scale);
  ctx.strokeStyle = isBrightGold
    ? `rgba(235, 162, 32, ${inPerfectZone ? 0.96 : Math.min(0.95, 0.45 + goldGlow * 0.4)})`
    : perfectGlow > 0.2
      ? `rgba(218, 152, 42, ${0.42 + perfectGlow * 0.45})`
      : isBrown
        ? "rgba(116, 72, 28, 0.56)"
        : "rgba(154, 160, 172, 0.48)";

  traceRoughPolygon([topN, topE, botE, botS, botW, topW], seed + 4, rough);
  ctx.stroke();

  // 퍼펙트 타이밍 구간에 들어왔을 때 윗면 테두리 + 꼭짓점 반짝임 표시
  if (inPerfectZone) {
    traceRoughPolygon([topN, topE, topS, topW], seed + 3, rough * 0.7);
    ctx.strokeStyle = `rgba(255, 236, 150, ${0.8 + pulse * 0.2})`;
    ctx.lineWidth = Math.max(1.5, 2.4 * scale);
    ctx.stroke();

    const corners = [topN, topE, topS, topW];
    const starSize = (5.2 + pulse * 2.2) * scale;
    ctx.fillStyle = "rgba(255, 250, 210, 0.95)";
    for (const c of corners) {
      drawSparkleStar(c.x, c.y, starSize);
    }
  } else if (isTargetGuide && perfectGlow > 0.18) {
    traceRoughPolygon([topN, topE, topS, topW], seed + 3, rough * 0.7);
    ctx.strokeStyle = `rgba(255, 216, 98, ${perfectGlow * 0.85})`;
    ctx.lineWidth = Math.max(1.2, 2.2 * scale);
    ctx.stroke();
  }

  // 안쪽 결정 모서리 하이라이트
  ctx.beginPath();
  ctx.moveTo(topW.x, topW.y);
  ctx.lineTo(topS.x, topS.y);
  ctx.lineTo(topE.x, topE.y);
  ctx.moveTo(topS.x, topS.y);
  ctx.lineTo(botS.x, botS.y);
  ctx.strokeStyle = isBrown ? "rgba(255, 224, 174, 0.42)" : "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = Math.max(0.8, 1.15 * scale);
  ctx.stroke();

  ctx.restore();
}

/** 작은 4각 별 반짝임 그리기 (퍼펙트 타이밍 강조용) */
function drawSparkleStar(cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.2, cy - r * 0.2, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.2, cy + r * 0.2, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.2, cy + r * 0.2, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.2, cy - r * 0.2, cx, cy - r);
  ctx.closePath();
  ctx.fill();
}

/** 잘려나간 조각을 회전시키면서 그리기 */
function drawFallingPiece(piece) {
  const center = project(piece.x, piece.y + piece.h * 0.5, piece.z);
  const alpha = Math.max(0, Math.min(1, piece.life));

  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(piece.rot);
  ctx.translate(-center.x, -center.y);
  drawSugarCube(piece, { alpha });
  ctx.restore();
}

/** 흩날리는 설탕 결정 부스러기 파티클 그리기 */
function drawSugarParticles() {
  const scale = baseScale * cameraZoom;
  for (let i = 0; i < sugarParticles.length; i++) {
    const sp = sugarParticles[i];
    const p = project(sp.x, sp.y, sp.z);
    const s = sp.size * scale;
    const alpha = Math.max(0, Math.min(1, sp.life * 1.35));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(sp.rot);
    ctx.fillStyle = sp.color;
    ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
    ctx.strokeStyle = "rgba(155, 118, 84, 0.25)";
    ctx.lineWidth = Math.max(0.5, 0.7 * scale);
    ctx.strokeRect(-s * 0.5, -s * 0.5, s, s);
    ctx.restore();
  }
}

/** 이동 중인 각설탕의 부드러운 잔상 그리기 */
function drawMovingTrail(block) {
  if (!block || block.trail.length < 2) return;
  const oldest = block.trail[0];
  const pOld = project(oldest.x, oldest.y + block.h * 0.5, oldest.z);
  const pNow = project(block.x, block.y + block.h * 0.5, block.z);
  const scale = baseScale * cameraZoom;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pOld.x, pOld.y);
  ctx.lineTo(pNow.x, pNow.y);
  const grad = ctx.createLinearGradient(pOld.x, pOld.y, pNow.x, pNow.y);
  grad.addColorStop(0, "rgba(255, 250, 240, 0)");
  grad.addColorStop(1, "rgba(255, 250, 240, 0.52)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = Math.max(12, Math.min(block.w, block.d) * 0.62 * scale);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
}

/** 퍼펙트 판정 시 반짝임 · 고리(halo) · PERFECT! xN 텍스트 그리기 */
function drawFloatingEffects() {
  const scale = baseScale * cameraZoom;

  for (const fx of floatingEffects) {
    const t = fx.age / fx.duration; // 0 -> 1
    const fade = 1 - Math.pow(t, 1.8);
    const pos = project(fx.x, fx.y, fx.z);

    // 1) 퍼지는 골드 고리(Halo)
    ctx.save();
    ctx.beginPath();
    const ringScale = 0.65 + t * 0.72;
    ctx.ellipse(
      pos.x,
      pos.y + 8 * scale,
      fx.w * 0.72 * ringScale * scale,
      fx.d * 0.38 * ringScale * scale,
      0,
      0,
      Math.PI * 2
    );
    ctx.strokeStyle = `rgba(255, 212, 92, ${fade * 0.9})`;
    ctx.lineWidth = Math.max(2, (6 - t * 3) * scale);
    ctx.stroke();

    // 2) 주변 별빛 반짝임 4개
    const sparkleAngles = [-2.4, -0.7, 0.5, 2.7];
    for (let i = 0; i < sparkleAngles.length; i++) {
      const ang = sparkleAngles[i];
      const dist = (34 + t * 48 + (i % 2) * 14) * scale;
      const sx = pos.x + Math.cos(ang) * dist;
      const sy = pos.y - 26 * scale + Math.sin(ang) * dist * 0.55 - t * 18 * scale;
      const sr = (4.5 - t * 2) * scale;
      if (sr > 0.5) {
        ctx.fillStyle = `rgba(255, 244, 194, ${fade})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3) PERFECT! xN 텍스트
    const floatY = pos.y - (34 + t * 44) * scale;
    const pop = t < 0.14 ? 0.8 + (t / 0.14) * 0.32 : 1.02;
    ctx.translate(pos.x, floatY);
    ctx.scale(pop, pop);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = fade;

    ctx.font = `900 ${Math.round(28 * baseScale)}px "Pretendard", "Noto Sans KR", sans-serif`;
    ctx.lineWidth = Math.max(3, 6 * baseScale);
    ctx.strokeStyle = "#8a4f10";
    ctx.strokeText("PERFECT!", 0, 0);
    ctx.fillStyle = "#ffe17d";
    ctx.fillText("PERFECT!", 0, 0);

    ctx.font = `900 ${Math.round(24 * baseScale)}px "Pretendard", "Noto Sans KR", sans-serif`;
    let subText = `x${fx.combo}`;
    if (fx.doubleBonus && fx.recovered) {
      subText = `x${fx.combo} · 흑설탕 2배 + 회복!`;
    } else if (fx.doubleBonus) {
      subText = `x${fx.combo} · 흑설탕 2배!`;
    } else if (fx.recovered) {
      subText = `x${fx.combo} · 크기 회복!`;
    }
    ctx.lineWidth = Math.max(3, 5 * baseScale);
    ctx.strokeText(subText, 0, 27 * baseScale);
    ctx.fillStyle = fx.doubleBonus ? "#ffd773" : "#fff4bd";
    ctx.fillText(subText, 0, 27 * baseScale);

    ctx.restore();
  }
}

/** 전체 프레임 렌더링 */
function render() {
  drawBackground();
  drawWoodenCoaster();

  const timing = gameState === "playing" && currentBlock
    ? getPerfectTimingInfo(currentBlock)
    : { inZone: false, proximity: 0 };

  // 아래층부터 위로 순서대로 각설탕 그리기 (맨 위 블록은 퍼펙트 가이드 표시)
  for (let i = 0; i < stack.length; i++) {
    const isTop = i === stack.length - 1;
    drawSugarCube(stack[i], isTop && gameState === "playing"
      ? {
          perfectGlow: timing.proximity,
          inPerfectZone: timing.inZone,
          isTargetGuide: true
        }
      : {});
  }

  // 이동 중인 각설탕 + 모션 잔상 (퍼펙트 타이밍 진입 시 골드빛 강조)
  if (currentBlock) {
    drawMovingTrail(currentBlock);
    drawSugarCube(currentBlock, {
      perfectGlow: timing.proximity,
      inPerfectZone: timing.inZone
    });
  }

  // 잘려서 떨어지는 조각
  for (let i = 0; i < fallingPieces.length; i++) {
    drawFallingPiece(fallingPieces[i]);
  }

  // 설탕 결정 부스러기 파티클
  drawSugarParticles();

  // 퍼펙트 반짝임 & 텍스트
  drawFloatingEffects();
}

// ─── 메인 애니메이션 루프 ───────────────────────────────────────────────────
let lastTime = performance.now();

function gameLoop(now) {
  // 탭 전환 등으로 프레임 간격이 커져도 0.05초로 제한해 순간이동 방지
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);
  render();

  window.requestAnimationFrame(gameLoop);
}

// ─── 입력 이벤트 연결 ───────────────────────────────────────────────────────
recordsBtnEl.addEventListener("click", (e) => {
  e.stopPropagation();
  if (isRecordsOpen) {
    closeRecordsModal();
  } else {
    openRecordsModal();
  }
});
recordsCloseBtnEl.addEventListener("click", closeRecordsModal);
recordsScreenEl.addEventListener("click", (e) => {
  if (e.target === recordsScreenEl) {
    closeRecordsModal();
  }
});

muteBtnEl.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleMute();
});

startBtnEl.addEventListener("click", () => {
  ensureAudioContext();
  startGame();
});
restartBtnEl.addEventListener("click", returnToTitle);
nextStageBtnEl.addEventListener("click", () => {
  ensureAudioContext();
  startNextStage();
});
clearHomeBtnEl.addEventListener("click", returnToTitle);

// 마우스 클릭 & 모바일 터치 통합 처리 (pointerdown)
canvas.addEventListener("pointerdown", (e) => {
  if (gameState !== "playing" || isRecordsOpen) return;
  e.preventDefault();
  ensureAudioContext();
  placeCurrentBlock();
});

// 모바일 길게 누르기 메뉴 방지
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// 키보드 Space 키 (페이지 스크롤 기본 동작 차단)
window.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && isRecordsOpen) {
    closeRecordsModal();
    return;
  }
  if (e.code !== "Space") return;
  e.preventDefault();

  if (e.repeat || isRecordsOpen) return; // 길게 누르기 및 기록 팝업 열림 시 무시

  if (gameState === "playing") {
    ensureAudioContext();
    placeCurrentBlock();
  } else if (gameState === "title") {
    ensureAudioContext();
    startGame();
  } else if (gameState === "gameover" && performance.now() - endScreenTime > 500) {
    returnToTitle();
  } else if (gameState === "clear" && performance.now() - endScreenTime > 500) {
    ensureAudioContext();
    startNextStage();
  }
});

window.addEventListener("resize", resizeCanvas);

// ─── 실행 시작 ──────────────────────────────────────────────────────────────
loadSavedData();
resizeCanvas();
setupPreviewScene();
window.requestAnimationFrame(gameLoop);
