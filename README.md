# LeetShield v1.1.1 release candidate
Personal LeetCode submission tracking, lexical similarity classification and practice analytics. Frontend: React / Vite / TypeScript; backend: Express / MongoDB; Chrome Manifest V3 extension.

## Public distribution
Read [docs/PUBLIC_RELEASE.md](docs/PUBLIC_RELEASE.md) first. Desktop Chrome and Edge users can manually install the extension from the [v1.1.1 GitHub pre-release](https://github.com/Tamannp7/LeetShield-V2/releases/tag/v1.1.1) without a store fee. Download and extract the extension ZIP, then use Developer mode and Load unpacked. The website login and Settings pages provide the download and installation instructions. One-click normal installation requires a browser store listing. This archive includes source, not deployment credentials.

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
The extension dist folder is a compiled Chrome MV3 package. For normal one-click installs, publish through a browser store; for manual installation, extract and Load unpacked in Developer mode.

## Limitations
Lexical similarity is not semantic equivalence or plagiarism proof. Capturing LeetCode submissions is best-effort and can break with upstream page/API changes. Demo data is clearly labeled synthetic and never written into the live database. Current cloud deployment, store approval and actual browser integration remain external verification steps. See docs/PUBLIC_RELEASE.md.
