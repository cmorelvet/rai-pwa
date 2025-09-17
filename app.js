/* App lógica */
const $$ = (sel) => document.querySelector(sel);
const viewStart = $$("#view-start");
const viewQuiz = $$("#view-quiz");
const viewResults = $$("#view-results");

const chkSuma = $$("#chkSuma");
const chkResta = $$("#chkResta");
const numItems = $$("#numItems");
const noNegativos = $$("#noNegativos");

const startBtn = $$("#startBtn");
const homeBtn = $$("#homeBtn");
const homeBtn2 = $$("#homeBtn2");
const retryBtn = $$("#retryBtn");

const opA = $$("#opA");
const opB = $$("#opB");
const opSymbol = $$("#opSymbol");
const answer = $$("#answer");
const checkBtn = $$("#checkBtn");
const skipBtn = $$("#skipBtn");
const progressText = $$("#progressText");
const feedback = $$("#feedback");
const timerEl = $$("#timer");
const bestScoreEl = $$("#bestScore");
const lastSummaryEl = $$("#lastSummary");

let state = {
  items: [],
  idx: 0,
  correct: 0,
  total: 10,
  allowNegatives: false,
  attempt: 1,
  startTime: 0,
  timerId: null
};

function showView(v) {
  [viewStart, viewQuiz, viewResults].forEach(e => e.classList.remove("active"));
  v.classList.add("active");
}

function twoDigits(n) { return String(n).padStart(2, "0"); }

function startTimer() {
  state.startTime = Date.now();
  stopTimer();
  state.timerId = setInterval(() => {
    const ms = Date.now() - state.startTime;
    const totalSec = Math.floor(ms / 1000);
    const mm = Math.floor(totalSec / 60);
    const ss = totalSec % 60;
    timerEl.textContent = twoDigits(mm) + ":" + twoDigits(ss);
  }, 250);
}
function stopTimer() {
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = null;
}

function randInt(min, max) { // inclusive
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function genItemSum() {
  const a = randInt(1000, 9999);
  const b = randInt(1000, 9999);
  return { a, b, op: "+", ans: a + b };
}

function genItemResta(avoidNegative) {
  let a = randInt(1000, 9999);
  let b = randInt(1000, 9999);
  if (avoidNegative && b > a) [a, b] = [b, a];
  return { a, b, op: "−", ans: a - b };
}

function buildSet(total, allowSum, allowSub, avoidNegative=true) {
  const items = [];
  for (let i = 0; i < total; i++) {
    if (allowSum && allowSub) {
      if (Math.random() < 0.5) items.push(genItemSum());
      else items.push(genItemResta(avoidNegative));
    } else if (allowSum) {
      items.push(genItemSum());
    } else if (allowSub) {
      items.push(genItemResta(avoidNegative));
    }
  }
  // mild shuffle
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function updateProgress() {
  progressText.textContent = (state.idx + 1) + "/" + state.total;
}

function renderItem() {
  const it = state.items[state.idx];
  opA.textContent = it.a.toString().padStart(4, " ");
  opB.textContent = it.b.toString().padStart(4, " ");
  opSymbol.textContent = it.op;
  feedback.textContent = "";
  answer.value = "";
  answer.focus();
  state.attempt = 1;
  updateProgress();
}

function normalizeAnswer(txt) {
  return parseInt(String(txt).replace(/\D+/g, ""), 10);
}

function checkCurrent() {
  const it = state.items[state.idx];
  const userVal = normalizeAnswer(answer.value);
  if (Number.isNaN(userVal)) {
    feedback.textContent = "Ingresa un número.";
    return;
  }
  if (userVal === it.ans) {
    feedback.textContent = "Correcto.";
    state.correct++;
    nextItem();
  } else {
    if (state.attempt === 1) {
      state.attempt = 2;
      const hint = userVal > it.ans ? "menor" : "mayor";
      feedback.textContent = "No es correcto. Pista: la respuesta es " + hint + ".";
      answer.focus();
      answer.select();
    } else {
      feedback.textContent = "Respuesta correcta: " + it.ans + ".";
      nextItem();
    }
  }
}

function nextItem() {
  if (state.idx < state.total - 1) {
    state.idx++;
    renderItem();
  } else {
    endSession();
  }
}

function endSession() {
  stopTimer();
  const elapsed = timerEl.textContent;
  const pct = Math.round((state.correct / state.total) * 100);
  const summary = `Aciertos: ${state.correct}/${state.total} (${pct}%). Tiempo: ${elapsed}.`;
  $$("#summary").textContent = summary;
  lastSummaryEl.textContent = summary;
  const best = parseInt(localStorage.getItem("rai-best-4d") || "0", 10);
  if (pct > best) {
    localStorage.setItem("rai-best-4d", String(pct));
    bestScoreEl.textContent = String(pct);
  }
  showView(viewResults);
}

function updateBest() {
  const best = parseInt(localStorage.getItem("rai-best-4d") || "0", 10);
  bestScoreEl.textContent = String(best);
}

function bindEvents() {
  startBtn.addEventListener("click", () => {
    const allowSum = chkSuma.checked;
    const allowSub = chkResta.checked;
    const total = Math.max(5, Math.min(100, parseInt(numItems.value || "10", 10)));
    if (!allowSum && !allowSub) {
      alert("Elige al menos Sumas o Restas.");
      return;
    }
    state.total = total;
    state.items = buildSet(total, allowSum, allowSub, noNegativos.checked);
    state.idx = 0;
    state.correct = 0;
    startTimer();
    renderItem();
    showView(viewQuiz);
  });

  homeBtn.addEventListener("click", () => {
    stopTimer();
    showView(viewStart);
  });
  homeBtn2.addEventListener("click", () => {
    showView(viewStart);
  });
  retryBtn.addEventListener("click", () => {
    showView(viewStart);
  });

  checkBtn.addEventListener("click", checkCurrent);
  skipBtn.addEventListener("click", nextItem);

  answer.addEventListener("keydown", (e) => {
    if (e.key === "Enter") checkCurrent();
  });

  // Install prompt handling
  let deferredPrompt = null;
  const installBtn = document.getElementById("installBtn");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.remove("hidden");
  });
  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.classList.add("hidden");
  });
}

function registerSW() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js")
        .catch(err => console.log("SW error", err));
    });
  }
}

function init() {
  updateBest();
  bindEvents();
  registerSW();
}
init();
