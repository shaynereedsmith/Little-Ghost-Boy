function px(c,x,y,ts,k,r,col,n){
  n=n||8;
  const x0=Math.floor(x+k*ts/n),x1=Math.floor(x+(k+1)*ts/n),y0=Math.floor(y+r*ts/n),y1=Math.floor(y+(r+1)*ts/n);
  c.fillStyle=col;c.fillRect(x0,y0,x1-x0,y1-y0);
}
function spr(c,rows,x,y,ts,map){
  const n=rows.length;
  for(let r=0;r<n;r++){const row=rows[r];for(let k=0;k<row.length;k++){const col=map[row[k]];if(col)px(c,x,y,ts,k,r,col,n);}}
}
function drawPlaceholder(c,type,x,y,state,look,now,flashOn){
  const d=MSPR[type]||MSPR.base,rows=d.rows.concat([d.feet[Math.floor(now/200)%2]]);
  let map;
  if(state==='scared')map=flashOn?{'1':'#f2f7f3',w:PAL.scared,m:'#f2f7f3',t:'#ff5d6c'}:{'1':PAL.scared,w:'#ffffff',m:PAL.scared,t:'#ffffff'};
  else map={'1':state==='windup'?'#ff4a52':COL[type],w:'#ffffff',m:'#1b1428',t:'#ffffff'};
  spr(c,rows,x,y,16,map);
  if(state==='scared'||d.blind)return;
  const [lx,ly]=look;
  if(d.cyclops){ // one big eye (placeholder until Shayne's sprite)
    for(let i=2;i<=5;i++)for(let j=d.eyeRow-1;j<=d.eyeRow;j++)px(c,x,y,16,i,j,'#ffffff');
    const ox=lx>0?4:lx<0?2:3,oy=ly<0?d.eyeRow-1:d.eyeRow;px(c,x,y,16,ox,oy,'#1b1428');
    return;
  }
  [1,5].forEach((k,i)=>{const ox=lx>0?1:lx<0?0:(i===0?1:0),oy=ly<0?0:1;px(c,x,y,16,k+ox,d.eyeRow+oy,'#1b1428');});
}
function sheetFrame(c,img,i,fw,fh,dx,dy,flip){
  if(flip){c.save();c.translate(dx+fw,dy);c.scale(-1,1);c.drawImage(img,i*fw,0,fw,fh,0,0,fw,fh);c.restore();}
  else c.drawImage(img,i*fw,0,fw,fh,dx,dy,fw,fh);
}
function dirKey(d){return d[1]<0?'up':d[1]>0?'down':(d[0]?'side':'down');}
function heroFrame(now){
  const face=S.player.face,key=dirKey(face),flip=face[0]<0&&key==='side';
  if(heroAnim){
    const hk=dirKey(heroAnim.dir),fl=heroAnim.dir[0]<0&&hk==='side';
    let t=now-heroAnim.t0,i=0;
    while(i<SWING_MS.length-1&&t>=SWING_MS[i]){t-=SWING_MS[i];i++;}
    return {i:HERO_SWING[hk][i],flip:fl};
  }
  return {i:key==='down'?0:key==='side'?1:2,flip};
}
function render(now){
  requestAnimationFrame(render);
  stepConfetti();
  if(!S||!bg)return;
  const W=S.W,H=S.H,u=2;
  let k=1;
  if(anim){
    k=Math.min(1,(now-anim.t0)/anim.dur);
    if(k>=1){
      const done=anim.done;anim=null;if(done)done();
      if(pending){const q=pending;pending=null;tryMove(q[0],q[1]);if(anim)anim.chain=true;}
      if(!anim)settledAt=now;
    }
  }
  // re-read the step after a finished move hands straight off to a queued one, so this frame
  // draws the start of the new step instead of jumping ahead to where it ends
  k=anim?Math.min(1,(now-anim.t0)/anim.dur):1;
  // steps that chain into each other glide at an even pace; a step from standing still eases in
  const ease=anim&&anim.chain?k:k*(2-k),L=(a,b)=>a+(b-a)*ease;
  calm=anim?0:Math.min(1,(now-settledAt)/160);
  ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,W*T,H*T);
  ctx.save();
  if(shake>0){ctx.translate(Math.round((Math.random()-.5)*4*shake),Math.round((Math.random()-.5)*4*shake));shake=Math.max(0,shake-0.05);}
  if(SKIN.clouds&&clouds)drawClouds(now);
  ctx.drawImage(bg,0,0);
  if(SKIN.waves&&waveCells.length)drawWaves(now);
  if(SKIN.winter)drawGround(now);
  if(SKIN.pool&&ripples.length)drawRipples(now);
  const p=S.player;
  if(calm>0){ctx.globalAlpha=calm;for(const [x,y,hi] of danger){ctx.fillStyle=hi?PAL.dangerHi:PAL.danger;ctx.fillRect(x*T,y*T,T,T);}ctx.globalAlpha=1;}
  drawRespawnMarks(now);
  // the tiles each Shifter is about to change: a dashed outline where it will open the maze, a hatched block where it will close it
  for(const e of S.enemies){
    if(e.type!=='shifter'||!e.site||e.rest)continue;
    const [ax,ay]=e.site.dig,[bx,by]=e.site.fill,pulse=0.55+0.35*Math.sin(now/260);
    ctx.globalAlpha=pulse;ctx.strokeStyle=COL.shifter;ctx.lineWidth=1;ctx.setLineDash([2,2]);
    ctx.strokeRect(ax*T+1.5,ay*T+1.5,T-3,T-3);ctx.setLineDash([]);
    ctx.fillStyle=COL.shifter;ctx.globalAlpha=pulse*0.45;ctx.fillRect(bx*T+1,by*T+1,T-2,T-2);
    ctx.globalAlpha=pulse;for(let i=0;i<3;i++)ctx.fillRect(bx*T+3+i*4,by*T+3,2,T-6);
    ctx.globalAlpha=1;
  }
  // sparks: each area picks colors that pop against its ground
  const SP=SKIN.spark||{core:PAL.spark,arm:PAL.sparkHi};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(!S.sparks[y][x])continue;
    const cx=x*T+8,cy=y*T+8,tw=Math.sin(now/420+x*1.7+y*2.3)>0.75;
    ctx.fillStyle=SP.core;ctx.fillRect(cx-1,cy-1,2,2);
    if(tw){ctx.fillStyle=SP.arm;ctx.fillRect(cx-1,cy-3,2,1);ctx.fillRect(cx-1,cy+2,2,1);ctx.fillRect(cx-3,cy-1,1,2);ctx.fillRect(cx+2,cy-1,1,2);}
  }
  // orb
  if(S.orb){
    const cx=S.orb[0]*T+8,cy=S.orb[1]*T+8,s=Math.sin(now/220)>0?6:5;
    ctx.fillStyle='rgba(159,224,255,0.25)';ctx.fillRect(cx-5,cy-5,10,10);
    ctx.fillStyle=PAL.orb;ctx.fillRect(cx-s/2|0,cy-s/2|0,s,s);
    ctx.fillStyle='#e8f8ff';ctx.fillRect((cx-s/2|0)+1,(cy-s/2|0)+1,2,2);
  }
  // item pickup
  if(S.crate){
    const cx=S.crate[0]*T,cy=S.crate[1]*T,bob=Math.floor(now/400)%2;
    ctx.fillStyle='rgba(255,255,255,0.16)';ctx.fillRect(cx+2,cy+2+bob,12,12);
    spr(ctx,ICON_ROWS[S.crate[2]],cx+4,cy+4+bob,8,ICON_MAP);
  }
  if(S.boss)bossDrawFloor(now);
  // the Blobfish's (Hopper's) landing: a ring of dust spreads out from where it touches down, under everyone
  for(const e of S.enemies){
    const f=e.landFx;if(!f)continue;
    let t=now-f.t0,i=0;if(t<0)continue;
    while(i<5&&t>=LAND_MS[i]){t-=LAND_MS[i];i++;}
    if(i>=5||e.rest){e.landFx=null;continue;}
    ctx.drawImage(IMG.landdust,i*64,0,64,64,f.x*T+8-32,f.y*T+10-32,64,64);
  }
  // characters, sorted by depth
  const draws=[];drawnAt.clear();
  S.enemies.forEach((e,i)=>{
    // a vanished Slyclops: see-through where he stands (nothing can touch him); he fades back in when he returns
    if(e.rest&&e.dodged&&!hiddenEnemies.has(e)){const x=e.x*T,y=e.y*T;draws.push([y,()=>{ctx.globalAlpha=0.35;drawEnemy(e,x,y,now);ctx.globalAlpha=1;}]);return;}
    if(e.rest||hiddenEnemies.has(e))return;
    if(e.backAt&&now-e.backAt<300){const x=e.x*T,y=e.y*T,a=0.35+0.65*(now-e.backAt)/300;draws.push([y,()=>{ctx.globalAlpha=a;drawEnemy(e,x,y,now);ctx.globalAlpha=1;}]);drawnAt.set(e,[x,y,enemyFace(e),false]);return;}
    const f=anim?anim.from.e[i]:[e.x,e.y];
    const x=Math.round(L(f[0],e.x)*T);let y=Math.round(L(f[1],e.y)*T);
    if(anim&&e.hopped)y-=Math.round(Math.sin(Math.PI*ease)*12);
    drawnAt.set(e,[x,y,enemyFace(e),TALL.has(e.type)]);
    if(isWorm(e)&&e.body){
      // the body slides along behind the head: each segment moves from where it was to the tile ahead of it
      const pts=e.body.map((b,j)=>{const f0=anim&&e.pbody&&e.pbody[j]?e.pbody[j]:b;return [Math.round(L(f0[0],b[0])*T),Math.round(L(f0[1],b[1])*T)];});
      const chain=[[x,y],...pts];
      draws.push([Math.max(y,...pts.map(q=>q[1])),()=>drawWorm(ctx,e,chain,now,S.W*T,S.H*T)]);
      return;
    }
    draws.push([y,()=>drawEnemy(e,x,y,now)]);
  });
  if(S.boss)draws.push([bossSortY(),()=>bossDraw(now,L)]);
  if(!heroHidden){
    const f=anim?anim.from.p:[p.x,p.y];
    let gx=Math.round(L(f[0],p.x)*T),gy=Math.round(L(f[1],p.y)*T);
    if(bump){const t=(now-bump.t0)/140;if(t>=1)bump=null;else{const o=Math.round(Math.sin(t*Math.PI)*3);gx+=bump.dx*o;gy+=bump.dy*o;}}
    if(!heroAnim)gy-=Math.floor(now/450)%2;
    drawnAt.set('hero',[gx,gy,p.face,false]);
    draws.push([gy+0.5,()=>{
      if(S.vanish>0)ctx.globalAlpha=0.35+0.1*Math.sin(now/120);
      const hf=heroFrame(now);sheetFrame(ctx,IMG.lgb,hf.i,48,48,gx-16,gy-16,hf.flip);
      ctx.globalAlpha=1;
      if(S.armed){ctx.strokeStyle=PAL.spark;ctx.lineWidth=1;ctx.setLineDash([2,2]);ctx.strokeRect(gx+0.5,gy+0.5,T-1,T-1);ctx.setLineDash([]);}
    }]);
  }
  draws.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
  if(SKIN.winter)drawBreath(now);
  if(SKIN.snow)drawSnow(now);
  // effects
  for(let i=effects.length-1;i>=0;i--){
    const fx=effects[i],el_=now-fx.t0;
    if(fx.kind==='ring'){
      const t=el_/450;if(t>=1){effects.splice(i,1);continue;}
      ctx.globalAlpha=1-t;ctx.strokeStyle=fx.col||PAL.spark;ctx.lineWidth=2;
      const r=Math.round(t*(fx.size||40));ctx.strokeRect(fx.x-r,fx.y-r,r*2,r*2);ctx.globalAlpha=1;continue;
    }
    const d=FX[fx.kind];let f;
    if(Array.isArray(d.ms)){let t=el_;f=0;while(f<d.n&&t>=d.ms[f]){t-=d.ms[f];f++;}}else f=Math.floor(el_/d.ms);
    if(d.shakeAt!=null&&f>=d.shakeAt&&!fx.shook){fx.shook=true;shake=Math.max(shake,0.9);if(fx.kind==='rebirth')Snd.play('burst');}
    for(const key in fx.hooks){if(f>=+key&&!fx.fired.has(key)){fx.fired.add(key);fx.hooks[key]();}}
    if(f>=d.n){effects.splice(i,1);if(fx.done)fx.done();continue;}
    ctx.drawImage(IMG[d.img],f*d.fw,0,d.fw,d.fh,fx.x-d.ax,fx.y-d.ay,d.fw,d.fh);
  }
  if(spot&&spot.open)drawSpotlight(now);
  // popups
  ctx.font='bold 8px "Pixelify Sans", monospace';ctx.textAlign='center';
  for(let i=popups.length-1;i>=0;i--){
    const q=popups[i],t=(now-q.t0)/900;if(t>=1){popups.splice(i,1);continue;}
    ctx.globalAlpha=1-t;
    const tx=Math.min(Math.max(q.x*T+8,24),W*T-24),ty=Math.round(q.y*T-t*12);
    ctx.fillStyle='#1b1428';ctx.fillText(q.text,tx+1,ty+1);
    ctx.fillStyle=PAL.spark;ctx.fillText(q.text,tx,ty);ctx.globalAlpha=1;
  }
  ctx.restore();
}
function enemyFace(e){
  if(e.aim)return e.aim;
  if(e.dir[0]||e.dir[1])return e.dir;
  return [0,1];
}
/* the Skelerbell's dash: a burst of dust kicks up where it launches from, trailing back the way it came,
   while the Skelerbell itself streaks down the lane */
