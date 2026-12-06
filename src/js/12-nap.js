/* ---------- the illustrated nap scene ----------
   Shayne's art/scenes/nap.aseprite, exported with --layer-rows to assets/img/nap_layers.png: one 112x120 row per
   layer (NAP_LAYERS order, hidden ones included). Drawn into a canvas covering the whole panel, in art pixels, at a
   whole scale k wide enough to cover the width (the sides crop evenly):
   - the scene (clouds, ground, mushroom, Little Ghost Boy) is placed so he sits in the middle of the panel, nudged
     up if the words, button and banner below would crowd him; below the art the ground's colour fills down;
   - sky: its top bands at the top, its plain colour filling down; stars twinkle between the sky and the clouds;
   - moon: keeps its distance from the top, with "Nap time" beside it;
   - clouds scroll sideways and wrap (NAP_CLOUD_SPEED), the close ones faster.
   Tapping him (napTap) shakes him and takes a second off the heart timer; tapping it to zero wakes him (napWake):
   he stands up with the splash screen's cape flap, does the victory slash, and the cut takes you back to the game. */
const NAP_LAYERS=['sky','moon','clouds_far','clouds_close','ground_far','ground','mushroom','lgb','cape']; // rows past the sheet's end (cape in the current file) are skipped
const NAP_W=112,NAP_H=120,NAP_SKY_BANDS=30;
const NAP_CLOUD_SPEED={clouds_far:0.5,clouds_close:1}; // art pixels per second
const NAP_LGB_DX=0;             // nudge Little Ghost Boy sideways (art px) if the art ever needs it
const NAP_WAKE_FLIP=true;       // wake-up stand and slash mirrored left-right (Shayne is trying it out)
const NAP_FIREFLIES=8;          // drifting, blinking fireflies over the hill (drawn in code)
const NAP_TAP_MS=1000;          // what each tap takes off the heart timer
const NAP_AD_PREVIEW=true;      // a grey stand-in for a banner ad under the button, to judge the layout
let napS=4,napFlies=[],napTapped=false,napK=4,napCW=NAP_W,napCH=NAP_H,napSY=0,napStars=[],napRaf=0,napLast=0,napShakeT=-1e9,napWaking=false,napSaveT=0;
const napInfo={}; // per layer: its bounding box in the art (null when empty)
function napLayerBox(i){
  if(napInfo[i]!==undefined)return napInfo[i];
  const c=document.createElement('canvas');c.width=NAP_W;c.height=NAP_H;const x=c.getContext('2d');
  x.drawImage(IMG.nap_layers,0,i*NAP_H,NAP_W,NAP_H,0,0,NAP_W,NAP_H);
  const d=x.getImageData(0,0,NAP_W,NAP_H).data;let x0=NAP_W,y0=NAP_H,x1=-1,y1=-1;
  for(let y=0;y<NAP_H;y++)for(let xx=0;xx<NAP_W;xx++)if(d[(y*NAP_W+xx)*4+3]){x0=Math.min(x0,xx);x1=Math.max(x1,xx);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return napInfo[i]=x1<0?null:{x0,y0,x1,y1};
}
const napOX=()=>(NAP_W-napCW)/2|0;
// his box in the art, with the nudge
function napLg(){const b=napLayerBox(7)||{x0:50,y0:70,x1:66,y1:92};return {x0:b.x0+NAP_LGB_DX,x1:b.x1+NAP_LGB_DX,y0:b.y0,y1:b.y1};}
function napLayout(w,h){
  napK=Math.max(3,Math.ceil(w/NAP_W));napCW=Math.min(NAP_W,Math.ceil(w/napK));napCH=Math.ceil(h/napK);
  const sc=napEl.querySelector('.nap-scene'),cv=sc.querySelector('canvas'),k=napK,ox=napOX();
  napS=k*Math.max(1,Math.round(devicePixelRatio||1)); // canvas pixels per art pixel: device resolution, so things can glide
  cv.width=napCW*napS;cv.height=napCH*napS;Object.assign(sc.style,{width:napCW*k+'px',height:napCH*k+'px'});
  napEl.querySelector('.nap-ad').hidden=!NAP_AD_PREVIEW;
  // him in the middle, unless the words, button and banner underneath need the room
  const lg=napLg(),below=napEl.querySelector('.nap-bottom').offsetHeight;
  const mid=Math.round(napCH/2-(lg.y0+lg.y1)/2),room=Math.floor((h-below-10)/k)-lg.y1;
  napSY=Math.min(mid,room);
  // the title beside the moon
  const moon=napLayerBox(1),t=napEl.querySelector('.nap-title');
  // centred across the screen, level with the moon; only if it would run into the moon does it shift left of it
  if(moon){
    t.style.top=(((moon.y0+moon.y1)/2)*k-t.offsetHeight/2)+'px';
    const pw=napEl.clientWidth,tw=t.offsetWidth,moonLeft=(moon.x0-ox)*k-(napCW*k-pw)/2;
    t.style.left=Math.max(4,Math.min((pw-tw)/2,moonLeft-6-tw))+'px';t.style.right='auto';
  }
  // stars: a fixed scatter over the sky above the clouds, clear of the moon
  let seed=11;const r=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  napStars=[];const skyH=Math.max(10,napSY+62),n=Math.round(napCW*skyH/80);
  for(let i=0;i<n;i++){
    const x=Math.floor(r()*napCW),y=Math.floor(r()*skyH);
    if(moon&&x+ox>=moon.x0-3&&x+ox<=moon.x1+3&&y>=moon.y0-3&&y<=moon.y1+3)continue;
    napStars.push({x,y,phase:r()*Math.PI*2,speed:0.6+r()*1.8,big:r()<0.08,warm:r()<0.3});
  }
  // the z's above his head, and the tap target over him
  const z=sc.querySelector('.nap-zzz');z.style.left=((lg.x1-3-ox)*k)+'px';z.style.top=((napSY+lg.y0-3)*k)+'px';
  Object.assign(sc.querySelector('.nap-tap').style,{left:((lg.x0-ox-5)*k)+'px',top:((napSY+lg.y0-6)*k)+'px',
    width:((lg.x1-lg.x0+11)*k)+'px',height:((lg.y1-lg.y0+10)*k)+'px'});
  // fireflies: each drifts around its own spot low over the hill and blinks; some behind the mushroom, some in front
  napFlies=[];
  for(let i=0;i<NAP_FIREFLIES;i++)napFlies.push({x:4+r()*(napCW-8),y:Math.min(napCH-4,napSY+76+r()*38),ax:5+r()*10,ay:2+r()*4,
    fx:0.08+r()*0.15,fy:0.2+r()*0.3,px:r()*7,py:r()*7,bs:0.5+r()*0.9,bp:r()*7,front:i%2===0});
}
function napDraw(){
  const cv=napEl.querySelector('.nap-scene canvas'),x=cv.getContext('2d'),img=IMG.nap_layers;
  const W=napCW,H=napCH,ox=napOX(),now=performance.now(),t=now/1000,sy=napSY;
  const row=name=>NAP_LAYERS.indexOf(name),layer=(name,dx=0)=>{const r=row(name);if(r>=0&&(r+1)*NAP_H<=img.height)x.drawImage(img,ox,r*NAP_H,W,NAP_H,dx,sy,W,NAP_H);};
  x.setTransform(napS,0,0,napS,0,0);x.imageSmoothingEnabled=false;x.clearRect(0,0,W,H); // drawn in art pixels
  // sky
  x.drawImage(img,ox,0,W,NAP_SKY_BANDS,0,0,W,NAP_SKY_BANDS);
  x.drawImage(img,ox,NAP_H-1,W,1,0,NAP_SKY_BANDS,W,Math.max(0,H-NAP_SKY_BANDS));
  // stars
  for(const s of napStars){
    const b=0.5+0.5*Math.sin(t*s.speed+s.phase);if(b<0.25)continue;
    x.globalAlpha=Math.min(0.85,b);x.fillStyle=s.warm?'#fff3c4':'#e8fbff';x.fillRect(s.x,s.y,1,1);
    if(s.big&&b>0.7){x.globalAlpha=(b-0.7)*2;x.fillRect(s.x-1,s.y,3,1);x.fillRect(s.x,s.y-1,1,3);}
  }
  x.globalAlpha=1;
  // moon: same distance from the top as in the art
  x.drawImage(img,ox,row('moon')*NAP_H,W,NAP_H,0,0,W,NAP_H);
  // clouds: scrolling and wrapping, their bottom colour filled down
  for(const name of ['clouds_far','clouds_close']){
    const i=row(name),box=napLayerBox(i);if(!box)continue;
    const off=(Math.floor(t*NAP_CLOUD_SPEED[name]*napS)/napS)%NAP_W; // in canvas-pixel steps: a smooth glide
    for(const sx of [-off,NAP_W-off]){
      x.drawImage(img,0,i*NAP_H,NAP_W,NAP_H,sx-ox,sy,NAP_W,NAP_H);
      x.drawImage(img,0,i*NAP_H+box.y1,NAP_W,1,sx-ox,sy+box.y1+1,NAP_W,Math.max(0,H-(sy+box.y1+1)));
    }
  }
  layer('ground_far');layer('ground');
  // below the art, the ground's own colour
  x.drawImage(img,ox,row('ground')*NAP_H+NAP_H-1,W,1,0,sy+NAP_H,W,Math.max(0,H-sy-NAP_H));
  napFireflies(x,t,false);
  layer('mushroom');
  // Little Ghost Boy (shaking for a moment after a tap), until he wakes and the big animation takes over
  if(!napWaking){const st=(now-napShakeT)/45|0,dx=st<6?[1,-1,1,-1,1,0][st]:0;layer('lgb',dx+NAP_LGB_DX);layer('cape',dx+NAP_LGB_DX);}
  napFireflies(x,t,true);
}
function napFireflies(x,t,front){
  for(const f of napFlies){
    if(f.front!==front)continue;
    const b=Math.sin(t*f.bs+f.bp),a=b>0.1?Math.min(1,(b-0.1)/0.5):0;if(!a)continue;
    const px=f.x+f.ax*Math.sin(t*f.fx*6.283+f.px),py=f.y+f.ay*Math.sin(t*f.fy*6.283+f.py);
    x.fillStyle='#d9ff7a';x.globalAlpha=a*0.22;x.fillRect(px-1,py-1,3,3);
    x.fillStyle='#f6ffc2';x.globalAlpha=a;x.fillRect(px,py,1,1);
  }
  x.globalAlpha=1;
}
function napLoop(now){
  if(!napOpen()||!IMG.nap_layers){napRaf=0;return;}
  if(now-napLast>=33||now-napShakeT<400){napLast=now;napDraw();} // ~30 frames a second, for the gliding clouds and fireflies
  napRaf=requestAnimationFrame(napLoop);
}
// a tap on him: a shake, a second off the timer, a "-1s" that floats up to the timer
function napTap(e){
  e.preventDefault();
  if(napWaking||!napOpen()||overlayOpen)return;
  napShakeT=performance.now();napTapped=true;
  M.heartTs-=NAP_TAP_MS;
  clearTimeout(napSaveT);napSaveT=setTimeout(saveMeta,600);
  Snd.play('tick',1+Math.random()*0.15);
  const sc=napEl.querySelector('.nap-scene'),r=sc.getBoundingClientRect(),f=el('div','nap-minus');f.textContent='−1s';
  f.style.left=(e.clientX-r.left)+'px';f.style.top=(e.clientY-r.top-10)+'px';sc.appendChild(f);setTimeout(()=>f.remove(),900);
  const tb=napEl.querySelector('.nap-timer b');if(tb){tb.classList.remove('bump');void tb.offsetWidth;tb.classList.add('bump');}
  tickHearts();
  if(M.hearts>0){saveMeta();napWake();}else napRefresh();
}
// tapped awake: stand up with the cape flapping, slash, and cut back to the game
function napWake(){
  napWaking=true;updHud();
  const t=napEl.querySelector('.nap-timer');t.textContent='';const b=el('b');b.textContent='Heart ready!';t.appendChild(b);
  napEl.querySelector('.nap-actions').style.visibility='hidden';
  Snd.play('heart');
  const sc=napEl.querySelector('.nap-scene'),k=napK,ox=napOX(),lg=napLg();
  sc.querySelector('.nap-zzz').style.display='none';
  const hero=sc.querySelector('.nap-up');
  // the big animation's figure stands on row 48 of its 64x64 frame, centred on column 31
  // (mirrored, column 31 lands on column 32)
  Object.assign(hero.style,{display:'block',width:64*k+'px',height:64*k+'px',transform:NAP_WAKE_FLIP?'scaleX(-1)':'',
    left:(((lg.x0+lg.x1)/2-(NAP_WAKE_FLIP?32:31)-ox)*k)+'px',top:((napSY+lg.y1-48)*k)+'px'});
  const pl=lgbPlayer(hero);pl.idle();napDraw();
  setTimeout(()=>{pl.victory(()=>lgbCut(lgbCutX(hero,NAP_WAKE_FLIP),()=>{pl.stop();hero.style.display='none';napWaking=false;hideNap();respawn();}));},1100);
}
/* ---------- nap time: out of hearts ----------
   While the hearts are empty, the play area (from the board down to the controls) is covered by a cozy night
   scene: Little Ghost Boy dozing, when the next heart arrives, and the ways to get one (a heart ad). The top bar
   stays usable (spirits/shop, hearts, daily board, pause), and their cards open above it. As soon as a heart
   arrives the nap ends and the Caught card offers Keep going. showCaught() is the way in (after the last heart
   goes, on Continue at launch, and after any card closes). */
const napEl=el('div');napEl.id='nap';napEl.setAttribute('role','region');napEl.setAttribute('aria-label','Out of hearts');
napEl.innerHTML=`<div class="nap-scene"><canvas></canvas><div class="nap-zzz"><i>z</i><i>z</i><i>Z</i></div>
    <canvas class="nap-up" width="64" height="64"></canvas><button class="nap-tap" aria-label="Poke Little Ghost Boy to wake him sooner"></button></div>
  <div class="nap-stars"></div><div class="nap-moon"></div>
  <div class="nap-stage"><div class="nap-zzz"><i>z</i><i>z</i><i>Z</i></div><canvas class="nap-hero" width="64" height="64"></canvas></div>
  <h2 class="nap-title">Nap time</h2>
  <div class="nap-bottom"><p class="nap-line">Little Ghost Boy is resting while your hearts refill. Poke him to wake him sooner!</p>
    <p class="nap-timer"></p><div class="nap-actions"></div><div class="nap-ad" hidden>Banner ad (preview)</div></div>`;
document.body.appendChild(napEl);
let napPlayer=null,napTick=0,napAds=-1;
const napOpen=()=>napEl.classList.contains('show');
function placeNap(){
  const a=$('app').getBoundingClientRect(),top=Math.max(0,$('stage').getBoundingClientRect().top);
  Object.assign(napEl.style,{top:top+'px',left:a.left+'px',width:a.width+'px'});
  if(IMG.nap_layers){napEl.classList.add('scened');napLayout(a.width,innerHeight-top);napDraw();return;}
  const h=innerHeight-top,c=napEl.querySelector('.nap-hero');
  const k=Math.max(2,Math.min(5,Math.floor((a.width-16)/64),Math.floor((h-250)/34)));
  c.style.width=c.style.height=64*k+'px';
  napEl.querySelector('.nap-stage').style.margin=`${-18*k}px 0 ${-14*k}px`; // the frame has room for his slashes: trim it
}
function showNap(){
  if(napTest&&!napTest.started){napTest.started=true;M.hearts=0;M.heartTs=Date.now()-HEART_MS+20000;} // ?try=nap: 20 s to go
  tickHearts();
  if(M.hearts>0){if(napOpen()&&IMG.nap_layers){if(!napWaking)napWake();return;}hideNap();return showCaught();} // (a heart from the ad wakes him too)
  if(!napOpen()){
    Notify.ask();napAds=-1;napTapped=false;napEl.classList.add('show');Snd.play('tip');Snd.sleep(true);
    if(IMG.lgb_big){if(!napPlayer)napPlayer=lgbPlayer(napEl.querySelector('.nap-hero'));napPlayer.idle();}
  }
  napRefresh();placeNap();
  if(IMG.nap_layers&&!napRaf)napRaf=requestAnimationFrame(napLoop);
  clearInterval(napTick);napTick=setInterval(napRefresh,1000);
}
function hideNap(){
  if(!napOpen())return;
  napEl.classList.remove('show');clearInterval(napTick);
  if(napTest){M.hearts=napTest.hearts;M.heartTs=napTest.heartTs;napTest=null;updHud();} /* the test is over: the real hearts are back */
  napEl.querySelector('.nap-actions').style.visibility='';
  napEl.querySelector('.nap-scene .nap-zzz').style.display='';if(napPlayer)napPlayer.stop();Snd.sleep(false);
}
function napRefresh(){
  tickHearts();updHud();
  if(napWaking)return;
  // a heart arrived (poked down, or the timer ran out on its own): he wakes up, slashes and cuts back to the game
  // (with a card open over the nap, that waits until it closes: showCaught does it then)
  if(M.hearts>0&&IMG.nap_layers){if(!overlayOpen){saveMeta();napWake();}return;}
  if(M.hearts>0){hideNap();if(!overlayOpen&&S&&S.mode==='caught')showCaught();return;}
  const t=napEl.querySelector('.nap-timer');t.textContent='Next heart in ';
  const b=el('b');b.textContent=fmt(nextHeartMs());t.appendChild(b);
  const left=heartAdsLeft();if(left===napAds)return;
  napAds=left; // the buttons only change when the day's heart ads do
  const box=napEl.querySelector('.nap-actions');box.innerHTML='';
  const ad=heartAdButton(showNap);
  if(ad){const e=el('button','pxbtn btn primary');e.textContent=ad.label;e.onclick=()=>{Snd.play('click');ad.fn();};box.appendChild(e);}
  else{const p=el('p','nap-note');p.textContent='You’ve watched all of today’s heart ads. They come back tomorrow, and your hearts keep refilling until then.';box.appendChild(p);}
}
addEventListener('resize',()=>{if(napOpen())placeNap();});
napEl.querySelector('.nap-tap').addEventListener('pointerdown',napTap);
