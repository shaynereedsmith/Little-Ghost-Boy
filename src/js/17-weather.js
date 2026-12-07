/* winter touches (areas with winter:true): footprints that fade, glints on the snowbanks,
   the odd gust of wind through the snowfall, and little puffs of frosty breath */
let prints=[];
function addPrint(x,y,dx,dy,kind){
  prints.push({x,y,dx,dy,kind,turn:S.turn,s:S});
  if(prints.length>120)prints.shift();
}
let glints=[],nextGlint=0;
function drawGround(now){
  // footprints: two small marks side by side across the direction of travel, fading over 6 turns
  prints=prints.filter(p=>p.s===S&&S.turn-p.turn<=6);
  for(const p of prints){
    const age=S.turn-p.turn,a=0.8*(1-age/7);if(a<=0)continue;
    ctx.globalAlpha=a;ctx.fillStyle=p.kind==='hero'?'#8fb0d4':'#7d9cc4';
    const cx=p.x*T+8,cy=p.y*T+9;
    if(p.kind==='hero'){
      if(p.dx){ctx.fillRect(cx-2,cy-3,3,2);ctx.fillRect(cx+1,cy+1,3,2);}
      else{ctx.fillRect(cx-3,cy-2,2,3);ctx.fillRect(cx+1,cy+1,2,3);}
    } else {
      // monsters leave a little three-toed print
      ctx.fillRect(cx-1,cy,2,2);ctx.fillRect(cx-2,cy-2,1,1);ctx.fillRect(cx,cy-3,1,1);ctx.fillRect(cx+2,cy-2,1,1);
    }
  }
  ctx.globalAlpha=1;
  // glints: a tiny cross that blooms and fades somewhere on the snow every so often
  if(!calmMotion&&now>nextGlint){
    nextGlint=now+300+Math.random()*700;
    for(let tries=0;tries<12;tries++){
      const x=Math.floor(Math.random()*S.W),y=Math.floor(Math.random()*S.H);
      if(S.g[y][x]===1){glints.push({x:x*T+3+Math.floor(Math.random()*10),y:y*T+3+Math.floor(Math.random()*8),t0:now});break;}
    }
  }
  glints=glints.filter(g=>now-g.t0<700);
  for(const g of glints){
    const k=(now-g.t0)/700,r=k<0.5?Math.round(k*4):Math.round((1-k)*4);
    ctx.globalAlpha=k<0.5?1:1-(k-0.5)*2;
    ctx.fillStyle='#ffffff';ctx.fillRect(g.x,g.y,1,1);
    if(r>0){ctx.fillStyle='#bfeaff';ctx.fillRect(g.x-r,g.y,r,1);ctx.fillRect(g.x+1,g.y,r,1);ctx.fillRect(g.x,g.y-r,1,r);ctx.fillRect(g.x,g.y+1,1,r);}
  }
  ctx.globalAlpha=1;
}
// breath: each character puffs every couple of seconds, a small cloud that drifts up and fades
let puffs=[];const breathCycle=new Map();const drawnAt=new Map();
function drawBreath(now){
  if(!calmMotion){
    let i=0;
    for(const [who,[x,y,face,tall]] of drawnAt){
      const cyc=Math.floor((now+i*733)/2600);i++;
      if(breathCycle.get(who)!==cyc){
        if(breathCycle.has(who))puffs.push({x:x+8+face[0]*6,y:y+(tall?-3:6)+(face[1]>0?3:0),dx:face[0]||(Math.random()<0.5?-1:1)*0.4,t0:now});
        breathCycle.set(who,cyc);
      }
    }
  }
  puffs=puffs.filter(p=>now-p.t0<1100);
  for(const p of puffs){
    const k=(now-p.t0)/1100,x=Math.round(p.x+p.dx*k*4),y=Math.round(p.y-k*5);
    ctx.globalAlpha=0.7*(1-k);ctx.fillStyle='#c4dbef';
    ctx.fillRect(x,y,2,1);ctx.fillRect(x-1,y+1,3+(k>0.4?1:0),1);if(k>0.3)ctx.fillRect(x,y-1,2,1);
  }
  ctx.globalAlpha=1;
}
// gusts: every 12 to 25 seconds the snow gets pushed sideways for a few seconds
let gust=null,nextGust=performance.now()+9000,windOff=0,lastSnowT=0;

