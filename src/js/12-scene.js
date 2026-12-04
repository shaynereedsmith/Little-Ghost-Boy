/* ---------- the big Little Ghost Boy scene ----------
   Now and then after a clear, a full-screen moment: golden rays, confetti, a big bouncing Little Ghost Boy, a title
   and one line (like Meowdoku's trumpet cat). It's a treat, so it's rare: a set finale, a fast clear (fewer moves than
   most players, from the comparison server), a clean-streak milestone (every 5) or a new best clean streak (3+), and
   never within 3 zones of the last one except for a finale. When hearts run out, a cozy nap version shows first
   instead, so waiting feels gentle rather than like a punishment.
   The hero is Shayne's animated Little Ghost Boy (lgb-big.aseprite: 64x64 frames, frame 1 the resting pose, frames
   2-5 a cape flourish at 100 ms each). Cropped to the area the frames use and scaled up SCENE_SCALE times; it rests on
   frame 1 and plays the flourish now and then at random (no bounce, no shadow). The normal sprite is a fallback. */
const SCENE_SCALE=5,SCENE_FRAME_MS=100; // 5 until Shayne's double-size version arrives (then that art at 5 is the same size as now)
let sceneCrop=null,sceneTimer=0;
let lastSceneZone=-99;
const sceneEl=el('div');sceneEl.id='scene';sceneEl.setAttribute('role','dialog');
sceneEl.innerHTML=`<div class="sc-rays"></div><div class="sc-glow"></div><div class="sc-moon"></div>
  <div class="sc-stage"><div class="sc-zzz"><i>z</i><i>z</i><i>Z</i></div><canvas class="sc-hero" width="24" height="24"></canvas><div class="sc-shadow"></div></div>
  <h2 class="sc-title"></h2><p class="sc-line"></p><span class="sc-tap">Tap to continue</span>`;
document.body.appendChild(sceneEl);
// the box every frame fits in (found once from the pixels), plus a pixel of room
function sceneBox(img){
  if(sceneCrop)return sceneCrop;
  const n=Math.max(1,Math.round(img.width/64)),t=document.createElement('canvas');t.width=img.width;t.height=64;
  const x=t.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,img.width,64).data;
  let x0=64,y0=64,x1=0,y1=0;
  for(let y=0;y<64;y++)for(let px=0;px<img.width;px++)if(d[(y*img.width+px)*4+3]){const fx=px%64;x0=Math.min(x0,fx);x1=Math.max(x1,fx);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return sceneCrop={n,x:Math.max(0,x0-1),y:Math.max(0,y0-1),w:Math.min(64,x1+2)-Math.max(0,x0-1),h:Math.min(64,y1+2)-Math.max(0,y0-1)};
}
function drawSceneHero(frame=0){
  const c=sceneEl.querySelector('.sc-hero'),big=IMG.lgb_big;
  const b=big?sceneBox(big):{x:12,y:12,w:24,h:24},k=big?SCENE_SCALE:10;
  if(c.width!==b.w||c.height!==b.h){c.width=b.w;c.height=b.h;}
  c.style.width=b.w*k+'px';c.style.height=b.h*k+'px';
  sceneEl.querySelector('.sc-stage').style.cssText=`width:${b.w*k}px;height:${b.h*k}px`;
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,b.w,b.h);
  if(big)x.drawImage(big,frame*64+b.x,b.y,b.w,b.h,0,0,b.w,b.h);
  else if(IMG.lgb)x.drawImage(IMG.lgb,12,12,24,24,0,0,24,24); // frame 1 (facing down), cropped to the ghost
}
// rest on frame 1, and every 1.2–3.5 s play the flourish (frames 2..n) once
function heroCycle(on){
  clearTimeout(sceneTimer);
  if(!on||!IMG.lgb_big)return;
  const n=sceneBox(IMG.lgb_big).n;
  const play=f=>{drawSceneHero(f<n?f:0);if(f<n)sceneTimer=setTimeout(()=>play(f+1),SCENE_FRAME_MS);else wait();};
  const wait=()=>{sceneTimer=setTimeout(()=>play(1),1200+Math.random()*2300);};
  sceneTimer=setTimeout(()=>play(1),700); // the first flourish soon after it appears
}
// line: plain text, or [before, highlighted number, after]
function showScene(kind,title,line,done){
  drawSceneHero();
  sceneEl.className=kind;
  const t=sceneEl.querySelector('.sc-title');t.textContent='';
  [...title].forEach((ch,i)=>{const s=el('span');s.textContent=ch;s.style.setProperty('--i',i);t.appendChild(s);});
  const l=sceneEl.querySelector('.sc-line');l.textContent='';
  if(Array.isArray(line)){const b=el('b');b.textContent=line[1];l.append(line[0],b,line[2]);}else l.textContent=line;
  cinematic=true;void sceneEl.offsetWidth;sceneEl.classList.add('show');heroCycle(true);
  if(kind==='cheer'){Snd.play('cheer');setTimeout(burstConfetti,350);}
  else Snd.play('tip');
  const t0=performance.now();
  const close=e=>{
    if(e)e.preventDefault();
    if(performance.now()-t0<900)return; // let it land before a tap can skip it
    sceneEl.removeEventListener('pointerdown',close);removeEventListener('keydown',key,true);
    sceneEl.classList.remove('show');cinematic=false;Snd.play('click');heroCycle(false);
    setTimeout(done,250);
  };
  const key=e=>{e.preventDefault();e.stopImmediatePropagation();close();};
  sceneEl.addEventListener('pointerdown',close);addEventListener('keydown',key,true);
}
// after a clear: is this one worth the big scene? Returns [title, line] or null
function sceneForClear(){
  if(S.practice)return null;
  const z=S.zone,finale=stageOf(z)===SET_LEN;
  if(!finale&&z-lastSceneZone<3)return null;
  let s=null;
  if(finale)s=[`Set ${setOf(z)} done!`,`Every stage of set ${setOf(z)} cleared. You’re amazing!`];
  else if(S.movesPct>=80)s=['Speedy!',['Fewer moves than ',S.movesPct+'%',' of players!']];
  else if(!S.hit&&M.clean>=5&&M.clean%5===0)s=['Clean streak!',['',M.clean+' zones',' in a row without getting caught!']];
  else if(S.newBest)s=['New best!',['',M.clean+' zones',' in a row without getting caught!']];
  if(s)lastSceneZone=z;
  return s;
}
