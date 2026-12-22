# Publish LeetShield without sending a ZIP to users

This is a **release candidate** based on the saved LeetShield v2 source archive. Existing hosted services were not modified. Only the operator uploads the store package once; users install from a Chrome Web Store listing URL. Chrome desktop is the supported environment, not arbitrary browsers or mobile Chrome. Store review and live integration testing are required.

## 1. Deploy the updated site

Compare against your currently deployed Git repository (especially Docker and environment changes), then merge the updated source files. Keep all existing production secrets and MongoDB data. On Vercel set root to `frontend` with Vite, build command `npm run build`, output `dist`. Environment:
- `VITE_API_URL=https://leetshield-v2-backend.onrender.com/api`
- `VITE_DEMO_MODE=false` (or remove)
- Leave `VITE_EXTENSION_STORE_URL` unset until approval.

`frontend/vercel.json` supplies the SPA fallback. Verify:
- https://leet-shield-v2.vercel.app/ — real signup/login
- https://leet-shield-v2.vercel.app/demo — isolated public demo and Similarity Lab (browser-local code; sample analytics only)
- https://leet-shield-v2.vercel.app/privacy — privacy notice (operator must review and validate it against actual practices)
- https://leetshield-v2-backend.onrender.com/api/health — live backend

Render: retain the existing working Dockerfile if changed after the archive. Environment: existing server-only MongoDB URI and strong JWT secret, `FRONTEND_URL=https://leet-shield-v2.vercel.app`; confirm actual proxy topology before setting `TRUST_PROXY_HOPS=1`. Rate limiter is process-local. `EXTENSION_ID` may be set to approved Web Store ID after the draft listing is created, then retest. If using multiple extension builds in production, handle their origins explicitly. CORS is not authentication.

## 2. Create developer listing (one-time, operator only)
1. Open https://chrome.google.com/webstore/devconsole/ and sign in using your own Google account. Complete developer registration, any verification and applicable fee; do not share credentials.
2. New item -> upload **LeetShield_Chrome_Web_Store_v1.1.1.zip** (manifest at ZIP root).
3. Complete store listing, privacy practices, distribution regions and review instructions. Use actual screenshot of popup and dashboard, plus required Chrome listing assets; independently verify the current requirements in the dashboard. No unsupported claims of plagiarism detection or affiliation with LeetCode.
4. For a resume/interview, select **Unlisted** if you want anyone with URL to install but not public search visibility; choose **Public** for discovery. Both undergo review.
5. Publish after approving disclosures and test instructions. Store review may request revisions. Confirm current LeetCode terms, any data access restrictions and user rights before distribution. Extension relies on best-effort capture of actual submissions and submission detail; LeetCode interface/API changes may interrupt capture.
6. Once approved, copy the exact store listing URL (https://chromewebstore.google.com/detail/...) and set Vercel `VITE_EXTENSION_STORE_URL`. Redeploy. Website's login page and Settings will then display one-click Store link. Set Render `EXTENSION_ID` to the actual assigned extension ID and retest.

## 3. For the interviewer
Share only the dashboard link and Chrome Store link (after approval). The user opens the store, clicks Add to Chrome, creates their own account on LeetShield, copies their own connection token from Settings, opens extension popup, pastes token, explicitly approves capture, Connects, refreshes LeetCode, and submits. No ZIP, Node.js, MongoDB or developer mode for them. Never send your own token to testers. For an instant demo, share /demo. It is not a live LeetCode capture test.

## Draft listing content — verify before submitting
Name: LeetShield
Short description: Track your LeetCode submissions and compare repeated solutions in a personal coding analytics dashboard.
Single purpose: Capture the consenting user's actual LeetCode submissions and sync them to their LeetShield account for practice history and lexical code similarity analysis.
Long description: Connect your own LeetShield account and review submission history, heatmaps, repeated attempts and code similarity. Code is not executed by this extension. Similarity is a lexical estimate, not proof of plagiarism or correctness. Optional AI analysis is requested from the website and may use Gemini if configured. Requires a LeetShield account and a signed-in LeetCode session. Independent project, not affiliated with LeetCode.
Permissions:
- storage: connection credential, consent status, account-specific pending submissions.
- alarms: retry pending uploads.
- webRequest: passively observe completed LeetCode submit/check URLs, without blocking, overriding page functions, or reading request/response bodies.
- https://leetcode.com/*: observe actual submission events and submission detail on LeetCode.
- https://leetshield-v2-backend.onrender.com/*: HTTPS API sync and status for the connected account.
Privacy policy URL (after deploy): https://leet-shield-v2.vercel.app/privacy
Disclose collection of code, problem metadata, language, verdict, timestamps, account identifiers, authentication token and any associated browsing activity limited to submission capture. Verify applicable dashboard categories yourself. Data goes to the LeetShield API hosted on Render, MongoDB, and optionally Gemini on explicit AI comparison. Fill support contact using an email you control. Confirm actual retention, sharing and limited-use claims; do not attest to anything not implemented.
Reviewer instructions: Create test account, explicitly consent, connect, refresh LeetCode problem tab, submit a small owned solution, check history, resubmit formatting-only changes, check classification. Use a dedicated reviewer/test account if reviewer credentials are required; never use personal login or tokens. No remote executable code is required by this package.
Official reference: https://developer.chrome.com/docs/webstore/publish and https://developer.chrome.com/docs/webstore/cws-dashboard-privacy.

## Release validation and pending gates
- TypeScript production frontend/backend/extension builds.
- Backend automated suite (model doubles, not live Atlas): 18 tests including browser/engine parity.
- Extension automated simulation: 5 tests covering isolated scripts, passive request observation, delayed detail, queue and account isolation.
- Local browser smoke script in tests/production_browser_smoke.py requires an installed Chromium/Playwright browser. Browser binary was unavailable in the build environment; execute it on a machine with Chromium before distribution.
- Test two fresh real accounts in clean Chrome profiles and verify isolation; upload a fresh actual submission with both enabled. Test cold start, expired token, disconnect while queued, re-connect, offline, account deletion and Gemini consent. Test store-installed build after approval.
- Review privacy notice and actual provider retention and support contact. Audit dependencies; set up error monitoring, backups, recovery, capacity limits and security review before claiming enterprise production readiness.

## Free GitHub release (v1.1.1 compatibility update)
Upload the extension-only ZIP to a new GitHub pre-release tagged v1.1.1. Do not upload the entire project as the extension asset. Chrome or Edge desktop users download and extract it, then enable Developer mode and load the folder whose root contains manifest.json. No store fee or local server is needed for this manual method. Keep the folder on disk. Remove/disable older LeetShield versions and reload LeetCode after installing. Connect using the user's own token and consent.

This revision removes the MAIN-world script, global fetch/XHR wrappers and document-wide mutation observer. The new observer uses completed submission/check URL metadata in the service worker and the isolated content script retrieves details by submission ID; explicit submission-detail routes provide a fallback. It never modifies page styles or the editor. The check endpoint is a best-effort signal, not proof of acceptance; multiple ambiguous submits are not paired, and metadata may remain unclassified if upstream detail retrieval fails. Live layout and real capture still need testing before marking stable.
