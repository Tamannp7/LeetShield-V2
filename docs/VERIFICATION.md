# Verification and changes
## Resolved during this revision
- Literal-aware token normalization, Python indentation and language aliases; exact matches are checked against historical code, similarity is capped below 100 for non-identical normalized code. Unknown/missing code is unclassified and not counted as unique.
- Source capture: submit-event bridge + same-origin detail retrieval, retries on the detail route, no arbitrary editor scraping, metadata-to-code upgrades, provenance for verified/observed vs capture-only timestamps.
- Auth checks account existence and connection state during sync; deletion clears related records. Async route rejection handling, request validation, production JWT secret guard.
- Extension queue: authenticated owner-scoped storage, automatic alarm retries, account-change guard, no anonymous queue. Legacy unscoped pending captures are discarded on extension upgrade to avoid mixing accounts.
- AI: paired same-problem/same-language comparisons, validated model JSON, explicitly deterministic fallback with no claimed semantic scores, no fallback AI cache, cache invalidation after new data/privacy deletions.
- Dashboard: side-by-side code comparison, unclassified counts, UTC week-calendar heatmap with labels and hover details, page controls, feedback for failed requests, mobile-friendly layout.
- Docker Compose/local Dockerfiles and guarded reclassification CLI.
## Verification executed in the revision
- npm ci for all three packages (from original package locks).
- TypeScript / production builds: all three packages passed.
- Backend: 17 regression tests pass (normalizer, lexical similarity, API integration with model doubles, AI schema).
- Extension: 3 regression tests pass (late source retrieval, successful submit event, account-isolated retry).
- Browser: compiled frontend preview loaded in Chromium; overview, heatmap, questions, comparison, pagination, insights and settings navigation exercised, no uncaught JS errors. Popup rendered from built bundle with a mock Chrome API and status endpoint.
## Not verified
- Live MongoDB persistence/Atlas, real LeetCode DOM/submit flow, Chrome installation on user machine, actual Gemini response, Docker Compose runtime and hosted deployment. No live credentials were supplied.
- The historical source capture and timing depend on upstream data availability. Same-origin LeetCode internal GraphQL fields and submission endpoint may change; the extension degrades to unclassified metadata when data is unavailable.
- Similarity is not semantic analysis. Main-world bridge only captures a successful submit response, not arbitrary web events; a malicious first-party page can still spoof its own data. The captured source belongs in the user's account only.
- Account-level disconnect means disconnecting one extension stops all instances until reconnection. JWT copy/paste remains the connection workflow. Hosted deployment requires TLS and a server-specific extension host permission/API base configuration.
- Preview fixtures are explicitly sample data; no API, actual account, MongoDB or Gemini access. No demo data is written into the live app.
- Vite reports a bundle-size warning (~740 KB uncompressed). Builds succeed; code splitting remains a performance optimization.
