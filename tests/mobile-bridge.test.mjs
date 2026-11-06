import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

const html = `<body><section id="calc" class="page on"></section><section id="iso" class="page"></section>
<nav class="tabs"><button>CALC</button></nav>
<button id="photo" onclick="document.getElementById('isoPhotoInput').click()">PHOTO</button>
<button id="camera" onclick="document.getElementById('isoCameraInput').click()">CAMERA</button>
<button id="share" onclick="isoGridSaveToPhotos()">SHARE</button>
<a id="external" href="https://example.com/reference">REFERENCE</a>
<a id="pdf" href="./resources/guide.pdf">PDF</a>
<iframe name="manualPdfFrame"></iframe><div id="native-message" hidden></div></body>`;
async function harness(native = true) {
  const dom = new JSDOM(html,{url:'https://localhost/',runScripts:'outside-only'});
  const w = dom.window;
  w.calls=[];w.listeners={};
  w.mocks = {
    Capacitor: {isNativePlatform:()=>native},
    App: {addListener:async(n,fn)=>{w.listeners[n]=fn},minimizeApp:async()=>w.calls.push('minimize')},
    Browser: {open:async({url})=>w.calls.push(['browser',url])},
    Camera: {getPhoto:async({source})=>{w.calls.push(['camera',source]);return {webPath:'https://localhost/photo.jpg',format:'jpeg'}}},
    CameraSource:{Photos:'PHOTOS',Camera:'CAMERA'},CameraResultType:{Uri:'uri'},
    Directory:{Cache:'CACHE'},
    Filesystem:{readdir:async()=>({files:[]}),writeFile:async(data)=>{w.calls.push(['write',data]);return {uri:'file:///cache/export'}}},
    Share:{share:async(data)=>w.calls.push(['share',data])},
  };
  w.fetch=async()=>({ok:true,blob:async()=>new w.Blob(['file'],{type:'image/jpeg'})});
  w.isoGridLoadFieldPhoto=input=>w.calls.push(['loaded',input.files[0].name]);
  w.isoGridSetStatus=text=>w.calls.push(['status',text]);
  w.isoGridBuildExportCanvas=async()=>({toBlob:fn=>fn(new w.Blob(['png'],{type:'image/png'}))});
  const output = await build({entryPoints:['src/native.ts'],bundle:true,format:'iife',write:false,
    plugins:[{name:'native-mocks',setup(b){
      b.onResolve({filter:/^@capacitor\//},args=>({path:args.path,namespace:'mock'}));
      b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const {Capacitor, App, Browser, Camera, CameraSource, CameraResultType, Directory, Filesystem, Share} = window.mocks;',loader:'js'}));
    }}]});
  w.eval(output.outputFiles[0].text);
  return {w,doc:w.document,close:()=>w.close()};
}
async function settle(check) { for(let i=0;i<100;i++){if(check())return;await new Promise(r=>setTimeout(r,5))}assert.fail('Async action did not complete'); }

test('photo selection uses native picker and feeds the existing drawing tool',async()=>{
  const h=await harness();try{
    h.doc.getElementById('photo').click();
    await settle(()=>h.w.calls.some(c=>c[0]==='loaded'));
    assert(h.w.calls.some(c=>c[0]==='camera'&&c[1]==='PHOTOS'));
    assert(h.w.calls.some(c=>c[0]==='loaded'&&c[1]==='field-photo.jpeg'));
  }finally{h.close()}
});
test('drawing export writes private cache and opens native share sheet',async()=>{
  const h=await harness();try{
    h.doc.getElementById('share').click();
    await settle(()=>h.w.calls.some(c=>c[0]==='share'));
    assert.equal(h.w.calls.find(c=>c[0]==='write')[1].directory,'CACHE');
    assert.equal(h.w.calls.find(c=>c[0]==='share')[1].files[0],'file:///cache/export');
  }finally{h.close()}
});
test('external references open native browser and bundled PDF uses share sheet',async()=>{
  const h=await harness();try{
    h.doc.getElementById('external').click();
    await settle(()=>h.w.calls.some(c=>c[0]==='browser'));
    await new Promise(r=>setTimeout(r,0));
    h.doc.getElementById('pdf').click();
    await settle(()=>h.w.calls.some(c=>c[0]==='share'));
    assert.equal(h.w.calls.find(c=>c[0]==='browser')[1],'https://example.com/reference');
  }finally{h.close()}
});
test('canceling camera leaves drawing unchanged and web does not install native handlers',async()=>{
  const h=await harness();try{
    h.w.mocks.Camera.getPhoto=async()=>{throw new Error('User cancelled photos app')};
    h.doc.getElementById('camera').click();
    await settle(()=>!h.doc.getElementById('native-message').hidden);
    assert.match(h.doc.getElementById('native-message').textContent,/Canceled/);
    assert(!h.w.calls.some(c=>c[0]==='loaded'));
  }finally{h.close()}
  const web=await harness(false);try{assert.equal(web.doc.getElementById('photo').onclick,null);assert.deepEqual(Object.keys(web.w.listeners),[])}finally{web.close()}
});
