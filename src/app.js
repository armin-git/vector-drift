import { PollinationsEmbeddingsClient, MODELS } from "./api.js";
import {
  buildTangentBasis,
  cleanTerm,
  cosineSimilarity,
  projectRadarAngle,
  temperatureBand,
  toScorePercent,
  vectorAnalogy,
} from "./math.js";
import {
  getDailyHuntIndex,
  getDailyMathIndex,
  HUNT_PUZZLES,
  MATH_PUZZLES,
  SANDBOX_PRESETS,
} from "./puzzles.js";
import { VectorRadar } from "./radar.js";

const STREAK_KEY = "vectordrift_math_streak_v1";

const client = new PollinationsEmbeddingsClient();
const radar = new VectorRadar(document.getElementById("radar-canvas"));

const els = {
  connect: document.getElementById("polli-connect"),
  connectWrap: document.getElementById("connect-wrap"),
  authNotice: document.getElementById("auth-notice"),
  ctaConnect: document.getElementById("cta-connect"),
  modelSelect: document.getElementById("model-select"),
  usageText: document.getElementById("usage-text"),
  dimBadge: document.getElementById("dim-badge"),
  radarCaption: document.getElementById("radar-caption"),
  radarTargetLabel: document.getElementById("radar-target-label"),
  howtoText: document.getElementById("howto-text"),
  toast: document.getElementById("toast"),
  confetti: document.getElementById("confetti-canvas"),

  tabs: Array.from(document.querySelectorAll(".mode-tab")),
  panes: {
    math: document.getElementById("pane-math"),
    hunt: document.getElementById("pane-hunt"),
    sandbox: document.getElementById("pane-sandbox"),
  },

  // Math
  mathDiff: document.getElementById("math-difficulty"),
  mathIndex: document.getElementById("math-index"),
  mathStreak: document.getElementById("math-streak"),
  eqA: document.getElementById("eq-a"),
  eqB: document.getElementById("eq-b"),
  eqC: document.getElementById("eq-c"),
  eqResultCard: document.getElementById("eq-result-card"),
  eqResult: document.getElementById("eq-result"),
  mathForm: document.getElementById("math-form"),
  mathInput: document.getElementById("math-input"),
  mathSubmit: document.getElementById("math-submit"),
  mathFeedback: document.getElementById("math-feedback"),
  mathHintBtn: document.getElementById("math-hint-btn"),
  mathRevealBtn: document.getElementById("math-reveal-btn"),
  mathShareBtn: document.getElementById("math-share-btn"),
  mathHintText: document.getElementById("math-hint-text"),
  mathCount: document.getElementById("math-count"),
  mathList: document.getElementById("math-list"),
  mathPrev: document.getElementById("math-prev"),
  mathDaily: document.getElementById("math-daily"),
  mathNext: document.getElementById("math-next"),

  // Hunt
  huntTag: document.getElementById("hunt-tag"),
  huntCategory: document.getElementById("hunt-category"),
  huntBestScore: document.getElementById("hunt-best-score"),
  huntBestTemp: document.getElementById("hunt-best-temp"),
  huntBestFill: document.getElementById("hunt-best-fill"),
  huntAttempts: document.getElementById("hunt-attempts"),
  huntBestWord: document.getElementById("hunt-best-word"),
  huntForm: document.getElementById("hunt-form"),
  huntInput: document.getElementById("hunt-input"),
  huntSubmit: document.getElementById("hunt-submit"),
  huntFeedback: document.getElementById("hunt-feedback"),
  huntHintBtn: document.getElementById("hunt-hint-btn"),
  huntRevealBtn: document.getElementById("hunt-reveal-btn"),
  huntShareBtn: document.getElementById("hunt-share-btn"),
  huntHintText: document.getElementById("hunt-hint-text"),
  huntCount: document.getElementById("hunt-count"),
  huntList: document.getElementById("hunt-list"),
  huntDaily: document.getElementById("hunt-daily"),
  huntRandom: document.getElementById("hunt-random"),

  // Sandbox
  sbForm: document.getElementById("sb-form"),
  sbA: document.getElementById("sb-a"),
  sbB: document.getElementById("sb-b"),
  sbC: document.getElementById("sb-c"),
  sbCandidates: document.getElementById("sb-candidates"),
  sbSubmit: document.getElementById("sb-submit"),
  sbFeedback: document.getElementById("sb-feedback"),
  sbList: document.getElementById("sb-list"),
};

