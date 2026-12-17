# LeetShield v2
Personal LeetCode submission history, originality analytics, and solution comparison.

## Architecture
- **extension/** — Chrome Manifest V3 extension. Observes successful LeetCode submit responses and attempts submission-detail retrieval; stores account-scoped retry queues.
- **backend/** — TypeScript / Express / MongoDB, bcrypt JWT authentication, deterministic comparison and optional server-side Gemini.
- **frontend/** — React / TypeScript dashboard: overview, UTC activity heatmap, question history, side-by-side comparisons, paginated history, insights and settings.
- **docs/** — Verification, migration, deployment and limitations.

## Quick start (Windows PowerShell)
Install Node.js 22+, Chrome, and start MongoDB (local service or Atlas). Extract this archive.
Open the project folder in VS Code, then run in three terminals.

Backend:
```powershell
cd backend
npm ci
Copy-Item .env.example .env
# Edit .env: MONGODB_URI, JWT_SECRET; optional GEMINI_API_KEY
npm run dev
```
Backend health: http://localhost:5000/api/health

Frontend:
```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```
Dashboard: http://localhost:5173

Chrome extension:
```powershell
cd extension
npm ci
npm run build
```
1. Open chrome://extensions and enable Developer mode.
2. Load unpacked → choose **extension/dist**.
3. Register in the dashboard. Go to Settings and copy the connection token.
4. Open LeetShield's Chrome popup, paste the token and connect.
5. Open a LeetCode problem and submit a solution; check history and the popup.
  If code or exact time is unavailable, the attempt is retained as such. Open the submission detail page to retry retrieval.
6. Select a question, then compare attempts in the same language. Code is sent to Gemini only when the user requests a comparison and the backend has a key.

## Optional Docker Compose (local development)
Create root .env with JWT_SECRET (random 32+ chars) and optionally GEMINI_API_KEY. Run `docker compose up --build`. MongoDB is internal to Compose. This is a local setup, not a deployed public service.
The extension still loads through Chrome. See docs for hosted deployment requirements.

## Validation
```powershell
cd backend
npm test
npm run build
cd ../frontend
npm run typecheck
npm run build
cd ../extension
npm test
```
Backend tests include HTTP integration with in-memory model doubles; extension tests run built scripts in simulated Chrome/DOM contexts.

## Existing MongoDB database
Back up the database and stop the backend/extension sync first. From backend, run `npm run reclassify` (guard only), then `npm run reclassify -- --apply` if you want to recalculate old classifications and invalidate old AI caches. Old capture-time records cannot be reconstructed as original submission times; they are excluded from dated analytics until verified. This migration is not needed for a new database.

## Limits
Similarity is a lexical heuristic, not proof of copying, equivalent algorithms or plagiarism. Conservative token normalization can still miss equivalent formatting in whitespace-sensitive or unsupported syntax. LeetCode's internal response and DOM formats may change; live Chrome/LeetCode testing must confirm behavior. Gemini is optional and no semantic analysis is claimed without it.