const blobIdle=new WeakMap(); // per Blobfish: when its next idle cycle starts (not saved)
const LAND_MS=[50,50,50,50,100];
const DUST={side:[0,1,2,3,4],down:[5,6,7,8,9],up:[10,11,12,13,14]},DUST_MS=[50,50,50,100,100];
function drawDust(e,elapsed){
  const [dx,dy]=e.dashFx.dir,frames=dy>0?DUST.down:dy<0?DUST.up:DUST.side;
  let t=elapsed,i=0;while(i<4&&t>=DUST_MS[i]){t-=DUST_MS[i];i++;}
  const px=e.dashFx.x0*T-8,py=e.dashFx.y0*T-8;
  if(dx<0){ctx.save();ctx.translate(px+32,py);ctx.scale(-1,1);ctx.drawImage(IMG.dashdust,frames[i]*32,0,32,32,0,0,32,32);ctx.restore();}
  else ctx.drawImage(IMG.dashdust,frames[i]*32,0,32,32,px,py,32,32);
}
/* the Worm (placeholder art until Shayne's sprite): round pink segments joined by a neck, a darker band on each,
   a face on the head, and a little arrow on the side it's heading (until the sprite's head shows that) */
const WORM_DARK='#b8577a',WORM_LIGHT='#ffc2d4';
function wormBlob(c,x,y,s){ // a chunky pixel circle about s wide, centred in the tile
  const o=Math.floor((16-s)/2);c.fillRect(x+o+1,y+o+2,s-2,s-2);c.fillRect(x+o,y+o+3,s,s-4);c.fillRect(x+o+2,y+o+1,s-4,s);
}
/* one outline round the whole worm: every part is drawn onto its own layer first, then a 1-pixel dark copy of that
   layer's shape is stamped one pixel up, down, left and right underneath it. Overlaps inside the worm get no line,
   so head, segments and joins read as one creature (it works the same for sprite art: draw the frames onto the layer) */
