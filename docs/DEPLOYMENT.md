# Hosted deployment checklist
This package includes local Docker files only; no cloud service was provisioned.
1. Provision authenticated MongoDB/Atlas; set server-only MONGODB_URI.
2. Provision backend API behind HTTPS. Set NODE_ENV=production, a random JWT_SECRET (at least 32 characters), FRONTEND_URL (exact origin), optionally GEMINI_API_KEY and GEMINI_MODEL. Never commit .env or expose Gemini key in frontend.
3. Configure reverse proxy / rate limiting and verify /api/health. Configure trusted proxy only when the hosting platform's proxy topology is known.
4. Build frontend with VITE_API_URL=https://your-api.example/api and serve with SPA fallback. Verify auth and cross-account data isolation.
5. Before deploying extension remotely, configure extension manifest host_permissions and services/storage default API/dashboard URL to the specific HTTPS domains. Restrict backend CORS to your actual published extension ID in production.
6. Test actual LeetCode submissions in supported languages, delayed code, offline retry, disconnect/reconnect, and official published browser extension privacy disclosures. Do not publish without checking current platform terms and Chrome Web Store policies.
7. Compare two real submissions with Gemini configured; check provider quota, model availability and privacy consent. Only user-requested comparisons send source to Gemini.
8. Run migration CLI on a backup/test database before applying it to any existing history.

### Smoke test
- Register and log in with test account.
- Connect extension with token.
- Submit first solution, re-submit identical code with different spacing, change logic, and submit Python indentation variant. Check expected classifications and provenance.
- Shut off backend, submit, restart backend: verify queued sync.
- Switch account, confirm prior account's pending items do not appear in the new account.
- Delete test account, verify token no longer accepted.