const state = {
  mode: "math",
  mathIdx: getDailyMathIndex(),
  mathRounds: new Map(),
  mathStreak: loadStreak(),
  huntIdx: getDailyHuntIndex(),
  huntRounds: new Map(),
  sbResults: [],
  busy: false,
};

function loadStreak() {
  try {
    return Math.max(0, Number.parseInt(localStorage.getItem(STREAK_KEY) || "0", 10) || 0);
  } catch {
    return 0;
  }
}

function saveStreak(value) {
  state.mathStreak = value;
  try {
    localStorage.setItem(STREAK_KEY, String(value));
  } catch {
    // Ignore storage issues.
  }
}

function getMathRound() {
  const key = `${client.model}::${state.mathIdx}`;
  if (!state.mathRounds.has(key)) {
    state.mathRounds.set(key, {
      guesses: [],
      hintShown: false,
      solved: false,
      revealed: false,
      winnerWord: null,
      orderCounter: 0,
    });
  }
  return state.mathRounds.get(key);
}

function getHuntRound() {
  const key = `${client.model}::${state.huntIdx}`;
  if (!state.huntRounds.has(key)) {
    state.huntRounds.set(key, {
      guesses: [],
      hintsUnlocked: 0,
      solved: false,
      revealed: false,
      orderCounter: 0,
    });
  }
  return state.huntRounds.get(key);
}

let toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2400);
}

function setFeedback(el, message, kind = "info") {
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.className = `feedback-row is-${kind}`;
  el.textContent = message;
}

function updateUsageUI() {
  const summary = client.getUsageSummary();
  els.usageText.textContent = summary.text;
  els.dimBadge.textContent = `${summary.dims}d`;
}

function updateAuthUI() {
  const connected = Boolean(client.apiKey);
  els.authNotice.hidden = connected;
  if (connected) {
    els.connectWrap.classList.remove("is-pulsing");
  }
}

function promptConnect() {
  els.connectWrap.classList.remove("is-pulsing");
  void els.connectWrap.offsetWidth;
  els.connectWrap.classList.add("is-pulsing");
  els.connectWrap.scrollIntoView({ behavior: "smooth", block: "center" });
  const btn = els.connect?.querySelector("button");
  if (btn) btn.click();
  else showToast("Click Connect Pollinations in the top right to start playing.");
}

function launchConfetti() {
  const canvas = els.confetti;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#34d399", "#2dd4bf", "#fbbf24", "#38bdf8", "#fb923c"];
  const pieces = Array.from({ length: 64 }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 260,
    y: canvas.height * 0.28,
    vx: (Math.random() - 0.5) * 11,
    vy: -Math.random() * 10 - 4,
    size: 5 + Math.random() * 6,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 1,
  }));
  const step = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.vy += 0.28;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 0.015;
      if (p.life <= 0) continue;
      alive = true;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.55);
      ctx.restore();
    }
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  requestAnimationFrame(step);
}

