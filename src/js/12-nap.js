/* ---------- the illustrated nap scene ----------
   Shayne's art/scenes/nap.aseprite, exported with --layer-rows to assets/img/nap_layers.png: one 112x120 row per
   layer (NAP_LAYERS order, hidden ones included). Drawn into a canvas the panel's size in art pixels, at a whole
   scale k wide enough to cover the width (the sides crop evenly). Taller panels stretch the scene upward:
   - sky: its top bands stay at the top, its plain colour fills down;
   - stars: twinkling pixels drawn between the sky and the clouds;
   - moon: keeps its distance from the top;
   - clouds: their tops sit at the same fraction of the height as in the art (their bottom colour fills down),
     and they scroll sideways and wrap, the close ones faster;
   - ground_far, ground, mushroom, lgb, cape: pinned to the bottom. */
const NAP_LAYERS=['sky','moon','clouds_far','clouds_close','ground_far','ground','mushroom','lgb','cape'];
const NAP_W=112,NAP_H=120,NAP_SKY_BANDS=30;
const NAP_CLOUD_SPEED={clouds_far:0.5,clouds_close:1}; // art pixels per second
let napK=4,napCW=NAP_W,napCH=NAP_H,napStars=[],napRaf=0,napLast=0;
const napInfo={}; // per layer: its bounding box in the art (null when empty)
function napLayerBox(i){
  if(napInfo[i]!==undefined)return napInfo[i];
  const c=document.createElement('canvas');c.width=NAP_W;c.height=NAP_H;const x=c.getContext('2d');
  x.drawImage(IMG.nap_layers,0,i*NAP_H,NAP_W,NAP_H,0,0,NAP_W,NAP_H);
  const d=x.getImageData(0,0,NAP_W,NAP_H).data;let x0=NAP_W,y0=NAP_H,x1=-1,y1=-1;
  for(let y=0;y<NAP_H;y++)for(let xx=0;xx<NAP_W;xx++)if(d[(y*NAP_W+xx)*4+3]){x0=Math.min(x0,xx);x1=Math.max(x1,xx);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return napInfo[i]=x1<0?null:{x0,y0,x1,y1};
}
function napLayout(w,h){
  napK=Math.max(3,Math.ceil(w/NAP_W));napCW=Math.min(NAP_W,Math.ceil(w/napK));napCH=Math.ceil(h/napK);
  const sc=napEl.querySelector('.nap-scene'),cv=sc.querySelector('canvas');
  cv.width=napCW;cv.height=napCH;Object.assign(sc.style,{width:napCW*napK+'px',height:napCH*napK+'px'});
  // stars: a fixed scatter over the sky (the clouds and ground hide the low ones), clear of the moon
  let seed=11;const r=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  const moon=napLayerBox(1),ox=(NAP_W-napCW)/2|0;napStars=[];
  const n=Math.round(napCW*napCH/110);
  for(let i=0;i<n;i++){
    const x=Math.floor(r()*napCW),y=Math.floor(r()*napCH*0.7);
    if(moon&&x+ox>=moon.x0-3&&x+ox<=moon.x1+3&&y>=moon.y0-3&&y<=moon.y1+3)continue;
    napStars.push({x,y,phase:r()*Math.PI*2,speed:0.6+r()*1.8,big:r()<0.08,warm:r()<0.3});
  }
  // the words start below the moon
  napEl.style.paddingTop=moon?((moon.y1+5)*napK)+'px':'';
  // the z's float just above Little Ghost Boy's head
  const lg=napLayerBox(7);
  if(lg){const z=sc.querySelector('.nap-zzz');z.style.left=((lg.x1-2-ox)*napK)+'px';z.style.top=((napCH-NAP_H+lg.y0-4)*napK)+'px';}
}
function napDraw(){
  const cv=napEl.querySelector('.nap-scene canvas'),x=cv.getContext('2d'),img=IMG.nap_layers;
  const W=napCW,H=napCH,ox=(NAP_W-W)/2|0,t=performance.now()/1000,bottom=H-NAP_H;
  x.imageSmoothingEnabled=false;x.clearRect(0,0,W,H);
  const row=name=>NAP_LAYERS.indexOf(name);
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
  // clouds: tops at the art's fraction of the height, scrolling and wrapping, bottom colour filled down
  for(const name of ['clouds_far','clouds_close']){
    const i=row(name),box=napLayerBox(i);if(!box)continue;
    const top=Math.round(box.y0*H/NAP_H),dy=top-box.y0,off=Math.floor(t*NAP_CLOUD_SPEED[name])%NAP_W;
    for(const sx of [-off,NAP_W-off]){
      x.drawImage(img,0,i*NAP_H,NAP_W,NAP_H,sx-ox,dy,NAP_W,NAP_H);
      x.drawImage(img,0,i*NAP_H+box.y1,NAP_W,1,sx-ox,dy+box.y1+1,NAP_W,Math.max(0,H-(dy+box.y1+1)));
    }
  }
  // the ground and everything on it: pinned to the bottom
  for(const name of ['ground_far','ground','mushroom','lgb','cape'])x.drawImage(img,ox,row(name)*NAP_H,W,NAP_H,0,bottom,W,NAP_H);
}
function napLoop(now){
  if(!napOpen()||!IMG.nap_layers){napRaf=0;return;}
  if(now-napLast>=66){napLast=now;napDraw();} // about 15 frames a second is plenty for pixel art
  napRaf=requestAnimationFrame(napLoop);
}

/* ---------- nap time: out of hearts ----------
   While the hearts are empty, the play area (from the board down to the controls) is covered by a cozy night
   scene: Little Ghost Boy dozing, when the next heart arrives, and the ways to get one (a heart ad). The top bar
   stays usable (spirits/shop, hearts, daily board, pause), and their cards open above it. As soon as a heart
   arrives the nap ends and the Caught card offers Keep going. showCaught() is the way in (after the last heart
   goes, on Continue at launch, and after any card closes). */
const napEl=el('div');napEl.id='nap';napEl.setAttribute('role','region');napEl.setAttribute('aria-label','Out of hearts');
napEl.innerHTML=`<div class="nap-scene"><canvas></canvas><div class="nap-zzz"><i>z</i><i>z</i><i>Z</i></div></div><div class="nap-stars"></div><div class="nap-moon"></div>
  <div class="nap-stage"><div class="nap-zzz"><i>z</i><i>z</i><i>Z</i></div><canvas class="nap-hero" width="64" height="64"></canvas></div>
  <h2 class="nap-title">Nap time</h2><p class="nap-line">Little Ghost Boy is resting while your hearts refill. Your zone, skills and spirits are safe.</p>
  <p class="nap-timer"></p><div class="nap-actions"></div>`;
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
  tickHearts();
  if(M.hearts>0){hideNap();return showCaught();}
  if(!napOpen()){
    Notify.ask();napAds=-1;napEl.classList.add('show');Snd.play('tip');Snd.sleep(true);
    if(IMG.lgb_big){if(!napPlayer)napPlayer=lgbPlayer(napEl.querySelector('.nap-hero'));napPlayer.idle();}
  }
  placeNap();napRefresh();
  if(IMG.nap_layers&&!napRaf)napRaf=requestAnimationFrame(napLoop);
  clearInterval(napTick);napTick=setInterval(napRefresh,1000);
}
function hideNap(){
  if(!napOpen())return;
  napEl.classList.remove('show');clearInterval(napTick);if(napPlayer)napPlayer.stop();Snd.sleep(false);
}
function napRefresh(){
  tickHearts();updHud();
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