const OUTLINE='#0c0812';
let olLayer=null,olSil=null;
function withOutline(c,w,h,draw){
  if(!olLayer){olLayer=document.createElement('canvas');olSil=document.createElement('canvas');}
  for(const k of [olLayer,olSil])if(k.width!==w||k.height!==h){k.width=w;k.height=h;}
  const a=olLayer.getContext('2d'),s=olSil.getContext('2d');
  a.clearRect(0,0,w,h);a.imageSmoothingEnabled=false;draw(a);
  s.globalCompositeOperation='source-over';s.clearRect(0,0,w,h);s.drawImage(olLayer,0,0);
  s.globalCompositeOperation='source-in';s.fillStyle=OUTLINE;s.fillRect(0,0,w,h);
  for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]])c.drawImage(olSil,ox,oy);
  c.drawImage(olLayer,0,0);
}
/* the Fleshworm sprite (fleshworm.aseprite, 48x48 frames): 1 head facing down, 2 head facing right (flipped for
   left), 3 the body, which also serves as the head facing up (the back of its head) and the tail for now.
   Each segment bobs a pixel, a beat behind the one ahead, so it looks like it's crawling */
const WORM_F={down:0,side:1,up:2,body:2};
function drawWorm(c,e,chain,now,w,h){
  const img=IMG.fleshworm;
  if(!img){ // placeholder art if the sprite didn't load
    withOutline(c,w,h,a=>{
      for(let j=chain.length-1;j>=1;j--)drawWormSeg(a,chain,j,now);
      drawWormHead(a,e,chain[0][0],chain[0][1],chain,now);
    });
    drawWormArrow(c,e,chain[0][0],chain[0][1],now);
    return;
  }
  withOutline(c,w,h,a=>drawFleshworm(a,img,e.dir,chain,now));
}
function drawFleshworm(a,img,dir,chain,now){
  const bob=j=>Math.floor(now/220+j*0.5)%2;
  for(let j=chain.length-1;j>=1;j--){const [x,y]=chain[j];sheetFrame(a,img,WORM_F.body,48,48,x-16,y-16-bob(j),false);}
  const key=dirKey(dir),[x,y]=chain[0];
  sheetFrame(a,img,WORM_F[key],48,48,x-16,y-16-bob(0),key==='side'&&dir[0]<0);
}
function drawWormSeg(c,chain,j,now){
  const [x,y]=chain[j],[px_,py_]=chain[j-1],tail=j===chain.length-1,wig=Math.round(Math.sin(now/160+j)*0.6);
  c.fillStyle=COL.worm;c.fillRect(Math.min(x,px_)+5,Math.min(y,py_)+5+wig,Math.abs(x-px_)+6,Math.abs(y-py_)+6); // the neck joining it to the one ahead
  c.fillStyle=COL.worm;wormBlob(c,x,y+wig,tail?9:12);
  c.fillStyle=WORM_DARK;
  if(Math.abs(x-px_)>=Math.abs(y-py_))c.fillRect(x+7,y+4+wig,2,tail?8:10);else c.fillRect(x+4,y+7+wig,tail?8:10,2);
  c.fillStyle=WORM_LIGHT;c.fillRect(x+5,y+4+wig,2,1);
}
function drawWormHead(c,e,x,y,chain,now){
  const [bx,by]=chain[1];
  c.fillStyle=COL.worm;c.fillRect(Math.min(x,bx)+5,Math.min(y,by)+5,Math.abs(x-bx)+6,Math.abs(y-by)+6);
  wormBlob(c,x,y,14);
  c.fillStyle=WORM_LIGHT;c.fillRect(x+4,y+3,3,1);
  const [dx,dy]=e.dir;
  // eyes look the way it's going, and a mouth on that side
  const ex=x+8+dx*2,ey=y+7+dy*2,side=dx?[0,1]:[1,0];
  c.fillStyle='#1b1428';
  c.fillRect(ex-side[0]*3-1,ey-side[1]*3-1,2,2);c.fillRect(ex+side[0]*3-1,ey+side[1]*3-1,2,2);
  c.fillRect(x+7+dx*5,y+8+dy*5,2,2);
}
// the arrow: a little chevron just outside the head on the side it's heading (until the sprite's head shows that)
function drawWormArrow(c,e,x,y,now){
  const [dx,dy]=e.dir,side=dx?[0,1]:[1,0];
  const ax=x+8+dx*9,ay=y+8+dy*9,pulse=Math.floor(now/250)%2;
  c.fillStyle=pulse?'#ffffff':'#ffcf6e';
  for(let k=0;k<3;k++){
    const along=-k,spread=k;
    c.fillRect(ax+dx*along+side[0]*spread-1,ay+dy*along+side[1]*spread-1,2,2);
    c.fillRect(ax+dx*along-side[0]*spread-1,ay+dy*along-side[1]*spread-1,2,2);
  }
}
function drawEnemy(e,x,y,now){
  if(e.type==='dasher'&&e.dashFx){
    const el=now-e.dashFx.t0;
    if(el>=0&&el<350&&e.dashFx.x0!=null)drawDust(e,el);else e.dashFx=null;
  }
  const state=e.scared?'scared':'normal',flashOn=S.scare<=3&&Math.floor(now/180)%2===0;
  const sheet=SHEETS[e.type];
  if(sheet&&e.type==='hopper'){
    // the Blobfish (type 'hopper'): at rest it sits on frame 1 and now and then, at random, plays 1-2-3 once,
    // so a crowd of them doesn't move in step. The leap shows frame 2 on takeoff and frame 3 on landing. Always faces one way
    // (with each pip the cycles get quicker and come closer together; with all three it loops nonstop)
    let f=0;
    if(anim&&e.hopped)f=(now-anim.t0)/anim.dur<0.5?1:2;
    else if(e.charge>=3)f=Math.floor(now/30)%3;
    else{
      const c=Math.max(0,e.charge),fd=[100,75,50][c],gap=[1350,750,350][c];
      let st=blobIdle.get(e);if(!st){st={next:now+200+Math.random()*1300};blobIdle.set(e,st);}
      const t=now-st.next;
      if(t>=fd*3)st.next=now+gap*(0.3+Math.random());
      else if(t>=0)f=Math.floor(t/fd);
    }
    const img=state==='scared'?TINT[sheet+(flashOn?'_flash':'_scared')]:IMG[sheet];
    sheetFrame(ctx,img,f,48,48,x-16,y-16,false);
  } else if(sheet){
    const fpd=SHEET_FPD[sheet]||3,face=enemyFace(e),key=dirKey(face),base=(key==='down'?0:key==='side'?1:2)*fpd;
    const windup=e.type==='dasher'&&e.wind===2&&e.aim;
    // the Thumper winding up: its angry frame, shaking, right before it slams
    const mad=e.type==='thumper'&&e.wind===2&&state==='normal';
    const img=state==='scared'?TINT[sheet+(flashOn?'_flash':'_scared')]:windup?TINT[sheet+'_red']:IMG[sheet];
    const shakeX=windup||mad?(Math.floor(now/45)%2?1:-1):0;
    const f=mad?THUMPER_MAD:base+(fpd===2?[0,1]:[0,1,2,1])[Math.floor(now/200)%(fpd===2?2:4)];
    sheetFrame(ctx,img,f,48,48,x-16+shakeX,y-16,!mad&&key==='side'&&face[0]<0);
  } else {
    const p=S.player,dx=p.x-e.x,dy=p.y-e.y,windup=e.type==='thumper'&&e.wind===2&&state==='normal';
    if(windup)x+=Math.floor(now/45)%2?1:-1;
    drawPlaceholder(ctx,e.type,x,y,windup?'windup':state,[Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0,Math.abs(dy)>Math.abs(dx)?Math.sign(dy):0],now,flashOn);
  }
  if(state!=='normal')return;
  if(e.type==='slyclops'&&e.daze){ // dazed: little stars circling his head, so you know he can be hit
    for(let k=0;k<3;k++){const a=now/180+k*2.1;ctx.fillStyle=k%2?'#ffffff':'#ffcf6e';ctx.fillRect(Math.round(x+7+Math.cos(a)*6),Math.round(y-3+Math.sin(a)*2),2,2);}
  }
  if(e.type==='hopper'){
    const ready=e.charge>=3,blink=ready&&Math.floor(now/200)%2===0;
    for(let j=0;j<3;j++){ctx.fillStyle=j<e.charge?(blink?'#ff5d6c':PAL.spark):'rgba(255,255,255,0.35)';ctx.fillRect(x+3+j*4,y-4,3,2);}
  }
  if(e.type==='dasher'&&e.aim&&e.wind===1&&calm>0.5){
    ctx.fillStyle='#1b1428';ctx.fillRect(x+6,y-10,4,8);
    ctx.fillStyle='#ff5d6c';ctx.fillRect(x+7,y-9,2,4);ctx.fillRect(x+7,y-4,2,1);
  }
  if(e.type==='thumper'&&e.wind===1&&calm>0.5){
    // it heard something: a little "?" while it listens
    const qx=x+6,qy=y-10+(Math.floor(now/300)%2);
    ctx.fillStyle='#1b1428';ctx.fillRect(qx-1,qy-1,6,9);ctx.fillStyle='#ffcf6e';
    ctx.fillRect(qx,qy,4,1);ctx.fillRect(qx+3,qy+1,1,2);ctx.fillRect(qx+1,qy+3,2,1);ctx.fillRect(qx+1,qy+4,1,1);ctx.fillRect(qx+1,qy+6,1,1);
  }
  if((e.type==='dasher'||e.type==='thumper')&&e.cool>0&&!S.vanish){
    // dizzy stars while it catches its breath after a dash
    const a=now/170;
    for(let j=0;j<3;j++){const g=a+j*2.094;ctx.fillStyle=j===1?'#fff2c8':'#ffcf6e';ctx.fillRect(Math.round(x+7+Math.cos(g)*6),Math.round(y-2+Math.sin(g)*2),2,2);}
  }
  if(S.vanish>0){
    // a little "?" over each monster while it can't see him
    const qx=x+6,qy=y+(TALL.has(e.type)?-22:-10)+(Math.floor(now/300)%2);
    ctx.fillStyle='#1b1428';ctx.fillRect(qx-1,qy-1,6,9);
    ctx.fillStyle='#bfe6ff';
    ctx.fillRect(qx,qy,4,1);ctx.fillRect(qx+3,qy+1,1,2);ctx.fillRect(qx+1,qy+3,2,1);ctx.fillRect(qx+1,qy+4,1,1);ctx.fillRect(qx+1,qy+6,1,1);
  }
}
/* where a knocked-out monster will come back: a red X on its home tile (all three tiles for a Fleshworm) with the
   turns left until it's back; on the last turn it pulses harder and the tile is a danger tile too (computeDanger) */
