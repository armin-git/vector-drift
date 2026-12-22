// Pure vector geometry utilities for VectorDrift.

/** Compute Euclidean norm of a vector. */
export function vectorNorm(v) {
  let sum = 0;
  for (let i = 0; i < v.length; i++) sum += v[i] * v[i];
  return Math.sqrt(sum);
}

/** Return a unit-length copy of vector v. */
export function normalize(v) {
  const n = vectorNorm(v);
  if (n === 0) return v.slice();
  const out = new Array(v.length);
  for (let i = 0; i < v.length; i++) out[i] = v[i] / n;
  return out;
}

/** Compute exact cosine similarity in [-1, 1] between two equal-length vectors. */
export function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/** Compute normalized(A - B + C) using unit vectors so each term has equal weight. */
export function vectorAnalogy(vecA, vecB, vecC) {
  const a = normalize(vecA);
  const b = normalize(vecB);
  const c = normalize(vecC);
  const out = new Array(a.length);
  for (let i = 0; i < a.length; i++) {
    out[i] = a[i] - b[i] + c[i];
  }
  return normalize(out);
}

/** Normalize user words for duplicate/cheating comparisons. */
export function cleanTerm(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** Stable deterministic angle in [0, 2π) from a word string (used solely for radar azimuth when no 2D axis dominates). */
export function hashAngle(word) {
  let h = 2166136261;
  const s = cleanTerm(word);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) / 0xffffffff) * Math.PI * 2;
}

/**
 * Calibrate raw cosine similarity into an intuitive 0..100 display score.
 * Modern embedding spaces cluster unrelated words around ~0.15–0.28 and synonyms around ~0.60–0.85.
 */
export function toScorePercent(cosine, mode = "math") {
  if (mode === "hunt") {
    const scaled = ((cosine - 0.14) / (0.82 - 0.14)) * 100;
    return Math.max(0, Math.min(100, Math.round(scaled * 10) / 10));
  }
  // Vector Math: raw cosine * 100 is honest, clear, and matches intuition with a mild clamp.
  return Math.max(0, Math.min(100, Math.round(cosine * 1000) / 10));
}

/** Temperature band metadata for visual badges & colors. */
export function temperatureBand(scorePct, isWinner = false) {
  if (isWinner || scorePct >= 95) {
    return {
      label: "Bullseye",
      color: "#34d399",
      bg: "rgba(52, 211, 153, 0.16)",
      emoji: "🟩",
    };
  }
  if (scorePct >= 75) {
    return {
      label: "Scorching",
      color: "#f43f5e",
      bg: "rgba(244, 63, 94, 0.16)",
      emoji: "🟥",
    };
  }
  if (scorePct >= 58) {
    return {
      label: "Hot",
      color: "#fb923c",
      bg: "rgba(251, 146, 60, 0.16)",
      emoji: "🟧",
    };
  }
  if (scorePct >= 42) {
    return {
      label: "Warm",
      color: "#fbbf24",
      bg: "rgba(251, 191, 36, 0.15)",
      emoji: "🟨",
    };
  }
  if (scorePct >= 26) {
    return {
      label: "Cool",
      color: "#2dd4bf",
      bg: "rgba(45, 212, 191, 0.14)",
      emoji: "🟦",
    };
  }
  return {
    label: "Frozen",
    color: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.14)",
    emoji: "⬜",
  };
}

/**
 * Compute radar polar coordinates for a guess relative to target vector.
 * Uses a real orthonormal pair (u1, u2) orthogonal to target when a reference vector exists
 * so semantically similar guesses naturally cluster on the same angular side of the compass.
 */
export function projectRadarAngle(targetVec, guessVec, basis, fallbackWord) {
  if (basis && basis.u && basis.v) {
    const g = normalize(guessVec);
    let x = 0;
    let y = 0;
    const len = Math.min(g.length, basis.u.length);
    for (let i = 0; i < len; i++) {
      x += g[i] * basis.u[i];
      y += g[i] * basis.v[i];
    }
    if (Math.hypot(x, y) > 0.04) {
      return Math.atan2(y, x);
    }
  }
  return hashAngle(fallbackWord);
}

/** Build an orthonormal 2D basis perpendicular to target using two anchor vectors via Gram-Schmidt. */
export function buildTangentBasis(targetVec, anchorA, anchorB) {
  if (!targetVec || !anchorA || !anchorB) return null;
  const t = normalize(targetVec);
  const projectOut = (vec, ortho) => {
    let dot = 0;
    for (let i = 0; i < vec.length; i++) dot += vec[i] * ortho[i];
    const out = new Array(vec.length);
    for (let i = 0; i < vec.length; i++) out[i] = vec[i] - dot * ortho[i];
    return out;
  };
  let u = projectOut(normalize(anchorA), t);
  if (vectorNorm(u) < 1e-4) return null;
  u = normalize(u);
  let v = projectOut(normalize(anchorB), t);
  v = projectOut(v, u);
  if (vectorNorm(v) < 1e-4) return null;
  v = normalize(v);
  return { u, v };
}
