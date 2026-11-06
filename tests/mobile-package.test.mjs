import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

test('mobile entry bundles existing tools, manual and original Creator image offline', async () => {
  const html = await readFile('dist-mobile/index.html', 'utf8');
  assert(!html.includes("location.replace('./app.html')"));
  const doc = new JSDOM(html).window.document;
  for (const id of ['calc','layout','iso','tools','saddle','takeoffs','fusion','tubing','manual','creator','ref','search']) {
    assert(doc.getElementById(id), `Missing existing section ${id}`);
  }
  for (const el of doc.querySelectorAll('script[src], link[rel=stylesheet], img[src], iframe[src]')) {
    const path = el.getAttribute('src') || el.getAttribute('href');
    assert(!/^https?:/.test(path), `Unexpected automatic network dependency ${path}`);
    await access(`dist-mobile/${path.replace(/^\.\//,'').split(/[?#]/)[0]}`);
  }
  assert.match(doc.getElementById('creator').textContent, /MSN Ventures LLC/);
  const png = await readFile('dist-mobile/resources/83A337CD-828B-40EF-989A-D4021351AC2B.png');
  assert.equal(png.readUInt32BE(16),1027);
  assert.equal(png.readUInt32BE(20),1531);
  const guide = new JSDOM(await readFile('dist-mobile/field-guide.html','utf8')).window.document;
  assert.equal(guide.querySelectorAll('article').length,69);
  for (const link of doc.querySelectorAll('#manual a')) {
    const id = link.hash.slice(1);
    if (id) assert(guide.getElementById(id), `Broken manual topic ${id}`);
  }
  await access('dist-mobile/resources/Pipefitter-Field-Guide-Test-Edition-04.pdf');
});

test('native config is bundled and contains no hosted app URL or signing secrets', async () => {
  const config = await readFile('capacitor.config.ts','utf8');
  assert.match(config,/com\.msnventures\.pipefitterfieldtool/);
  assert.match(config,/webDir: 'dist-mobile'/);
  assert(!/server\s*:/.test(config));
  const plist = await readFile('ios/App/App/Info.plist','utf8');
  assert.match(plist,/NSCameraUsageDescription/);
  assert.match(plist,/NSPhotoLibraryUsageDescription/);
  const project = await readFile('ios/App/App.xcodeproj/project.pbxproj','utf8');
  assert.match(project,/PrivacyInfo.xcprivacy in Resources/);
});