function renderGuessList(listEl, guesses, latestOrder, emptyHtml) {
  if (guesses.length === 0) {
    listEl.innerHTML = `<li class="empty-state">${emptyHtml}</li>`;
    return;
  }
  const sorted = guesses.slice().sort((a, b) => {
    if (a.isWinner !== b.isWinner) return a.isWinner ? -1 : 1;
    return b.scorePct - a.scorePct;
  });

  listEl.innerHTML = sorted
    .map((g, idx) => {
      const band = temperatureBand(g.scorePct, g.isWinner);
      const classes = ["guess-item"];
      if (g.order === latestOrder) classes.push("is-latest");
      if (g.isWinner) classes.push("is-winner");
      const barWidth = Math.max(4, Math.min(100, g.isWinner ? 100 : g.scorePct));
      return `
        <li class="${classes.join(" ")}">
          <div class="guess-bar" style="width:${barWidth}%; background:${band.color};"></div>
          <span class="guess-rank">#${idx + 1}</span>
          <span class="guess-word">${escapeHtml(g.word)}</span>
          <span class="guess-tag" style="color:${band.color}; background:${band.bg};">${band.label}</span>
          <span class="guess-score">${g.scorePct.toFixed(1)}%</span>
        </li>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderMath() {
  const puzzle = MATH_PUZZLES[state.mathIdx];
  const round = getMathRound();
  const isDaily = state.mathIdx === getDailyMathIndex();

  els.mathDiff.textContent = puzzle.difficulty;
  els.mathIndex.textContent = isDaily
    ? `Daily #${state.mathIdx + 1}`
    : `Puzzle #${state.mathIdx + 1} / ${MATH_PUZZLES.length}`;
  els.mathStreak.hidden = state.mathStreak <= 0;
  els.mathStreak.textContent = `${state.mathStreak} streak`;

  els.eqA.textContent = puzzle.a;
  els.eqB.textContent = puzzle.b;
  els.eqC.textContent = puzzle.c;

  if (round.solved || round.revealed) {
    els.eqResult.textContent = round.winnerWord || puzzle.display;
    els.eqResultCard.classList.add("is-solved");
  } else {
    els.eqResult.textContent = "?";
    els.eqResultCard.classList.remove("is-solved");
  }

  els.mathHintText.textContent = round.hintShown ? `Hint: ${puzzle.hint}` : "";
  els.mathShareBtn.hidden = !(round.solved || round.revealed);
  els.mathCount.textContent = String(round.guesses.length);

  renderGuessList(
    els.mathList,
    round.guesses,
    round.orderCounter,
    "Find the concept closest to <strong>A − B + C</strong> in embedding space. Guesses from the equation itself don't count.",
  );

  if (state.mode === "math") {
    els.radarCaption.textContent = `Cosine distance to ${puzzle.a} − ${puzzle.b} + ${puzzle.c}`;
    els.radarTargetLabel.textContent = round.solved || round.revealed ? round.winnerWord || puzzle.display : "A − B + C";
    els.howtoText.innerHTML =
      "Each puzzle projects <code>vec(A) − vec(B) + vec(C)</code> onto a unit vector and measures real <strong>cosine similarity</strong> to your guess. Match the target concept or pass <strong>80%</strong> similarity to solve.";
    radar.setState({ points: round.guesses, mode: "math" });
  }
}

function renderHunt() {
  const puzzle = HUNT_PUZZLES[state.huntIdx];
  const round = getHuntRound();
  const isDaily = state.huntIdx === getDailyHuntIndex();

  els.huntTag.textContent = isDaily ? "Daily Signal" : `Signal #${state.huntIdx + 1}`;
  els.huntCategory.textContent =
    round.hintsUnlocked > 0 || round.solved || round.revealed
      ? `Topic: ${puzzle.category}`
      : "Topic: Hidden";

  const best = round.guesses.reduce(
    (top, cur) => (!top || cur.scorePct > top.scorePct ? cur : top),
    null,
  );
  if (best) {
    const band = temperatureBand(best.scorePct, best.isWinner);
    els.huntBestScore.textContent = `${best.scorePct.toFixed(1)}%`;
    els.huntBestTemp.textContent = band.label;
    els.huntBestTemp.style.color = band.color;
    els.huntBestTemp.style.background = band.bg;
    els.huntBestFill.style.width = `${best.isWinner ? 100 : best.scorePct}%`;
    els.huntBestWord.textContent = best.word;
  } else {
    els.huntBestScore.textContent = "—";
    els.huntBestTemp.textContent = "Cold start";
    els.huntBestTemp.style.color = "";
    els.huntBestTemp.style.background = "";
    els.huntBestFill.style.width = "0%";
    els.huntBestWord.textContent = "—";
  }

  els.huntAttempts.textContent = String(round.guesses.length);
  els.huntCount.textContent = String(round.guesses.length);
  els.huntShareBtn.hidden = !(round.solved || round.revealed);

  if (round.revealed && !round.solved) {
    els.huntHintText.textContent = `Secret word: ${puzzle.word}`;
  } else if (round.hintsUnlocked >= 2) {
    els.huntHintText.textContent = `Hint 2: ${puzzle.hints[1]}`;
  } else if (round.hintsUnlocked === 1) {
    els.huntHintText.textContent = `Hint 1: ${puzzle.hints[0]}`;
  } else {
    els.huntHintText.textContent = "";
  }

  els.huntHintBtn.textContent =
    round.hintsUnlocked === 0 ? "Unlock hint 1" : round.hintsUnlocked === 1 ? "Unlock hint 2" : "All hints shown";
  els.huntHintBtn.disabled = round.hintsUnlocked >= 2 || round.solved || round.revealed;

  renderGuessList(
    els.huntList,
    round.guesses,
    round.orderCounter,
    "Type any concept (e.g. <em>ocean</em>, <em>engine</em>, <em>kitchen</em>) to measure its semantic distance to the hidden daily target.",
  );

  if (state.mode === "hunt") {
    els.radarCaption.textContent = "Trail of guesses closing in on the secret word";
    els.radarTargetLabel.textContent = round.solved || round.revealed ? puzzle.word : "secret";
    els.howtoText.innerHTML =
      "Guess any word to sample its calibrated cosine similarity to the secret concept. Consecutive guesses are linked by a dashed trail — watch your path spiral toward the center.";
    radar.setState({ points: round.guesses, mode: "hunt" });
  }
}

function renderSandbox() {
  renderGuessList(
    els.sbList,
    state.sbResults,
    -1,
    "Run any equation to compare how close candidate words land in real embedding space.",
  );
  if (state.mode === "sandbox") {
    const a = els.sbA.value.trim() || "A";
    const b = els.sbB.value.trim() || "B";
    const c = els.sbC.value.trim() || "C";
    els.radarCaption.textContent = `Comparing candidates to ${a} − ${b} + ${c}`;
    els.radarTargetLabel.textContent = "A − B + C";
    els.howtoText.innerHTML =
      "All terms and up to 8 candidates are embedded in <strong>one batched request</strong> and cached locally, so experimenting costs fractions of a cent in Quest credit.";
    radar.setState({ points: state.sbResults, mode: "sandbox" });
  }
}

function switchMode(mode) {
  state.mode = mode;
  for (const tab of els.tabs) {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  for (const [name, pane] of Object.entries(els.panes)) {
    pane.hidden = name !== mode;
  }
  if (mode === "math") renderMath();
  else if (mode === "hunt") renderHunt();
  else renderSandbox();
}

function setBusy(busy) {
  state.busy = busy;
  els.mathSubmit.disabled = busy;
  els.huntSubmit.disabled = busy;
  els.sbSubmit.disabled = busy;
}

async function handleMathSubmit(event) {
  event.preventDefault();
  if (state.busy) return;
  if (!client.apiKey) {
    promptConnect();
    return;
  }

  const puzzle = MATH_PUZZLES[state.mathIdx];
  const round = getMathRound();
  const raw = els.mathInput.value.trim();
  const normalized = cleanTerm(raw);
  if (!normalized) return;

  const banned = new Set([cleanTerm(puzzle.a), cleanTerm(puzzle.b), cleanTerm(puzzle.c)]);
  if (banned.has(normalized)) {
    setFeedback(els.mathFeedback, "Equation words don't count — try a different concept!", "error");
    return;
  }
  if (round.guesses.some((g) => cleanTerm(g.word) === normalized)) {
    setFeedback(els.mathFeedback, `You already tested "${raw}".`, "info");
    return;
  }

  setBusy(true);
  setFeedback(els.mathFeedback, "", "info");
  try {
    const [vecA, vecB, vecC, vecGuess, vecAnswer] = await client.embedMany([
      puzzle.a,
      puzzle.b,
      puzzle.c,
      raw,
      puzzle.display,
    ]);
    const targetVec = vectorAnalogy(vecA, vecB, vecC);
    const basis = buildTangentBasis(targetVec, vecA, vecC);
    const cosTarget = cosineSimilarity(targetVec, vecGuess);
    const cosAnswer = cosineSimilarity(vecAnswer, vecGuess);
    const exactMatch = puzzle.answers.includes(normalized);
    const scorePct = exactMatch
      ? Math.max(96, toScorePercent(cosTarget, "math"))
      : toScorePercent(cosTarget, "math");
    const isWinner = exactMatch || cosAnswer >= 0.86 || scorePct >= 80;

    const band = temperatureBand(scorePct, isWinner);
    round.orderCounter += 1;
    round.guesses.push({
      word: raw,
      scorePct,
      angle: projectRadarAngle(targetVec, vecGuess, basis, raw),
      color: band.color,
      isWinner,
      order: round.orderCounter,
    });

    els.mathInput.value = "";
    if (isWinner && !round.solved) {
      round.solved = true;
      round.winnerWord = raw;
      saveStreak(state.mathStreak + 1);
      setFeedback(
        els.mathFeedback,
        `Solved! "${raw}" hit ${scorePct.toFixed(1)}% vector alignment (canonical answer: ${puzzle.display}).`,
        "success",
      );
      launchConfetti();
    } else if (scorePct >= 62) {
      setFeedback(els.mathFeedback, `Very close! "${raw}" scored ${scorePct.toFixed(1)}% — think sharper.`, "info");
    }

    updateUsageUI();
    renderMath();
  } catch (error) {
    setFeedback(els.mathFeedback, error.message || "Request failed. Check your connection.", "error");
  } finally {
    setBusy(false);
    els.mathInput.focus();
  }
}

async function handleHuntSubmit(event) {
  event.preventDefault();
  if (state.busy) return;
  if (!client.apiKey) {
    promptConnect();
    return;
  }

  const puzzle = HUNT_PUZZLES[state.huntIdx];
  const round = getHuntRound();
  const raw = els.huntInput.value.trim();
  const normalized = cleanTerm(raw);
  if (!normalized) return;

  if (round.guesses.some((g) => cleanTerm(g.word) === normalized)) {
    setFeedback(els.huntFeedback, `You already guessed "${raw}".`, "info");
    return;
  }

  setBusy(true);
  setFeedback(els.huntFeedback, "", "info");
  try {
    const [vecTarget, vecGuess, vecAnchorA, vecAnchorB] = await client.embedMany([
      puzzle.word,
      raw,
      puzzle.category,
      puzzle.hints[0],
    ]);
    const basis = buildTangentBasis(vecTarget, vecAnchorA, vecAnchorB);
    const cos = cosineSimilarity(vecTarget, vecGuess);
    const isWinner = normalized === cleanTerm(puzzle.word) || cos >= 0.94;
    const scorePct = isWinner ? 100 : toScorePercent(cos, "hunt");
    const band = temperatureBand(scorePct, isWinner);

    round.orderCounter += 1;
    round.guesses.push({
      word: raw,
      scorePct,
      angle: projectRadarAngle(vecTarget, vecGuess, basis, raw),
      color: band.color,
      isWinner,
      order: round.orderCounter,
    });

    els.huntInput.value = "";
    if (isWinner && !round.solved) {
      round.solved = true;
      setFeedback(
        els.huntFeedback,
        `Bullseye! You found "${puzzle.word}" in ${round.guesses.length} ${round.guesses.length === 1 ? "guess" : "guesses"}!`,
        "success",
      );
      launchConfetti();
    } else if (round.guesses.length === 5 && round.hintsUnlocked === 0) {
      round.hintsUnlocked = 1;
      setFeedback(els.huntFeedback, `Hint 1 unlocked: ${puzzle.hints[0]}`, "info");
    }

    updateUsageUI();
    renderHunt();
  } catch (error) {
    setFeedback(els.huntFeedback, error.message || "Request failed.", "error");
  } finally {
    setBusy(false);
    els.huntInput.focus();
  }
}

async function handleSandboxSubmit(event) {
  event.preventDefault();
  if (state.busy) return;
  if (!client.apiKey) {
    promptConnect();
    return;
  }

  const a = els.sbA.value.trim();
  const b = els.sbB.value.trim();
  const c = els.sbC.value.trim();
  const candidates = els.sbCandidates.value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);

  if (!a || !b || !c || candidates.length === 0) {
    setFeedback(els.sbFeedback, "Enter A, B, C and at least one candidate word.", "error");
    return;
  }

  setBusy(true);
  setFeedback(els.sbFeedback, "", "info");
  try {
    const vectors = await client.embedMany([a, b, c, ...candidates]);
    const [vecA, vecB, vecC] = vectors;
    const targetVec = vectorAnalogy(vecA, vecB, vecC);
    const basis = buildTangentBasis(targetVec, vecA, vecC);

    state.sbResults = candidates
      .map((word, idx) => {
        const vec = vectors[idx + 3];
        const scorePct = toScorePercent(cosineSimilarity(targetVec, vec), "math");
        const isTop = false;
        const band = temperatureBand(scorePct, isTop);
        return {
          word,
          scorePct,
          angle: projectRadarAngle(targetVec, vec, basis, word),
          color: band.color,
          isWinner: false,
          order: idx,
        };
      })
      .sort((x, y) => y.scorePct - x.scorePct);

    if (state.sbResults.length > 0) {
      state.sbResults[0].isWinner = true;
      state.sbResults[0].color = "#34d399";
    }

    setFeedback(
      els.sbFeedback,
      `Closest to ${a} − ${b} + ${c}: "${state.sbResults[0].word}" (${state.sbResults[0].scorePct.toFixed(1)}%).`,
      "success",
    );
    updateUsageUI();
    renderSandbox();
  } catch (error) {
    setFeedback(els.sbFeedback, error.message || "Request failed.", "error");
  } finally {
    setBusy(false);
  }
}

async function shareMathResult() {
  const puzzle = MATH_PUZZLES[state.mathIdx];
  const round = getMathRound();
  const blocks = round.guesses
    .map((g) => temperatureBand(g.scorePct, g.isWinner).emoji)
    .join("");
  const text = `VectorDrift #${state.mathIdx + 1} (${puzzle.a} − ${puzzle.b} + ${puzzle.c})\n${blocks}\n${round.solved ? `Solved in ${round.guesses.length}` : "Revealed"} · ${client.model}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast("Result copied to clipboard!");
  } catch {
    showToast("Could not copy automatically.");
  }
}

async function shareHuntResult() {
  const round = getHuntRound();
  const blocks = round.guesses
    .map((g) => temperatureBand(g.scorePct, g.isWinner).emoji)
    .join("");
  const text = `VectorDrift Hunt #${state.huntIdx + 1}\n${blocks}\n${round.solved ? `Found in ${round.guesses.length} guesses` : "Gave up"} · ${client.model}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast("Signal trail copied!");
  } catch {
    showToast("Could not copy automatically.");
  }
}

// Wire events
for (const tab of els.tabs) {
  tab.addEventListener("click", () => switchMode(tab.dataset.mode));
}

els.ctaConnect.addEventListener("click", promptConnect);
els.modelSelect.addEventListener("change", () => {
  client.setModel(els.modelSelect.value);
  els.dimBadge.textContent = MODELS[client.model]?.dims || "1536d";
  setFeedback(els.mathFeedback, "", "info");
  setFeedback(els.huntFeedback, "", "info");
  renderMath();
  renderHunt();
  renderSandbox();
  showToast(`Switched to ${MODELS[client.model]?.label || client.model}`);
});

if (els.connect) {
  const syncKey = () => {
    client.setApiKey(els.connect.apiKey || null);
    updateAuthUI();
  };
  els.connect.addEventListener("change", syncKey);
  customElements.whenDefined("polli-connect").then(syncKey);
}

// Math actions
els.mathForm.addEventListener("submit", handleMathSubmit);
els.mathHintBtn.addEventListener("click", () => {
  getMathRound().hintShown = true;
  renderMath();
});
els.mathRevealBtn.addEventListener("click", () => {
  const round = getMathRound();
  round.revealed = true;
  round.winnerWord = MATH_PUZZLES[state.mathIdx].display;
  setFeedback(els.mathFeedback, `Answer: ${round.winnerWord}. Try the next puzzle!`, "info");
  renderMath();
});
els.mathShareBtn.addEventListener("click", shareMathResult);
els.mathPrev.addEventListener("click", () => {
  state.mathIdx = (state.mathIdx - 1 + MATH_PUZZLES.length) % MATH_PUZZLES.length;
  setFeedback(els.mathFeedback, "", "info");
  renderMath();
});
els.mathDaily.addEventListener("click", () => {
  state.mathIdx = getDailyMathIndex();
  setFeedback(els.mathFeedback, "", "info");
  renderMath();
});
els.mathNext.addEventListener("click", () => {
  state.mathIdx = (state.mathIdx + 1) % MATH_PUZZLES.length;
  setFeedback(els.mathFeedback, "", "info");
  renderMath();
});

// Hunt actions
els.huntForm.addEventListener("submit", handleHuntSubmit);
els.huntHintBtn.addEventListener("click", () => {
  const round = getHuntRound();
  if (round.hintsUnlocked < 2) round.hintsUnlocked += 1;
  renderHunt();
});
els.huntRevealBtn.addEventListener("click", () => {
  const round = getHuntRound();
  round.revealed = true;
  setFeedback(els.huntFeedback, `The hidden word was "${HUNT_PUZZLES[state.huntIdx].word}".`, "info");
  renderHunt();
});
els.huntShareBtn.addEventListener("click", shareHuntResult);
els.huntDaily.addEventListener("click", () => {
  state.huntIdx = getDailyHuntIndex();
  setFeedback(els.huntFeedback, "", "info");
  renderHunt();
});
els.huntRandom.addEventListener("click", () => {
  let next = Math.floor(Math.random() * HUNT_PUZZLES.length);
  if (next === state.huntIdx) next = (next + 1) % HUNT_PUZZLES.length;
  state.huntIdx = next;
  setFeedback(els.huntFeedback, "", "info");
  renderHunt();
});

// Sandbox actions
els.sbForm.addEventListener("submit", handleSandboxSubmit);
SANDBOX_PRESETS.forEach((preset, i) => {
  const btn = document.getElementById(`sb-preset-${i + 1}`);
  btn?.addEventListener("click", () => {
    els.sbA.value = preset.a;
    els.sbB.value = preset.b;
    els.sbC.value = preset.c;
    els.sbCandidates.value = preset.candidates;
    state.sbResults = [];
    setFeedback(els.sbFeedback, "", "info");
    renderSandbox();
  });
});

// Initial render
updateAuthUI();
updateUsageUI();
renderMath();