/* light snowfall for snowy areas: a thin scatter of flakes drifting down over everything */
let flakes=null,flakeKey='';
function drawSnow(now){
  const W=S.W*T,H=S.H*T,key=W+'x'+H;
  if(!flakes||flakeKey!==key){
    flakeKey=key;flakes=[];
    const n=Math.round(W*H/650);
    for(let i=0;i<n;i++)flakes.push({x:Math.random()*W,y:Math.random()*H,v:5+Math.random()*9,sw:4+Math.random()*6,ph:Math.random()*6.28,big:Math.random()<0.18,a:0.55+Math.random()*0.4});
  }
  const t=calmMotion?0:now/1000;
  // wind: a gust ramps up and back down over a few seconds, pushing every flake sideways
  const dt=Math.min(0.1,Math.max(0,(now-(lastSnowT||now))/1000));lastSnowT=now;
  if(!calmMotion&&SKIN.winter){
    if(!gust&&now>nextGust){gust={t0:now,dur:2600+Math.random()*1600,dir:Math.random()<0.5?-1:1,pow:26+Math.random()*18};Snd.play('gust');}
    if(gust){const k=(now-gust.t0)/gust.dur;if(k>=1){gust=null;nextGust=now+12000+Math.random()*13000;}else windOff+=gust.dir*gust.pow*Math.sin(Math.PI*k)*dt;}
  }
  for(const f of flakes){
    const y=((f.y+t*f.v)%(H+4))-2,x=Math.round(((f.x+windOff+Math.sin(t*0.6+f.ph)*f.sw)%W+W)%W);
    ctx.globalAlpha=f.a;ctx.fillStyle='#ffffff';
    if(f.big){ctx.fillRect(x,Math.round(y),2,2);}else ctx.fillRect(x,Math.round(y),1,1);
  }
  ctx.globalAlpha=1;
}

/* Poolroom ripples (areas with a pool): Shayne's ripple plays where anyone lands, under the characters. It is
   32x32 so the rings spread past the tile; drawing is clipped to the open floor tiles around it, so the rings never
   run up onto the walls. It starts as the step lands (after the move's glide). */
let ripples=[];
function addRipple(x,y){
  // each splash is flipped at random, horizontally and/or vertically, so they don't all look the same
  ripples.push({x,y,t0:performance.now()+(anim?anim.dur:130),s:S,fx:Math.random()<0.5?-1:1,fy:Math.random()<0.5?-1:1});
  if(ripples.length>40)ripples.shift();
}
function drawRipples(now){
  const P=SKIN.pool,img=IMG[P.ripple];if(!img){ripples=[];return;}
  // rippleMs: one time for every frame, or a list of frame times (as exported from the .aseprite file)
  const n=Math.max(1,Math.floor(img.width/32)),ms=Array.isArray(P.rippleMs)?P.rippleMs:Array(n).fill(P.rippleMs||100);
  const total=ms.slice(0,n).reduce((a,b)=>a+b,0);
  ripples=ripples.filter(r=>r.s===S&&now-r.t0<total);
  for(const r of ripples){
    if(now<r.t0)continue;
    let f=0,t=now-r.t0;while(f<n-1&&t>=ms[f]){t-=ms[f];f++;}
    ctx.save();ctx.beginPath();
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const x=r.x+dx,y=r.y+dy;
      if(x>=0&&y>=0&&x<S.W&&y<S.H&&S.g[y][x]===0)ctx.rect(x*T,y*T,T,T);
    }
    ctx.clip();ctx.translate(r.x*T+T/2,r.y*T+T/2);ctx.scale(r.fx||1,r.fy||1);
    ctx.drawImage(img,f*32,0,32,32,-16,-16,32,32);ctx.restore();
  }
}
