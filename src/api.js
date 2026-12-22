// Pollinations Embeddings API client with batching, local vector caching, and live usage tracking.

const API_URL = "https://gen.pollinations.ai/v1/embeddings";
const CACHE_STORAGE_KEY = "vectordrift_emb_cache_v1";
const MAX_CACHE_ENTRIES = 260;

export const MODELS = {
  "openai/text-embedding-3-small": {
    label: "text-embedding-3-small",
    pricePerToken: 0.000000015,
    dims: "1536d",
  },
  "cohere/embed-v5.0-fast": {
    label: "embed-v5.0-fast",
    pricePerToken: 0.00000006,
    dims: "2048d",
  },
};

export class PollinationsEmbeddingsClient {
  constructor() {
    this.apiKey = null;
    this.model = "openai/text-embedding-3-small";
    this.calls = 0;
    this.tokens = 0;
    this.estimatedCost = 0;
    this.lastDims = 1536;
    this.cache = new Map();
    this._loadCache();
  }

  setApiKey(key) {
    this.apiKey = key || null;
  }

  setModel(modelId) {
    if (MODELS[modelId]) {
      this.model = modelId;
    }
  }

  _cacheKey(text) {
    return `${this.model}::${text.trim().toLowerCase()}`;
  }

  _loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_STORAGE_KEY);
      if (!raw) return;
      const entries = JSON.parse(raw);
      if (!Array.isArray(entries)) return;
      for (const [k, v] of entries.slice(-MAX_CACHE_ENTRIES)) {
        if (typeof k === "string" && Array.isArray(v)) {
          this.cache.set(k, v);
        }
      }
    } catch {
      // Ignore corrupt or blocked localStorage.
    }
  }

  _saveCache() {
    try {
      const slice = Array.from(this.cache.entries()).slice(-MAX_CACHE_ENTRIES);
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(slice));
    } catch {
      // Storage quota can fill on small mobile browsers; in-memory cache still works.
    }
  }

  /**
   * Embed an array of strings using a single batched POST /v1/embeddings request
   * for any entries not already cached locally.
   * Returns an array of float vectors aligned to `texts`.
   */
  async embedMany(texts) {
    if (!this.apiKey) {
      const err = new Error("Connect your Pollinations account first.");
      err.code = "NOT_CONNECTED";
      throw err;
    }

    const cleaned = texts.map((t) => t.trim());
    const missing = [];
    const seenMissing = new Set();

    for (const text of cleaned) {
      const key = this._cacheKey(text);
      if (!this.cache.has(key) && !seenMissing.has(key)) {
        seenMissing.add(key);
        missing.push(text);
      }
    }

    if (missing.length > 0) {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          input: missing,
          encoding_format: "float",
        }),
      });

      if (!response.ok) {
        let message = `Embeddings API error (${response.status})`;
        try {
          const data = await response.json();
          const detail = data?.error?.message || data?.message;
          if (typeof detail === "string" && detail.trim()) {
            message = detail.trim();
          }
        } catch {
          // Keep status fallback.
        }
        const err = new Error(message);
        err.status = response.status;
        throw err;
      }

      const payload = await response.json();
      const sorted = (payload.data || []).slice().sort((a, b) => a.index - b.index);
      if (sorted.length !== missing.length) {
        throw new Error("Embeddings response returned an unexpected vector count.");
      }

      for (let i = 0; i < missing.length; i++) {
        const vector = sorted[i].embedding;
        if (!Array.isArray(vector) || vector.length === 0) {
          throw new Error("Embeddings response contained an invalid vector.");
        }
        this.lastDims = vector.length;
        this.cache.set(this._cacheKey(missing[i]), vector);
      }

      const promptTokens = Number(payload.usage?.prompt_tokens || 0);
      const price = MODELS[this.model]?.pricePerToken ?? 0.000000015;
      this.calls += 1;
      this.tokens += promptTokens;
      this.estimatedCost += promptTokens * price;
      this._saveCache();
    }

    return cleaned.map((text) => {
      const vector = this.cache.get(this._cacheKey(text));
      if (Array.isArray(vector)) this.lastDims = vector.length;
      return vector;
    });
  }

  getUsageSummary() {
    const costText =
      this.estimatedCost === 0
        ? "$0.0000"
        : this.estimatedCost < 0.0001
          ? "<$0.0001"
          : `$${this.estimatedCost.toFixed(4)}`;
    return {
      calls: this.calls,
      tokens: this.tokens,
      costText,
      dims: this.lastDims,
      text: `${this.calls} ${this.calls === 1 ? "call" : "calls"} · ${costText}`,
    };
  }
}
