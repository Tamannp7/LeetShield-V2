# LeetShield v1.1.1 — Complete package

This package contains the entire frontend, backend, Chrome extension sources,
the already-built Chrome extension, store submission ZIP, Docker deployment
configuration, tests and documentation. The integrated revision preserves the
existing GitHub Docker dependency fix.

## Try the production extension in Chrome (desktop)
1. Extract this ZIP.
2. Open chrome://extensions, enable Developer mode, choose Load unpacked.
3. Select LeetShield/extension/dist (the folder containing manifest.json).
4. Once the updated website and backend have been deployed, open LeetShield,
   sign in, copy your own connection token in Settings, and paste it into
   the extension popup. Approve consent, connect, and refresh LeetCode.
5. Test with a new submission and verify it appears in the dashboard.

The production extension is configured for the existing hosted HTTPS URLs;
it does not point to your localhost. No developer-mode install is needed
for end users once Chrome Web Store listing approval is complete.

## Public release
Read docs/PUBLIC_RELEASE.md for GitHub/Vercel/Render instructions, privacy
disclosures, and store publishing checklist. The one-time developer upload
package is release-assets/LeetShield_Chrome_Web_Store_v1.1.1.zip. Upload it
to your Chrome Web Store developer account, not the complete project ZIP.
No actual store approval or redeployment is claimed here.

## Source development
See README.md. Install dependencies using each package's npm commands.
No node_modules, credentials or .env files are included. Configure your
own environment variables from the .env.example files.

Validation: 5 extension tests and its production build passed for v1.1.1. The frontend and backend are unchanged from v1.1. Actual Chrome installation, LeetCode capture,
hosted database integration and Chrome Store approval remain pending.