function respawnTiles(e){return isWorm(e)&&e.hbody?[[e.hx,e.hy],...e.hbody]:[[e.hx,e.hy]];}
function drawRespawnMarks(now){
  if(!S||S.preview)return;
  ctx.save();ctx.font='bold 7px "Pixelify Sans", monospace';ctx.textAlign='right';ctx.textBaseline='top';
  for(const e of S.enemies){
    if(!e.rest||e.rest>4||e.dodged||hiddenEnemies.has(e))continue;
    const soon=e.rest===1,a=soon?0.75+0.25*Math.sin(now/90):0.55;
    respawnTiles(e).forEach(([tx,ty],i)=>{
      const x=tx*T,y=ty*T;ctx.globalAlpha=a;
      for(let k=0;k<9;k++){ctx.fillStyle='#120d1c';ctx.fillRect(x+3+k,y+4+k,3,2);ctx.fillRect(x+12-k,y+4+k,3,2);}
      for(let k=0;k<9;k++){ctx.fillStyle=soon?'#ff3b4e':'#e8475a';ctx.fillRect(x+3+k,y+3+k,2,2);ctx.fillRect(x+12-k,y+3+k,2,2);}
      if(i===0){ctx.globalAlpha=1;ctx.fillStyle='#120d1c';ctx.fillText(e.rest,x+16,y+1);ctx.fillStyle='#ffffff';ctx.fillText(e.rest,x+15,y);}
    });
  }
  ctx.restore();
}
let spotCvs=null;
/* an open tip: dim the whole board except the tiles and characters it's about, and outline those */
function drawSpotlight(now){
  const W=S.W,H=S.H,a=Math.min(1,(now-spot.t0)/180),holes=[];
  for(const i of spot.tiles)holes.push([(i%W)*T,((i/W)|0)*T,T,T]);
  const who=[...spot.mons];if(!heroHidden)who.push('hero');
  for(const e of who){
    const d=drawnAt.get(e);if(!d)continue;
    const tall=d[3]; // the Windego and the Lurker stand two tiles tall
    holes.push([d[0]-2,d[1]-(tall?T+2:4),T+4,T+(tall?4:6)]);
  }
  // the dim layer is drawn on its own canvas with the holes cut out, so overlapping holes stay lit
  const pad=8,sw=W*T+pad*2,sh=H*T+pad*2;
  if(!spotCvs)spotCvs=document.createElement('canvas');
  if(spotCvs.width!==sw||spotCvs.height!==sh){spotCvs.width=sw;spotCvs.height=sh;}
  const sc=spotCvs.getContext('2d');
  sc.globalCompositeOperation='source-over';sc.clearRect(0,0,sw,sh);sc.fillStyle='#120d1c';sc.fillRect(0,0,sw,sh);
  sc.globalCompositeOperation='destination-out';
  for(const [x,y,w,h] of holes)sc.fillRect(x+pad,y+pad,w,h);
  ctx.save();ctx.globalAlpha=0.68*a;ctx.drawImage(spotCvs,-pad,-pad);
  // a soft pulsing outline around what it's pointing at (not the hero, who's always lit)
  ctx.globalAlpha=a*(0.55+0.35*Math.sin(now/220));ctx.strokeStyle='#ffcf6e';ctx.lineWidth=1;
  for(const i of spot.tiles)ctx.strokeRect((i%W)*T+0.5,((i/W)|0)*T+0.5,T-1,T-1);
  for(const e of spot.mons){const d=drawnAt.get(e);if(d)ctx.strokeRect(d[0]-1.5,d[1]-(d[3]?T+1.5:3.5),T+3,T+(d[3]?3:5));}
  ctx.restore();
}
let settledAt=0,calm=1;
