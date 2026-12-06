/* ---------- the illustrated splash scene (title and practice start) ----------
   Shayne's art/scenes/splash.aseprite, exported with --layer-rows to assets/img/splash_layers.png (one 112x120 row
   per layer, SPLASH_LAYERS order). Drawn behind the splash card at a whole scale k covering the width (the sides crop
   evenly), placed so the path at SPLASH_FEET_Y sits under the animated Little Ghost Boy, who stays centred on the
   screen. Above the art the sky's top colour fills up, below it the ground's bottom row fills down. The clouds drift
   right and wrap (SPLASH_CLOUD_SPEED), the lower layer faster; the sky's bands drift left (SPLASH_SKY_SPEED). The title graphic (label layer) sits at the top on the main title screen (the text title elsewhere), the words and buttons at
   the bottom on a dark band. Same drawing approach as the nap scene (12-nap.js). */
const SPLASH_LAYERS=['sky','sun','clouds1','clouds2','background_rocks','background','bushes','ground','label'];
const SPLASH_HERO_MATCH=true; // Little Ghost Boy drawn at the scene's pixel size (off: his own bigger 6x)
const SPLASH_LABEL_TOP=4; // the title graphic (label layer) sits this many art px from the top of the screen
const SPLASH_W=112,SPLASH_H=120,SPLASH_FEET_Y=90;
const SPLASH_CLOUD_SPEED={clouds1:0.4,clouds2:0.8}; // art pixels per second, to the right
const SPLASH_SKY_SPEED=0.2;                         // the sky's bands drift the other way, to the left
const splashCv=document.createElement('canvas');splashCv.id='splash-bg';overlay.insertBefore(splashCv,overlay.firstChild);
let splashK=4,splashS=4,splashCW=SPLASH_W,splashCH=SPLASH_H,splashSY=0,splashRaf=0,splashLast=0;
const splashOn=()=>overlay.classList.contains('scened');
let splashLabel=false; // the drawn title replaces the text title (main title screen only: practice and tests keep text)
function splashScene(on){
  on=!!(on&&IMG.splash_layers);
  overlay.classList.toggle('scened',on);
  const lr=SPLASH_LAYERS.indexOf('label');
  splashLabel=on&&ovTitle.textContent==='Little Ghost Boy'&&(lr+1)*SPLASH_H<=IMG.splash_layers.height;
  overlay.classList.toggle('labelled',splashLabel);
  if(!on){hero.style.removeProperty('--hs');if(splashRaf)cancelAnimationFrame(splashRaf);splashRaf=0;return;}
  splashLayout();splashDraw();
  if(!splashRaf)splashRaf=requestAnimationFrame(splashLoop);
}
function splashLayout(){
  const w=overlay.clientWidth||innerWidth,h=overlay.clientHeight||innerHeight;
  splashK=Math.max(3,Math.ceil(w/SPLASH_W));splashS=splashK*Math.max(1,Math.round(devicePixelRatio||1));
  splashCW=Math.min(SPLASH_W,Math.ceil(w/splashK));splashCH=Math.ceil(h/splashK);
  splashCv.width=splashCW*splashS;splashCv.height=splashCH*splashS;
  Object.assign(splashCv.style,{width:splashCW*splashK+'px',height:splashCH*splashK+'px'});
  if(SPLASH_HERO_MATCH)hero.style.setProperty('--hs',64*splashK+'px');else hero.style.removeProperty('--hs');
  // where his feet are: the big animation's figure stands on row 48 of its 64-pixel frame
  const r=hero.getBoundingClientRect(),o=overlay.getBoundingClientRect();
  const feet=r.height?r.top-o.top+r.height*48/64:h*0.58;
  splashSY=Math.round(feet/splashK-SPLASH_FEET_Y);
}
function splashDraw(){
  const x=splashCv.getContext('2d'),img=IMG.splash_layers,W=splashCW,H=splashCH,ox=(SPLASH_W-W)/2|0,sy=splashSY,t=performance.now()/1000;
  const row=n=>SPLASH_LAYERS.indexOf(n),ok=r=>r>=0&&(r+1)*SPLASH_H<=img.height;
  const layer=n=>{const r=row(n);if(ok(r))x.drawImage(img,ox,r*SPLASH_H,W,SPLASH_H,0,sy,W,SPLASH_H);};
  x.setTransform(splashS,0,0,splashS,0,0);x.imageSmoothingEnabled=false;x.clearRect(0,0,W,H);
  // sky, with its top colour filling up above the art
  if(sy>0)x.drawImage(img,ox,0,W,1,0,0,W,sy);
  { // the sky, drifting left and wrapping
    const r=row('sky'),off=(Math.floor(t*SPLASH_SKY_SPEED*splashS)/splashS)%SPLASH_W;
    if(ok(r))for(const sx of [-off,SPLASH_W-off])x.drawImage(img,0,r*SPLASH_H,SPLASH_W,SPLASH_H,sx-ox,sy,SPLASH_W,SPLASH_H);
  }
  layer('sun');
  for(const n of ['clouds1','clouds2']){
    const r=row(n);if(!ok(r))continue;
    const off=(Math.floor(t*SPLASH_CLOUD_SPEED[n]*splashS)/splashS)%SPLASH_W;
    for(const sx of [off-SPLASH_W,off])x.drawImage(img,0,r*SPLASH_H,SPLASH_W,SPLASH_H,sx-ox,sy,SPLASH_W,SPLASH_H);
  }
  layer('background_rocks');layer('background');layer('bushes');layer('ground');
  // the ground's bottom row filling down below the art
  const g=row('ground');if(ok(g)&&sy+SPLASH_H<H)x.drawImage(img,ox,g*SPLASH_H+SPLASH_H-1,W,1,0,sy+SPLASH_H,W,H-sy-SPLASH_H);
  // the title graphic, at the top of the screen whatever the scene's height
  if(splashLabel){const r=row('label');x.drawImage(img,ox,r*SPLASH_H,W,SPLASH_H,0,SPLASH_LABEL_TOP-splashLabelY0(),W,SPLASH_H);}
}
let splashLY0=null;
function splashLabelY0(){ // the label's top row in the art
  if(splashLY0!==null)return splashLY0;
  const c=document.createElement('canvas');c.width=SPLASH_W;c.height=SPLASH_H;const x=c.getContext('2d');
  x.drawImage(IMG.splash_layers,0,SPLASH_LAYERS.indexOf('label')*SPLASH_H,SPLASH_W,SPLASH_H,0,0,SPLASH_W,SPLASH_H);
  const d=x.getImageData(0,0,SPLASH_W,SPLASH_H).data;splashLY0=0;
  outer:for(let y=0;y<SPLASH_H;y++)for(let i=0;i<SPLASH_W;i++)if(d[(y*SPLASH_W+i)*4+3]){splashLY0=y;break outer;}
  return splashLY0;
}
function splashLoop(now){
  if(!splashOn()||!overlayOpen){splashRaf=0;return;}
  if(now-splashLast>=33){splashLast=now;splashDraw();}
  splashRaf=requestAnimationFrame(splashLoop);
}
addEventListener('resize',()=>{if(splashOn()){splashLayout();splashDraw();}});
