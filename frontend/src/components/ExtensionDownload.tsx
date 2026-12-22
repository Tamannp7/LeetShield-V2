import { Download, ExternalLink } from 'lucide-react';

const releaseUrl = 'https://github.com/Tamannp7/LeetShield-V2/releases/tag/v1.1.1';
// Serve the verified release ZIP alongside the website, so the primary
// download works even if a GitHub release attachment is renamed.
const zipUrl = import.meta.env.BASE_URL + 'downloads/LeetShield_Extension_v1.1.1.zip';

export function ExtensionDownload() {
  const storeUrl = import.meta.env.VITE_EXTENSION_STORE_URL;
  const hasStore = typeof storeUrl === 'string' && /^https:\/\/chromewebstore\.google\.com\/detail\//.test(storeUrl);

  return (
    <div className="rounded-lg border border-[#293149] bg-[#090b14] p-3 text-left space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-100">LeetShield browser extension</h3>
        <p className="text-xs text-slate-400 mt-1">v1.1.1 pre-release · Desktop Chrome &amp; Edge</p>
      </div>
      {hasStore && <a href={storeUrl} target="_blank" rel="noopener noreferrer" className="block text-center rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-sm font-medium text-white">Install from Chrome Web Store</a>}
      <a href={zipUrl} download="LeetShield_Extension_v1.1.1.zip" className="flex items-center justify-center gap-2 rounded-lg border border-violet-500/50 px-3 py-2 text-sm font-medium text-violet-200 hover:bg-violet-600/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400">
        <Download size={16} aria-hidden="true"/> Download Extension (ZIP)
      </a>
      <details className="text-xs text-slate-300">
        <summary className="cursor-pointer font-medium">Installation instructions</summary>
        <ol className="list-decimal pl-5 mt-2 space-y-1.5 text-slate-400">
          <li>Extract the ZIP and keep that folder on your device.</li>
          <li>Open <code>chrome://extensions/</code> or <code>edge://extensions/</code> in your browser.</li>
          <li>Enable Developer mode, select Load unpacked, and choose the folder containing manifest.json.</li>
          <li>Log in to LeetShield, open Settings, and copy your own connection token into the extension popup. Approve capture, connect and refresh LeetCode.</li>
        </ol>
        <p className="mt-2 text-slate-400">Manual installation is free; one-click installation requires a store listing. Managed browsers may restrict developer mode.</p>
      </details>
      <a href={releaseUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-violet-300 underline">GitHub release and alternate download <ExternalLink size={12} aria-hidden="true"/></a>
    </div>
  );
}
