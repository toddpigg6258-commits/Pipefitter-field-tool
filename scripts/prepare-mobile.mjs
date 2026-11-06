import { readFile, writeFile } from 'node:fs/promises';

// The shipped app contains the working tools, not a redirect to the hosted website.
let html = await readFile('dist-mobile/app.html', 'utf8');
html = html.replaceAll('Pipefitter Field Pro', 'Pipefitter Field Tool');
html = html.replace('<html>', '<html lang="en">');
html = html.replace('</head>', `<style>
  body { padding-top: env(safe-area-inset-top); }
  .tabs { padding-bottom: max(8px, env(safe-area-inset-bottom)); }
  .app { padding-bottom: calc(100px + env(safe-area-inset-bottom)); }
  .native-owner { color: #476172; font-size: 14px; }
  #native-message { position:fixed; left:16px; right:16px; bottom:90px; z-index:10000;
    background:#10263d; color:white; padding:14px; border:1px solid #dba52e; border-radius:8px; }
</style></head>`);
html = html.replace('<h2>Todd Pigg</h2>', '<h2>Todd Pigg</h2><p class="native-owner">Pipefitter Field Tool · MSN Ventures LLC</p>');
html = html.replace('</body>', '<div id="native-message" role="status" hidden></div><script type="module" src="./native.js"></script></body>');
await writeFile('dist-mobile/index.html', html);
await writeFile('dist-mobile/app.html', html);

// A remote reference photo is optional, but must not cause an automatic network
// request every time an offline native app opens. Preserve a user-operated link.
for (const file of ['index.html', 'app.html']) {
  let text = await readFile(`dist-mobile/${file}`, 'utf8');
  text = text.replace(/<img\b[^>]*src="(https:\/\/[^\"]+)"[^>]*>/g,
    '<a href="$1" target="_blank" rel="noopener">Open online reference image</a>');
  await writeFile(`dist-mobile/${file}`, text);
}
console.log('Prepared bundled mobile entry, safe-area layout, and MSN Ventures LLC attribution.');
