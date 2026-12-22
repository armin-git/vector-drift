# VectorDrift

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

A browser-only semantic word game powered entirely by real vector embeddings from Pollinations (`POST /v1/embeddings`).

**Live demo:** https://armin-git.github.io/vector-drift/

Built for [Pollinations Quest #23936](https://github.com/pollinations/pollinations/issues/23936).

## Modes

- **Vector Math (`A − B + C`)** — Solve 18 analogy puzzles (plus a daily UTC challenge) by guessing the concept closest to `normalize(vec(A) - vec(B) + vec(C))` in embedding space.
- **Drift Hunt (Hot / Cold)** — Find the hidden daily concept by tracking calibrated cosine similarity and your convergence trail on a live 2D radar compass.
- **Sandbox (Free Lab)** — Enter any `A − B + C` equation and rank up to 8 candidates in a single batched `POST /v1/embeddings` call.

## Pollinations Pay & Credits

- Uses `<polli-connect>` (OAuth PKCE via `@pollinations/ui`) so players sign in with their own Pollinations account and never paste an API key.
- Requests only `embedding` model access with a `$1` default safety budget (`sessionStorage` only).
- Default model: `openai/text-embedding-3-small` (**quest credit compatible**, `$0.015` per 1M tokens — typically under `$0.0002` per puzzle).
- Optional switch: `cohere/embed-v5.0-fast` (multilingual, also quest credit compatible).
- Repeated word vectors are cached in `localStorage` so re-scoring cached terms costs zero tokens.

## Run Locally

No build step required:

```bash
npx serve .
```

Or deploy straight to GitHub Pages from the `main` branch.
