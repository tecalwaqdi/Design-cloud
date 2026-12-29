const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path'),fs=require('fs');
const FPS=30,OUT=process.argv[2]||'video.mp4',ONLY=process.argv[3];const {execFileSync}=require('child_process');
if(fs.existsSync(path.join(__dirname,'clips')))for(const f of fs.readdirSync(path.join(__dirname,'clips'))){const n=f.replace('.mp4',''),d=path.join(__dirname,'_frames',n);if(fs.existsSync(d))continue;fs.mkdirSync(d,{recursive:true});
 execFileSync('ffmpeg',['-v','error','-i',path.join(__dirname,'clips',f),'-q:v','2',path.join(d,'%03d.jpg')]);}
const settle=async p=>{if(await p.evaluate(()=>{const c=window._chg;window._chg=0;return c}))await p.waitForTimeout(400);return settle0(p)};const settle0=p=>p.evaluate(()=>Promise.all([...document.images].filter(i=>i.src&&i.offsetParent!==null||i.closest('.sc')&&i.src).map(i=>i.complete&&i.naturalWidth?0:i.decode().catch(()=>0)))).then(()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+path.resolve(__dirname,process.env.HTML||"reel.html"));await p.evaluate(()=>document.fonts.ready);
await p.waitForFunction(()=>[...document.images].every(i=>i.complete));
const total=await p.evaluate(()=>TOTAL);fs.writeFileSync(path.join(__dirname,'sfx.json'),JSON.stringify(await p.evaluate(()=>SFX)));fs.writeFileSync(path.join(__dirname,'vo.json'),JSON.stringify(await p.evaluate(()=>window.VO||[])));
if(ONLY){for(const t of ONLY.split(',')){await p.evaluate(t=>render(t),+t);await settle(p);await p.screenshot({path:path.join(__dirname,'_f'+t+'.jpg'),type:'jpeg',quality:80});}await b.close();return}
const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(FPS),'-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',OUT]);
const N=Math.round(total*FPS);for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);await settle(p);const buf=await p.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('frames',N)})();
