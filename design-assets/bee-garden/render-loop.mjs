import { spawn } from 'node:child_process';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';

const profile = resolve(`.taste-skill/chrome-cards-check-${process.pid}-${Date.now()}`);
mkdirSync(profile, { recursive: true });
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const child = spawn(chrome, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const pause = ms => new Promise(r => setTimeout(r, ms));
let ws;
try {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let n = 0; !existsSync(portFile) && n < 100; n++) await pause(100);
  const port = Number(readFileSync(portFile, 'utf8').split('\n')[0]);
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let sequence = 0;
  const pending = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.reject(m.error) : p.resolve(m.result); } });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, {resolve, reject}); ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})})); });
  const { targetId } = await send('Target.createTarget', {url: 'about:blank'});
  const { sessionId } = await send('Target.attachToTarget', {targetId, flatten: true});
  const call = (method, params) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await call('Page.enable');
  await call('Emulation.setFocusEmulationEnabled', {enabled: true});
  await call('Page.bringToFront');


  const poster=readFileSync('apps/storefront/public/brand/pollinator-garden-poster.webp').toString('base64');
  await call('Emulation.setDeviceMetricsOverride',{width:1280,height:854,deviceScaleFactor:1,mobile:false});
  const render=async function(poster) {
    document.body.style.margin='0';
    const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=854;document.body.append(canvas);
    const ctx=canvas.getContext('2d',{alpha:false});
    const image=new Image();image.src='data:image/webp;base64,'+poster;await image.decode();
    const fps=24,duration=14,total=fps*duration;
    function cubic(p0,p1,p2,p3,t){const k=1-t;return {x:k*k*k*p0.x+3*k*k*t*p1.x+3*k*t*t*p2.x+t*t*t*p3.x,y:k*k*k*p0.y+3*k*k*t*p1.y+3*k*t*t*p2.y+t*t*t*p3.y};}
    const hive={x:1420,y:747},lavender={x:1059,y:715},thyme={x:412,y:675};
    function location(phase){
      let p0,p1,p2,p3,u;
      if(phase<.22){p0=hive;p1={x:1440,y:580};p2={x:1150,y:500};p3=lavender;u=phase/.22;}
      else if(phase<.34)return {...lavender,angle:1.3,feeding:true};
      else if(phase<.56){p0=lavender;p1={x:920,y:500};p2={x:600,y:520};p3=thyme;u=(phase-.34)/.22;}
      else if(phase<.7)return {...thyme,angle:1.1,feeding:true};
      else{p0=thyme;p1={x:800,y:500};p2={x:1400,y:914};p3=hive;u=(phase-.7)/.3;}
      const eased=(1-Math.cos(Math.PI*u))/2;
      const p=cubic(p0,p1,p2,p3,eased),next=cubic(p0,p1,p2,p3,Math.min(1,eased+.001)),prev=cubic(p0,p1,p2,p3,Math.max(0,eased-.001));
      return {...p,angle:Math.atan2(next.y-prev.y,next.x-prev.x),feeding:false};
    }
    function bee(phase,time,scale){
      const p=location(phase),hover=p.feeding?Math.sin(time*8)*1.4:Math.sin(time*11)*1.2;
      ctx.save();ctx.translate(p.x,p.y+hover);ctx.rotate(p.angle);ctx.scale(scale,scale);
      ctx.strokeStyle='#615c40';ctx.lineWidth=.85;ctx.lineCap='round';
      // Translucent veined wings: anatomical shape, without cartoon faces.
      const flap=.6+.4*Math.sin(time*2*Math.PI*7);
      for(const sign of [-1,1]){
        ctx.save();ctx.scale(1,sign);ctx.beginPath();ctx.ellipse(-2,-9,14,6+flap*3,-.45,0,Math.PI*2);ctx.fillStyle='rgba(248,248,240,.82)';ctx.fill();ctx.stroke();
        ctx.beginPath();ctx.moveTo(5,-4);ctx.quadraticCurveTo(-4,-11,-13,-11);ctx.moveTo(-2,-7);ctx.lineTo(-7,-15);ctx.strokeStyle='rgba(113,134,117,.6)';ctx.lineWidth=.5;ctx.stroke();ctx.restore();
      }
      ctx.fillStyle='#bda270';ctx.beginPath();ctx.ellipse(-8,0,12,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.save();ctx.beginPath();ctx.ellipse(-8,0,12,6,0,0,Math.PI*2);ctx.clip();ctx.strokeStyle='#66573d';ctx.lineWidth=3;
      for(const x of [-14,-7,0]){ctx.beginPath();ctx.moveTo(x,-7);ctx.quadraticCurveTo(x+2,0,x,7);ctx.stroke();}ctx.restore();
      ctx.fillStyle='#827653';ctx.beginPath();ctx.ellipse(5,0,7,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#5f5d43';ctx.beginPath();ctx.ellipse(14,0,4.6,4.3,0,0,Math.PI*2);ctx.fill();
      ctx.lineWidth=.8;ctx.strokeStyle='#5f5d43';ctx.beginPath();ctx.moveTo(17,-2);ctx.quadraticCurveTo(22,-7,23,-5);ctx.moveTo(17,2);ctx.quadraticCurveTo(23,7,24,5);
      for(const sign of [-1,1]){ctx.moveTo(5,sign*4);ctx.lineTo(0,sign*10);ctx.lineTo(-4,sign*11);ctx.moveTo(1,sign*4);ctx.lineTo(-6,sign*9);}
      if(p.feeding){ctx.moveTo(18,0);ctx.lineTo(24,1);}ctx.stroke();ctx.restore();
    }
    function frame(index){const time=index/fps;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(image,0,0,1280,854);ctx.save();ctx.scale(1280/1536,854/1024);bee((time/duration)%1,time,1.25);bee((time/duration+.48)%1,time+.7,1.0);ctx.restore();}
    frame(0);
    const stream=canvas.captureStream(fps);
    const mime='video/mp4';
    if(!MediaRecorder.isTypeSupported(mime))throw new Error('MP4 encoder is unavailable');
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2400000});
    const chunks=[];
    const stopped=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=resolve;recorder.onerror=e=>reject(new Error('Recording failed'));});
    recorder.start();
    await new Promise(resolve=>{let index=0;const timer=setInterval(()=>{frame(index++);if(index>=total){clearInterval(timer);resolve();}},1000/fps);});
    recorder.stop();await stopped;stream.getTracks().forEach(track=>track.stop());
    const blob=new Blob(chunks,{type:mime});
    return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve({data:reader.result.split(',')[1],bytes:blob.size,frames:total,fps,duration,mime});reader.readAsDataURL(blob);});
  };
  console.log('Rendering bee garden loop with the browser MP4 encoder…');
  const result=await evaluate(`(${render.toString()})(${JSON.stringify(poster)})`);
  writeFileSync('apps/storefront/public/brand/pollinator-garden-loop.mp4',Buffer.from(result.data,'base64'));
  console.log(JSON.stringify({file:'public/brand/pollinator-garden-loop.mp4',bytes:result.bytes,frames:result.frames,fps:result.fps,duration:result.duration,mime:result.mime}));
}finally{ws?.close();child.kill();}
