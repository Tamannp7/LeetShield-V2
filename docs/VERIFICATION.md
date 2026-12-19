# v1.1 public release candidate verification
- Backend TypeScript build: passed; 18 tests passed (including HTTP integration with in-memory model doubles and 6 comparison parity cases in one test).
- Frontend TypeScript/Vite production build: passed; charts split into separate bundle.
- Extension TypeScript/Vite build: passed; 3 simulated extension tests passed. Explicit consent and account-bound messages are required; bridge test confirms no capture before activation. Manifest now targets the supplied HTTPS deployment URLs, requests only storage and alarms, and includes raster icons.
- ZIP structure and manifest resource references verified; production extension package contains no localhost URL and no environment secret files.
- Demo uses synthetic fixtures and browser-local code comparison. The parity test compares actual lexical scoring rules against backend.
- This environment has no usable Chromium browser binary; graphical browser smoke test failed to launch and remains pending (script included). Actual Chrome Web Store installation, live Render/Vercel deployment, real MongoDB/LeetCode capture, Gemini provider, and Docker runtime not verified in this revision.
- User-facing extension installation from the store is blocked until developer registration, privacy review, submission and approval. No listing URL is claimed until approved.
