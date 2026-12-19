# LeetShield v1.1 release candidate
Personal LeetCode submission tracking, lexical similarity classification and practice analytics. Frontend: React / Vite / TypeScript; backend: Express / MongoDB; Chrome Manifest V3 extension.

## Public distribution
Read [docs/PUBLIC_RELEASE.md](docs/PUBLIC_RELEASE.md) first. Public installation requires a Chrome Web Store listing, not direct ZIP distribution to end users. The operator uploads a compiled extension package once. This archive includes source, not deployment credentials.

## Run locally
```
cd backend
npm ci
# Copy .env.example to .env, set MongoDB URI and a development JWT secret
npm run dev
```
In a second terminal:
```
cd frontend
npm ci
npm run dev
```
Open /demo for isolated sample analytics and the local similarity lab. Local frontend uses localhost unless VITE_API_URL overrides it. The production Chrome extension intentionally targets the deployed API and dashboard, not localhost.

Build production:
```
cd backend
npm ci
npm run build
npm test
cd ../frontend
npm ci
npm run build
cd ../extension
npm ci
npm test
```
The extension dist folder is a compiled Chrome MV3 package. It must be signed/distributed through Chrome Web Store for normal public installs.

## Limitations
Lexical similarity is not semantic equivalence or plagiarism proof. Capturing LeetCode submissions is best-effort and can break with upstream page/API changes. Demo data is clearly labeled synthetic and never written into the live database. Current cloud deployment, store approval and actual browser integration remain external verification steps. See docs/PUBLIC_RELEASE.md.
