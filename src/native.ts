import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Camera, CameraResultType, CameraSource, type Photo } from '@capacitor/camera';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

declare global {
  interface Window {
    isoGridLoadFieldPhoto: (input: { files: File[]; value: string }) => void;
    isoGridBuildExportCanvas: () => Promise<HTMLCanvasElement>;
    isoGridSetStatus: (message: string) => void;
  }
}

let busy = false;
let messageTimer: ReturnType<typeof setTimeout>;
function message(text: string) {
  const el = document.getElementById('native-message');
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { el.hidden = true; }, 6500);
}

async function run(action: () => Promise<void>) {
  if (busy) return;
  busy = true;
  try { await action(); }
  catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    message(/cancel/i.test(text) ? 'Canceled. Your drawing is unchanged.' : `Could not complete this action: ${text}`);
  } finally { busy = false; }
}

async function loadPhoto(photo: Photo) {
  if (!photo.webPath) throw new Error('The selected photo could not be opened.');
  const response = await fetch(photo.webPath);
  if (!response.ok) throw new Error('Could not read the selected photo.');
  const blob = await response.blob();
  const file = new File([blob], `field-photo.${photo.format || 'jpeg'}`, { type: blob.type || 'image/jpeg' });
  window.isoGridLoadFieldPhoto({ files: [file], value: '' });
}

async function pickPhoto(source: CameraSource) {
  const photo = await Camera.getPhoto({ source, resultType: CameraResultType.Uri,
    quality: 90, correctOrientation: true, saveToGallery: false });
  await loadPhoto(photo);
}

function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not prepare this file.'));
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.readAsDataURL(blob);
  });
}

async function shareBlob(blob: Blob, filename: string, title: string) {
  const path = `exports/${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
  const saved = await Filesystem.writeFile({ path, directory: Directory.Cache,
    data: await base64(blob), recursive: true });
  await Share.share({ title, files: [saved.uri], dialogTitle: 'Save or share your file' });
  // Retain until the next launch so the receiving app can finish reading it.
}

async function shareDrawing() {
  window.isoGridSetStatus('Preparing drawing for the share sheet…');
  const canvas = await window.isoGridBuildExportCanvas();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
    result => result ? resolve(result) : reject(new Error('Could not create drawing.')), 'image/png'));
  await shareBlob(blob, 'pipefitter-drawing.png', 'Pipefitter drawing');
  window.isoGridSetStatus('Share sheet closed. Your drawing is unchanged.');
}

async function sharePdf(url: URL) {
  const response = await fetch(url.href);
  if (!response.ok) throw new Error('The bundled PDF is unavailable.');
  await shareBlob(await response.blob(), url.pathname.split('/').pop() || 'field-guide.pdf', 'Pipefitter Field Guide');
}

const boundDocuments = new WeakSet<Document>();
function handleLinks(doc: Document) {
  if (boundDocuments.has(doc)) return;
  boundDocuments.add(doc);
  doc.addEventListener('click', event => {
    const element = event.target;
    if (!(element instanceof (doc.defaultView?.Element || Element))) return;
    const link = (element as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const url = new URL(link.href, doc.baseURI);
    if (url.origin === location.origin && url.pathname.endsWith('.pdf')) {
      event.preventDefault();
      void run(() => sharePdf(url));
    } else if (url.origin === location.origin && url.pathname.endsWith('field-guide.html') && link.target === '_blank') {
      event.preventDefault();
      const frame = document.querySelector<HTMLIFrameElement>('iframe[name="manualPdfFrame"]');
      if (frame) frame.src = url.href;
    } else if (url.origin !== location.origin && ['https:', 'http:'].includes(url.protocol)) {
      event.preventDefault();
      void run(() => Browser.open({ url: url.href }));
    }
  });
}

if (Capacitor.isNativePlatform()) {
  // Replace handlers only inside the native app. Hosted web controls stay intact.
  const photoButton = document.querySelector<HTMLButtonElement>('[onclick*="isoPhotoInput"]');
  const cameraButton = document.querySelector<HTMLButtonElement>('[onclick*="isoCameraInput"]');
  const shareButton = document.querySelector<HTMLButtonElement>('[onclick="isoGridSaveToPhotos()"]');
  if (photoButton) photoButton.onclick = () => void run(() => pickPhoto(CameraSource.Photos));
  if (cameraButton) cameraButton.onclick = () => void run(() => pickPhoto(CameraSource.Camera));
  if (shareButton) shareButton.onclick = () => void run(shareDrawing);
  handleLinks(document);
  const frame = document.querySelector<HTMLIFrameElement>('iframe[name="manualPdfFrame"]');
  const bindFrame = () => { if (frame?.contentDocument) handleLinks(frame.contentDocument); };
  frame?.addEventListener('load', bindFrame);
  bindFrame();

  void App.addListener('appRestoredResult', result => {
    if (result.pluginId === 'Camera' && result.methodName === 'getPhoto' && result.success) {
      void run(() => loadPhoto(result.data as Photo));
    }
  });
  void App.addListener('backButton', () => {
    // Return to the calculator before minimizing, never exit during an export.
    if (busy) return;
    const active = document.querySelector('.page.on');
    if (active?.id !== 'calc') document.querySelector<HTMLButtonElement>('.tabs button')?.click();
    else void App.minimizeApp();
  });
  void Filesystem.readdir({ path: 'exports', directory: Directory.Cache }).then(async result => {
    for (const file of result.files) {
      if (file.mtime && Date.now() - file.mtime > 24 * 60 * 60 * 1000) {
        await Filesystem.deleteFile({ path: `exports/${file.name}`, directory: Directory.Cache });
      }
    }
  }).catch(() => { /* No previous exports on a fresh installation. */ });
}
