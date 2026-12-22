// HiDPI 2D semantic radar / compass visualization.

export class VectorRadar {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.points = [];
    this.mode = "math";
    this.pulsePhase = 0;
    this.hovered = null;
    this.rafId = null;
    this.size = 440;
    this._bindEvents();
    this.resize();
    this._startLoop();
  }

  _bindEvents() {
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);

    this.canvas.addEventListener("mousemove", (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      let nearest = null;
      let bestDist = 18;
      for (const p of this._screenPoints || []) {
        const d = Math.hypot(mx - p.sx, my - p.sy);
        if (d < bestDist) {
          bestDist = d;
          nearest = p;
        }
      }
      this.hovered = nearest;
      this.canvas.style.cursor = nearest ? "pointer" : "default";
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.hovered = null;
      this.canvas.style.cursor = "default";
    });
  }

  resize() {
    const parent = this.canvas.parentElement;
    const width = Math.max(240, Math.round(parent?.clientWidth || 400));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.size = width;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(width * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setState({ points = [], mode = "math" }) {
    this.points = points;
    this.mode = mode;
  }

  _startLoop() {
    const tick = () => {
      this.pulsePhase = (this.pulsePhase + 0.018) % (Math.PI * 2);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  render() {
    const ctx = this.ctx;
    const s = this.size;
    const cx = s / 2;
    const cy = s / 2;
    const maxR = s * 0.43;

    ctx.clearRect(0, 0, s, s);

    // Concentric distance rings (higher similarity = closer to center)
    const rings = [0.2, 0.5, 0.8, 1.0];
    rings.forEach((frac, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx === rings.length - 1
          ? "rgba(255,255,255,0.11)"
          : "rgba(255,255,255,0.065)";
      ctx.lineWidth = 1;
      if (idx === 1) ctx.setLineDash([3, 4]);
      else ctx.setLineDash([]);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cx - maxR, cy);
    ctx.lineTo(cx + maxR, cy);
    ctx.moveTo(cx, cy - maxR);
    ctx.lineTo(cx, cy + maxR);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Subtle radar sweep
    const sweepAngle = this.pulsePhase;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sweepAngle);
    const grad = ctx.createLinearGradient(0, 0, maxR, 0);
    grad.addColorStop(0, "rgba(45, 212, 191, 0.14)");
    grad.addColorStop(1, "rgba(45, 212, 191, 0)");
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, maxR, -0.32, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // Center ring pulse
    const pulseR = 6 + Math.sin(this.pulsePhase * 2) * 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.22)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fbbf24";
    ctx.shadowColor = "rgba(251, 191, 36, 0.7)";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Ring percentage labels
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = "rgba(178, 188, 203, 0.45)";
    ctx.textAlign = "left";
    ctx.fillText("80%", cx + 4, cy - maxR * 0.22 + 3);
    ctx.fillText("50%", cx + 4, cy - maxR * 0.5 + 3);
    ctx.fillText("20%", cx + 4, cy - maxR * 0.8 + 3);

    // Map points to screen coordinates
    const screenPoints = this.points.map((p) => {
      const normalizedDist = p.isWinner ? 0 : Math.max(0.06, Math.min(0.98, 1 - p.scorePct / 100));
      const r = normalizedDist * maxR;
      return {
        ...p,
        sx: cx + Math.cos(p.angle) * r,
        sy: cy + Math.sin(p.angle) * r,
      };
    });
    this._screenPoints = screenPoints;

    // Chronological trail in Drift Hunt mode
    if (this.mode === "hunt" && screenPoints.length > 1) {
      const ordered = screenPoints.slice().sort((a, b) => a.order - b.order);
      ctx.beginPath();
      ctx.moveTo(ordered[0].sx, ordered[0].sy);
      for (let i = 1; i < ordered.length; i++) {
        ctx.lineTo(ordered[i].sx, ordered[i].sy);
      }
      ctx.strokeStyle = "rgba(45, 212, 191, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw vector rays from center for latest / top point
    const topPoint = screenPoints.reduce(
      (best, cur) => (!best || cur.scorePct > best.scorePct ? cur : best),
      null,
    );
    if (topPoint && !topPoint.isWinner) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(topPoint.sx, topPoint.sy);
      ctx.strokeStyle = topPoint.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Draw dots & labels
    const latestOrder = Math.max(-1, ...screenPoints.map((p) => p.order ?? -1));
    for (const p of screenPoints) {
      const isHovered = this.hovered && this.hovered.word === p.word;
      const isLatest = p.order === latestOrder;
      const radius = p.isWinner ? 7.5 : isHovered || isLatest ? 6.5 : 4.8;

      if (isLatest || isHovered || p.isWinner) {
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, radius + 5, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.2;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#0b0e13";
      ctx.stroke();

      // Label placement (avoid duplicating center label and clamp inside canvas bounds)
      const overlapsCenter = p.isWinner && this.mode !== "sandbox";
      if (!overlapsCenter && (screenPoints.length <= 10 || isLatest || isHovered || p.isWinner || p === topPoint)) {
        const label = p.word.length > 14 ? `${p.word.slice(0, 13)}…` : p.word;
        ctx.font = isHovered || isLatest
          ? '600 11px "Space Grotesk", sans-serif'
          : '500 10.5px "Inter", sans-serif';
        const textW = ctx.measureText(label).width;
        const align = p.sx > cx + 10 ? "left" : p.sx < cx - 10 ? "right" : "center";
        const rawBx = align === "left" ? p.sx + 6 : align === "right" ? p.sx - textW - 12 : p.sx - textW / 2 - 3;
        const bx = Math.max(6, Math.min(s - textW - 12, rawBx));
        const ly = Math.max(16, Math.min(s - 8, p.sy < cy ? p.sy - 9 : p.sy + 16));

        ctx.fillStyle = "rgba(11, 14, 19, 0.82)";
        ctx.fillRect(bx, ly - 10, textW + 6, 13);

        ctx.textAlign = "left";
        ctx.fillStyle = isHovered || isLatest || p.isWinner ? "#f3f6fa" : "rgba(243, 246, 250, 0.85)";
        ctx.fillText(label, bx + 3, ly);
      }
    }

    // Hover tooltip with exact percentage
    if (this.hovered) {
      const h = this.hovered;
      const text = `${h.word} · ${h.scorePct.toFixed(1)}%`;
      ctx.font = '600 11px "JetBrains Mono", monospace';
      const w = ctx.measureText(text).width + 16;
      const tx = Math.max(8, Math.min(s - w - 8, h.sx - w / 2));
      const ty = h.sy > 44 ? h.sy - 32 : h.sy + 20;
      ctx.fillStyle = "rgba(22, 28, 38, 0.96)";
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx, ty, w, 24, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f3f6fa";
      ctx.textAlign = "left";
      ctx.fillText(text, tx + 8, ty + 16);
    }

    // Empty state hint inside radar
    if (screenPoints.length === 0) {
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(178, 188, 203, 0.42)";
      ctx.textAlign = "center";
      ctx.fillText("Make a guess to plot live vectors", cx, s - 24);
    }
  }
}
