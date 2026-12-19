# Deployment
Follow [PUBLIC_RELEASE.md](PUBLIC_RELEASE.md) for the existing Vercel and Render services and Chrome Store release.
Preserve production secrets and MongoDB database. Compare this saved v2-derived revision against the deployed repository before merging; keep later Docker fixes. Never commit .env or expose API keys in frontend. Test all real capture, auth, demo, account isolation and deletion flows before public publication.
