/* ---------- boss arena test (?boss=thumper or ?boss=blob) ----------
   A rough first try at boss battles, reachable only from a test link. An open arena with a few pillars, one big
   2x2 boss (placeholder art: Shayne's Thumper or Blobfish drawn at double size) and, from phase 2, Windego minions.
   The hero can't fight on his own: skills are the only way to hurt the boss, and skill pickups appear on the arena
   at random spots for him to go and grab (the run has its own skill counts; the real save is never touched).
     Slash: swing into any part of the boss (costs the turn). Boo blast: hits the boss if it's within 2 tiles.
     Vanish: boss attacks and minions pass through him. Dodging: every attack is marked a turn ahead (orange
     tiles) and always leaves him at least one safe step.
   Phases at 2/3 and 1/3 health change the boss's patterns. He has BOSS_LIFE hits before he's knocked out.
   Nothing here is saved: saveMeta is off (bossTest in 03) and the run lives only in S. */
const BOSS_LIFE=3;
const BOSS_DMG={punch:3,blast:5};      // damage per skill (doubled while a boss is stunned)
const BOSS_PICKUPS={max:2,every:4,weights:[['punch',45],['blast',30],['vanish',25]]};
// the most of each skill he can hold in a fight (so skills can't be banked in phase 1 for later); a pickup he can't
// carry yet stays on the floor, drawn faded, until he uses his
const BOSS_CARRY=1;
const bossFull=id=>M.inv[id]>=BOSS_CARRY;
const BOSSES={
  thumper:{name:'Big Thumper',kind:'still',sheet:'thumper',hp:30,W:11,H:15,at:[4,2],start:[8,12],
    pillars:[[2,7],[8,7],[2,10],[8,10]],
    line:'It never moves. Attacks are marked in orange a turn ahead. Grab skills and hit back when it rests.',
    // the pattern order for each phase ('a+b' = both at once; 'rest' = a safe turn to get close and Slash)
    seq:[['cross','rest','x','rest','ring','rest','x','rest'],
         ['cross','x','rain','rest','ring','x','rest'],
         ['cross+x','rain+x','ring','rest','cross+rain','rest']]},
  blob:{name:'Big Blobfish',kind:'moving',sheet:'blobfish',hp:24,W:11,H:15,at:[4,2],start:[8,12],
    pillars:[[3,6],[7,6],[3,10],[7,10]],
    line:'It follows you. Line up with it and it charges; when it crashes it’s stunned and takes double damage. Don’t stand next to it.'},
  // Shayne's first real boss (art/bosses/mush-boss.aseprite, one 32x48 frame for now; he'll animate the directions)
  mush:{name:'Mush',kind:'mush',sheet:'mush',hp:30,W:11,H:15,at:[4,2],start:[6,12],skin:'stomper',
    pillars:[[2,6],[2,7],[8,6],[8,7],[2,10],[2,11],[8,10],[8,11]], // in pairs: a lone block is Stomper Field's tree, not drawn yet
    line:'He walks at you and hurts to touch. Watch for the marked squares and dodge before they land. When he’s knocked out, hit him hard.'}
};
const bossKey=()=>{const q=new URLSearchParams(location.search).get('boss');return q==null?null:BOSSES[q]?q:'mush';};

function makeBoss(id){
  const B=BOSSES[id],W=B.W,H=B.H;
  const g=Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>x===0||y===0||x===W-1||y===H-1?1:0));
  for(const [x,y] of B.pillars)g[y][x]=1;
  const s={zone:1,W,H,g,seed:rnd(1e9),sparks:g.map(r=>r.map(()=>0)),sparksLeft:1,sparksTotal:1,orb:null,crate:null,
    start:B.start.slice(),player:{x:B.start[0],y:B.start[1],face:[0,-1]},enemies:[],scare:0,vanish:0,turn:0,
    mode:'play',armed:false,reward:0,practice:'boss',skin:B.skin&&!new URLSearchParams(location.search).get('area')?B.skin:pickSkin(null)};
  s.boss={id,x:B.at[0],y:B.at[1],from:null,hp:B.hp,max:B.hp,phase:0,step:0,tele:[],pat:'rest',flash:null,
    life:BOSS_LIFE,hurtTurn:-1,turns:0,skills:0,hits:0,wind:null,stun:0,pickups:[],nextPick:BOSS_PICKUPS.every,hurtAt:0,
    bombs:[],st:'walk',n:3,face:1}; // bombs/st/n/face: Mush (mushTurn)
  return s;
}
// the boss's four tiles
function bossTiles(b){b=b||S.boss;return [[b.x,b.y],[b.x+1,b.y],[b.x,b.y+1],[b.x+1,b.y+1]];}
function bossAt(x,y){const b=S&&S.boss;return !!b&&b.hp>0&&x>=b.x&&x<=b.x+1&&y>=b.y&&y<=b.y+1;}
// distance from a tile to the nearest boss tile, counting diagonal steps as one
function bossGap(x,y){const b=S.boss;return Math.max(Math.max(b.x-x,0,x-b.x-1),Math.max(b.y-y,0,y-b.y-1));}
const bOpen=(x,y)=>x>0&&y>0&&x<S.W-1&&y<S.H-1&&S.g[y][x]===0;

/* ----- starting, cards and the HUD ----- */
function bossBegin(){
  if(!bossTest)bossTest={inv:M.inv};
  M.inv={punch:0,vanish:0,blast:0};
  pending=null;hiddenEnemies.clear();heroHidden=true;fit();updHud();danger=[];
  // two pickups to start: a Slash and a Boo blast, so the first move is already a choice
  const b=S.boss;b.pickups=[];bossSpawnPickup('punch');bossSpawnPickup('blast');
  roundIntro();
}
function bossButtons(){
  const others=Object.keys(BOSSES).filter(k=>k!==S.boss.id);
  return [{label:'Fight again',primary:true,victory:true,fn:()=>{S=makeBoss(S.boss.id);bossBegin();}},
    ...others.map(o=>({label:`Try ${BOSSES[o].name}`,fn:()=>{location.search='?boss='+o;}})),
    {label:'Back to my game',fn:backToGame}];
}
function bossTitle(){
  if(S.daily)return dailyTitle();
  const B=BOSSES[S.boss.id];
  openOverlay({title:B.name,showHero:true,
    text:B.line+` You can take ${BOSS_LIFE} hits and hold one of each skill. (A test: nothing is saved.)`,
    buttons:bossButtons().map((x,i)=>i===0?{...x,label:'Start the fight',fn:bossBegin}:x)});
  const tag=el('p','build-tag');tag.textContent='Version '+BUILD;ovActions.appendChild(tag);
}
function bossLostCard(){
  if(S.daily)return dailyLost();
  const b=S.boss;
  openOverlay({title:'Knocked out!',
    text:`${BOSSES[b.id].name} still had ${b.hp} of ${b.max} health left after ${b.turns} turns. You used ${b.skills} ${b.skills===1?'skill':'skills'}.`,
    buttons:bossButtons()});
}
function bossWonCard(){
  if(S.daily)return dailyWon();
  const b=S.boss;
  openOverlay({title:'Boss defeated!',
    text:`You beat ${BOSSES[b.id].name} in ${b.turns} turns, using ${b.skills} ${b.skills===1?'skill':'skills'} and taking ${b.hits} ${b.hits===1?'hit':'hits'}.`,
    buttons:[...bossButtons().slice(0,1),{label:'Share',stay:true,fn:btn=>shareMoment(btn,bossShareText(b))},...bossButtons().slice(1)]});
}
function bossHud(){
  const b=S.boss;
  heartImgs.forEach((im,i)=>{im.style.visibility=i<BOSS_LIFE?'':'hidden';const s=i<b.life?ICON.life:ICON.lifeEmpty;if(im.src!==s)im.src=s;});
  $('heart-timer').textContent='Your hits left';
  $('bar').style.width=(Math.max(0,b.hp)/b.max*100)+'%';$('bar').style.background='#ff5d6c';
}
function bossStatus(){
  const b=S.boss;
  if(S.armed)return 'Swing into the boss or a wall';
  if(S.vanish>0)return `Hidden for ${S.vanish} ${S.vanish===1?'turn':'turns'}`;
  return `${BOSSES[b.id].name} ${Math.max(0,b.hp)}/${b.max}`+(b.stun?(BOSSES[b.id].kind==='mush'?' · knocked out!':' · stunned!'):b.phase?` · phase ${b.phase+1}`:'');
}

/* ----- pickups ----- */
function bossSpawnPickup(id){
  const b=S.boss,p=S.player,free=[];
  for(let y=1;y<S.H-1;y++)for(let x=1;x<S.W-1;x++){
    if(!bOpen(x,y)||bossGap(x,y)<2||Math.abs(x-p.x)+Math.abs(y-p.y)<3)continue;
    if(b.pickups.some(q=>q[0]===x&&q[1]===y)||S.enemies.some(e=>!e.rest&&e.x===x&&e.y===y))continue;
    free.push([x,y]);
  }
  if(!free.length)return;
  if(!id){ // a random kind, preferring ones he isn't already holding
    const ws=BOSS_PICKUPS.weights.filter(([k])=>!bossFull(k)),pool=ws.length?ws:BOSS_PICKUPS.weights,tot=pool.reduce((a,c)=>a+c[1],0);
    let r=grnd(tot);for(const [k,w] of pool){if(r<w){id=k;break;}r-=w;}
  }
  const [x,y]=free[grnd(free.length)];b.pickups.push([x,y,id]);
}
function bossPickup(){
  const b=S.boss,p=S.player,i=b.pickups.findIndex(q=>q[0]===p.x&&q[1]===p.y);
  if(i<0)return;
  const id=b.pickups[i][2];
  if(bossFull(id)){flash(`You can only hold ${BOSS_CARRY===1?'one':BOSS_CARRY} ${ITEMS[id].name}. Use yours first!`);return;}
  b.pickups.splice(i,1);M.inv[id]++;Snd.play('item');
  popups.push({x:p.x,y:p.y,text:'+1 '+ITEMS[id].name.toLowerCase(),t0:performance.now()});
}

/* ----- damage ----- */
function bossDamage(kind){
  const b=S.boss;if(b.hp<=0)return;
  const n=BOSS_DMG[kind]*(b.stun?2:1);b.hp-=n;b.hurtAt=performance.now();shake=Math.max(shake,0.6);
  popups.push({x:b.x+0.5,y:b.y,text:(b.stun?'Double! ':'')+'-'+n,t0:performance.now()});
  const [x,y]=bossTiles()[rnd(4)];playFx('hit',x,y);
  const ph=b.hp<=b.max/3?2:b.hp<=b.max*2/3?1:0;
  if(b.hp>0&&ph>b.phase){b.phase=ph;b.step=0;bossPhaseStart();}
  updHud();
}
function bossPhaseStart(){
  const b=S.boss;
  swarmBanner(b.phase===1?'Phase 2!':'Phase 3: angry!');
  if(BOSSES[b.id].kind==='mush'){mushPhaseStart();return;}
  if(b.phase===1){ // two Windegos join, from the corners farthest from the hero
    const corners=[[1,1],[S.W-2,1],[1,S.H-2],[S.W-2,S.H-2]].filter(([x,y])=>bOpen(x,y)&&!bossAt(x,y))
      .sort((a,c)=>Math.abs(c[0]-S.player.x)+Math.abs(c[1]-S.player.y)-Math.abs(a[0]-S.player.x)-Math.abs(a[1]-S.player.y));
    for(const [x,y] of corners.slice(0,2)){
      const e={type:'chaser',x,y,hx:x,hy:y,dir:[0,0],scared:false,rest:0,charge:0,aim:null,hopped:false};
      S.enemies.push(e);boltIn(e);
    }
  }
}
// the hero is hit (by an attack or a minion): once a turn at most, never while vanished
function bossHurt(){
  const b=S.boss;if(S.vanish>0||b.hurtTurn===S.turn||b.life<=0)return;
  b.hurtTurn=S.turn;b.life--;b.hits++;
  setTimeout(()=>{shake=Math.max(shake,1);playFx('hit',S.player.x,S.player.y);Snd.play('caught');
    popups.push({x:S.player.x,y:S.player.y,text:b.life>0?'Ouch!':'',t0:performance.now()});},140);
}

/* ----- the boss's turn: land what was marked, move, then mark the next attack ----- */
function bossTurn(from){
  const b=S.boss,p=S.player;if(b.hp<=0)return;
  b.turns++;b.from=[b.x,b.y];
  if(BOSSES[b.id].kind==='mush'){mushTurn();bossPickupTick();return;}
  const hitSet=new Set(b.tele.map(([x,y])=>x+','+y)),struck=hitSet.has(p.x+','+p.y);
  if(BOSSES[b.id].kind==='moving')bossMoveTurn(hitSet);
  // the marked tiles land
  if(b.tele.length){
    b.flash={tiles:b.tele,t0:performance.now()+(anim?anim.dur:130)};
    if(struck)bossHurt();
    // its own attacks knock out minions caught in them (a way to use them against it)
    S.enemies.forEach(e=>{if(!e.rest&&hitSet.has(e.x+','+e.y)&&knockOut(e))setTimeout(()=>playFx('hit',e.hx,e.hy),150);});
    Snd.play('boom');
  }
  b.tele=[];
  if(BOSSES[b.id].kind==='still')bossStillPlan();else bossMovePlan();
  bossFair();
  bossPickupTick();
}
// a new pickup every few turns, up to the cap
function bossPickupTick(){const b=S.boss;if(--b.nextPick<=0){b.nextPick=BOSS_PICKUPS.every;if(b.pickups.length<BOSS_PICKUPS.max)bossSpawnPickup();}}
function lane(x0,y0,dx,dy){const out=[];let x=x0,y=y0;while(bOpen(x,y)){out.push([x,y]);x+=dx;y+=dy;}return out;}
function bossShape(kind){
  const b=S.boss,p=S.player,t=[];
  if(kind==='cross'){ // the two rows and two columns running through it
    for(const yy of [b.y,b.y+1]){t.push(...lane(b.x-1,yy,-1,0),...lane(b.x+2,yy,1,0));}
    for(const xx of [b.x,b.x+1]){t.push(...lane(xx,b.y-1,0,-1),...lane(xx,b.y+2,0,1));}
  } else if(kind==='ring'){ // every tile touching it
    for(let y=b.y-1;y<=b.y+2;y++)for(let x=b.x-1;x<=b.x+2;x++)if(!bossAt(x,y)&&bOpen(x,y))t.push([x,y]);
  } else if(kind==='x'){ // an X on where the hero stands (a straight step gets out)
    for(const [dx,dy] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1]])if(bOpen(p.x+dx,p.y+dy))t.push([p.x+dx,p.y+dy]);
  } else if(kind==='rain'){ // scattered single tiles
    const pool=[];for(let y=1;y<S.H-1;y++)for(let x=1;x<S.W-1;x++)if(bOpen(x,y)&&!bossAt(x,y)&&!(x===p.x&&y===p.y))pool.push([x,y]);
    t.push(...shuffle(pool).slice(0,7+2*b.phase));
  }
  return t;
}
function bossStillPlan(){
  const b=S.boss,seq=BOSSES[b.id].seq[b.phase],pat=seq[b.step%seq.length];b.step++;b.pat=pat;
  if(pat!=='rest')for(const k of pat.split('+'))b.tele.push(...bossShape(k));
}
// the Big Blobfish: charges along a lane when lined up, slams the tiles around it when you're next to it,
// otherwise shuffles toward you (every other turn; every turn when angry). A charge ends against a wall or pillar
// and stuns it (double damage)
function bossMoveTurn(hitSet){
  const b=S.boss;
  if(b.stun){b.stun--;return;}
  if(b.wind){ // charge until the next step would hit a wall
    const [dx,dy]=b.wind;b.wind=null;let moved=0;
    while(bossTiles({x:b.x+dx,y:b.y+dy}).every(([x,y])=>bOpen(x,y))){
      b.x+=dx;b.y+=dy;moved++;
      S.enemies.forEach(e=>{if(!e.rest&&bossAt(e.x,e.y)&&knockOut(e))playFx('hit',e.hx,e.hy);});
    }
    if(bossAt(S.player.x,S.player.y))bossShove();
    b.stun=b.phase===2?1:2;shake=Math.max(shake,1);Snd.play('bump');
    return;
  }
  if(b.tele.length)return; // it slammed this turn
  if(b.phase<2&&S.turn%2)return; // slow
  const p=S.player,cx=b.x+0.5,cy=b.y+0.5;
  const steps=DIRS.map(([dx,dy])=>[dx,dy,Math.abs(cx+dx-p.x)+Math.abs(cy+dy-p.y)]).sort((a,c)=>a[2]-c[2]);
  for(const [dx,dy,d] of steps){
    if(d>=Math.abs(cx-p.x)+Math.abs(cy-p.y))break;
    const t=bossTiles({x:b.x+dx,y:b.y+dy});
    if(t.every(([x,y])=>bOpen(x,y)&&!(x===p.x&&y===p.y)&&!S.enemies.some(e=>!e.rest&&e.x===x&&e.y===y))){b.x+=dx;b.y+=dy;break;}
  }
}
function bossShove(){ // he was under it when it stopped: pushed to the nearest free tile
  const p=S.player;let best=null,bd=1e9;
  for(let y=1;y<S.H-1;y++)for(let x=1;x<S.W-1;x++){
    if(!bOpen(x,y)||bossAt(x,y))continue;const d=Math.abs(x-p.x)+Math.abs(y-p.y);if(d<bd){bd=d;best=[x,y];}
  }
  if(best){p.x=best[0];p.y=best[1];}
}
function bossMovePlan(){
  const b=S.boss,p=S.player;b.pat='rest';
  if(b.stun)return;
  const inRows=p.y>=b.y&&p.y<=b.y+1,inCols=p.x>=b.x&&p.x<=b.x+1,gap=bossGap(p.x,p.y);
  if(gap<=1&&S.vanish===0){b.pat='ring';b.tele.push(...bossShape('ring'));return;}
  if((inRows||inCols)&&gap>=2&&S.vanish===0){
    const d=inRows?[Math.sign(p.x-b.x),0]:[0,Math.sign(p.y-b.y)];
    b.wind=d;b.pat='charge';
    // mark the two-tile-wide lane it will sweep, up to where it stops
    let x=b.x,y=b.y;while(bossTiles({x:x+d[0],y:y+d[1]}).every(([a,c])=>bOpen(a,c))){x+=d[0];y+=d[1];for(const t of bossTiles({x,y}))if(!bossAt(t[0],t[1]))b.tele.push(t);}
  }
}
// fairness: from where he stands, at least one move (or staying put) must be safe
function bossFair(){
  const b=S.boss,p=S.player;if(!b.tele.length)return;
  const key=(x,y)=>x+','+y,set=new Set(b.tele.map(([x,y])=>key(x,y)));
  const moves=[[0,0],...DIRS].map(([dx,dy])=>[p.x+dx,p.y+dy]).filter(([x,y])=>bOpen(x,y)&&!bossAt(x,y));
  if(moves.some(([x,y])=>!set.has(key(x,y))))return;
  // clear a step that isn't his own tile, preferring one away from the boss
  const out=moves.filter(([x,y])=>!(x===p.x&&y===p.y)).sort((a,c)=>bossGap(c[0],c[1])-bossGap(a[0],a[1]))[0]||moves[0];
  if(out)b.tele=b.tele.filter(([x,y])=>!(x===out[0]&&y===out[1]));
}

/* ----- hooks from the turn code (07) and skills (09) ----- */
// swinging into the boss with Slash ready (costs the turn); without Slash it's a wall
function bossBumpOrSlash(dx,dy){
  const p=S.player;p.face=[dx,dy];
  if(!S.armed){
    bump={t0:performance.now(),dx,dy};Snd.play('bump');
    // Mush hurts to touch (unless he's knocked out)
    if(BOSSES[S.boss.id].kind==='mush'&&!S.boss.stun){S.turn++;bossHurt();if(S.boss.life<=0){S.mode='caught';danger=[];updHud();setTimeout(()=>{shake=1;heroHidden=true;playFx('hit',p.x,p.y);setTimeout(showCaught,700);},300);}return;}
    flash('Grab a Slash to hit it');return;
  }
  M.inv.punch--;S.boss.skills++;S.armed=false;updHud();Snd.play('slash');
  cinematic=true;danger=[];
  heroAnim={kind:'swing',dir:[dx,dy],t0:performance.now()};
  setTimeout(()=>bossDamage('punch'),180);
  setTimeout(()=>{heroAnim=null;cinematic=false;if(S.boss.hp<=0)bossWon();else tryMove(0,0);},SWING_MS.reduce((a,c)=>a+c,0));
}
function bossBlast(){
  const p=S.player;S.boss.skills++;
  if(bossGap(p.x,p.y)<=2)setTimeout(()=>{bossDamage('blast');if(S.boss.hp<=0)bossWon();},250);
}
// the end of the enemy phase: knocked out? (true: the turn is over)
function bossEnd(from){
  if(S.boss.life>0)return false;
  S.mode='caught';S.armed=false;danger=[];updHud();
  startAnim(from,()=>{setTimeout(()=>{shake=1;heroHidden=true;playFx('hit',S.player.x,S.player.y);setTimeout(showCaught,700);},250);});
  return true;
}
function bossWon(){
  const b=S.boss;if(S.mode!=='play')return;
  S.mode='clear';S.armed=false;cinematic=true;danger=[];b.tele=[];S.enemies.forEach(e=>{e.rest=99;});
  Snd.play('reward');
  bossTiles().forEach(([x,y],i)=>setTimeout(()=>playFx('hit',x,y),i*160));
  setTimeout(()=>{b.gone=true;shake=1;Snd.play('burst');},700);
  setTimeout(()=>{cinematic=false;showClear();},1500);
}

/* ----- drawing ----- */
// under the characters: the marked tiles, the flash where an attack just landed, and the pickups
function bossDrawFloor(now){
  const b=S.boss;
  if(b.tele.length&&!anim){
    const a=0.35+0.2*Math.sin(now/140);
    for(const [x,y] of b.tele){
      ctx.fillStyle=`rgba(255,140,40,${a})`;ctx.fillRect(x*T,y*T,T,T);
      ctx.strokeStyle='rgba(255,200,90,0.9)';ctx.lineWidth=1;ctx.strokeRect(x*T+1.5,y*T+1.5,T-3,T-3);
    }
  }
  if(b.flash){
    const t=(now-b.flash.t0)/320;
    if(t>=1)b.flash=null;else if(t>=0){ctx.fillStyle=`rgba(255,240,200,${0.8*(1-t)})`;for(const [x,y] of b.flash.tiles)ctx.fillRect(x*T,y*T,T,T);}
  }
  // Mush's attacks: each marked tile shows how many turns are left before it lands
  if(b.bombs&&b.bombs.length&&!anim){
    ctx.font='bold 9px "Pixelify Sans", monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const bm of b.bombs){
      const near=bm.fuse<=1,a=near?0.45+0.2*Math.sin(now/90):0.28+0.1*Math.sin(now/200);
      for(const [x,y] of bm.tiles){
        ctx.fillStyle=near?`rgba(255,70,60,${a})`:`rgba(255,160,40,${a})`;ctx.fillRect(x*T,y*T,T,T);
        ctx.strokeStyle=near?'rgba(255,120,100,.95)':'rgba(255,200,90,.9)';ctx.lineWidth=1;ctx.strokeRect(x*T+1.5,y*T+1.5,T-3,T-3);
        ctx.fillStyle='#120d1c';ctx.fillText(bm.fuse,x*T+T/2+1,y*T+T/2+1);ctx.fillStyle='#fff';ctx.fillText(bm.fuse,x*T+T/2,y*T+T/2);
      }
    }
  }
  for(const [x,y,id] of b.pickups){
    const cx=x*T,cy=y*T,bob=Math.floor(now/400)%2,glow=0.18+0.1*Math.sin(now/200+x);
    const full=bossFull(id);if(full)ctx.globalAlpha=0.35; // can't carry another yet
    ctx.fillStyle=`rgba(255,255,255,${glow})`;ctx.fillRect(cx+1,cy+1+bob,14,14);
    spr(ctx,ICON_ROWS[id],cx+4,cy+4+bob,8,ICON_MAP);ctx.globalAlpha=1;
  }
}
const bossSortY=()=>(S.boss.y+1)*T;
function bossDraw(now,L){
  const b=S.boss;if(b.gone)return;
  const B=BOSSES[b.id],img0=IMG[B.sheet];if(!img0)return;
  if(B.kind==='mush')return mushDraw(now,L);
  const f=b.from&&anim?b.from:[b.x,b.y];
  let x=Math.round(L(f[0],b.x)*T),y=Math.round(L(f[1],b.y)*T);
  const angry=b.phase===2,winding=!!b.wind||(B.kind==='still'&&b.tele.length&&!anim);
  if(winding)x+=Math.floor(now/45)%2?1:-1;
  const hurt=now-b.hurtAt<160;
  const img=hurt?TINT[B.sheet+'_flash']:angry||b.wind?TINT[B.sheet+'_red']:img0;
  let fr=0;
  if(B.sheet==='thumper')fr=winding?THUMPER_MAD:[0,1,2,1][Math.floor(now/260)%4];
  else fr=b.wind?Math.floor(now/40)%3:b.stun?0:[0,0,0,1,2,1][Math.floor(now/180)%6];
  ctx.drawImage(img,fr*48,0,48,48,x-32,y-32,96,96);
  if(b.stun){ // stars circling over its head
    ctx.fillStyle='#ffe27a';
    for(let i=0;i<3;i++){const a=now/300+i*2.1;ctx.fillRect(Math.round(x+16+Math.cos(a)*10)-1,Math.round(y-4+Math.sin(a)*3)-1,3,3);}
  }
}

/* ----- Mush (Shayne's design) -----
   He hurts to touch, unless knocked out (KO: 2 turns, double damage). Marked attacks show a countdown on each tile.
   Phase 1: walks 3 steps toward you, then stops and marks a 2x2 block around you that lands after 2 turns; KO.
   Phase 2: lets 1 Windego out; walks 3 steps, then marks the ring around himself (lands next turn); KO.
   Phase 3: another Windego (2); walks 3 steps, then marks 3 blocks on you in a row (one a turn, 2 turns each),
   then rests 2 turns. Getting next to him (not while he's knocked out) sets off the ring right away; KO after it.
   b.st: walk (b.n steps left) | cast (P1: mark the block) | wait (b.n turns) | ring (mark the ring) | ringwait |
   volley (b.n blocks left) */
function mushBlock(){ // a 2x2 block with the hero in it (which corner he's in is random)
  const p=S.player,ox=p.x-(grand()<0.5?1:0),oy=p.y-(grand()<0.5?1:0),t=[];
  for(let y=oy;y<oy+2;y++)for(let x=ox;x<ox+2;x++)if(bOpen(x,y)&&!bossAt(x,y))t.push([x,y]);
  return t;
}
function mushBomb(tiles,fuse){if(tiles.length)S.boss.bombs.push({tiles,fuse});}
function mushTurn(){
  const b=S.boss,p=S.player;
  // marked attacks count down; at zero they land
  for(const bm of b.bombs){
    if(--bm.fuse>0)continue;
    const hit=new Set(bm.tiles.map(([x,y])=>x+','+y));
    b.flash={tiles:bm.tiles,t0:performance.now()+(anim?anim.dur:130)};
    if(hit.has(p.x+','+p.y))bossHurt();
    S.enemies.forEach(e=>{if(!e.rest&&hit.has(e.x+','+e.y)&&knockOut(e))setTimeout(()=>playFx('hit',e.hx,e.hy),150);});
    Snd.play('boom');
  }
  b.bombs=b.bombs.filter(bm=>bm.fuse>0);
  if(b.stun){if(--b.stun===0){b.st='walk';b.n=3;}return;}
  // phase 3: getting next to him sets off his ring
  if(b.phase===2&&bossGap(p.x,p.y)<=1&&b.st!=='ring'&&b.st!=='ringwait')b.st='ring';
  switch(b.st){
    case 'walk':
      mushStep();
      if(--b.n<=0){b.st=b.phase===0?'cast':b.phase===1?'ring':'volley';b.n=3;}
      break;
    case 'cast':mushBomb(mushBlock(),2);b.st='wait';b.n=2;break;
    case 'wait':if(--b.n<=0){if(b.phase===2){b.st='walk';b.n=3;}else b.stun=2;}break;
    case 'ring':mushBomb(bossShape('ring'),1);b.st='ringwait';b.n=1;mushFair();break;
    case 'ringwait':if(--b.n<=0)b.stun=2;break;
    case 'volley':mushBomb(mushBlock(),2);if(--b.n<=0){b.st='wait';b.n=2;}break;
  }
}
// a ring that lands next turn must leave him a step out
function mushFair(){
  const b=S.boss,p=S.player,bm=b.bombs[b.bombs.length-1];if(!bm)return;
  const set=new Set(bm.tiles.map(([x,y])=>x+','+y));
  const moves=[[0,0],...DIRS].map(([dx,dy])=>[p.x+dx,p.y+dy]).filter(([x,y])=>bOpen(x,y)&&!bossAt(x,y));
  if(moves.some(([x,y])=>!set.has(x+','+y)))return;
  const out=moves.filter(([x,y])=>!(x===p.x&&y===p.y)).sort((a,c)=>bossGap(c[0],c[1])-bossGap(a[0],a[1]))[0];
  if(out)bm.tiles=bm.tiles.filter(([x,y])=>!(x===out[0]&&y===out[1]));
}
// one step toward the hero along the shortest way round the pillars (a search over where his 2x2 body fits);
// stepping onto him is contact: he's hurt and pushed aside
function mushStep(){
  const b=S.boss,p=S.player;
  if(p.x<b.x)b.face=-1;else if(p.x>b.x+1)b.face=1;
  const fits=(x,y)=>bossTiles({x,y}).every(([a,c])=>bOpen(a,c)&&!S.enemies.some(e=>!e.rest&&e.x===a&&e.y===c));
  const covers=(x,y)=>p.x>=x&&p.x<=x+1&&p.y>=y&&p.y<=y+1;
  const key=(x,y)=>x+','+y,first=new Map([[key(b.x,b.y),null]]),q=[[b.x,b.y]];
  let goal=null;
  for(let i=0;i<q.length&&!goal;i++){
    const [x,y]=q[i];
    for(const [dx,dy] of shuffle(DIRS.slice())){
      const nx=x+dx,ny=y+dy,k=key(nx,ny);
      if(first.has(k)||!fits(nx,ny))continue;
      first.set(k,first.get(key(x,y))||[dx,dy]);q.push([nx,ny]);
      if(covers(nx,ny)){goal=k;break;}
    }
  }
  const step=goal&&first.get(goal);
  if(!step)return; // no way through (minions in the way): he waits
  b.x+=step[0];b.y+=step[1];
  if(bossAt(p.x,p.y)){bossHurt();bossShove();}
}
function mushPhaseStart(){
  const b=S.boss;if(!b.stun){b.st='walk';b.n=3;}b.bombs=[]; // a knockout in progress runs its course
  // a Windego steps out from beside him
  const spots=[];
  for(let y=b.y-1;y<=b.y+2;y++)for(let x=b.x-1;x<=b.x+2;x++)if(bOpen(x,y)&&!bossAt(x,y)&&!(x===S.player.x&&y===S.player.y)&&!S.enemies.some(e=>e.x===x&&e.y===y))spots.push([x,y]);
  const far=spots.sort((a,c)=>(Math.abs(c[0]-S.player.x)+Math.abs(c[1]-S.player.y))-(Math.abs(a[0]-S.player.x)+Math.abs(a[1]-S.player.y)))[0];
  if(far){const [x,y]=far,e={type:'chaser',x,y,hx:x,hy:y,dir:[0,0],scared:false,rest:0,charge:0,aim:null,hopped:false};S.enemies.push(e);boltIn(e);}
}
function mushDraw(now,L){
  const b=S.boss,img=IMG.mush;if(!img)return;
  const f=b.from&&anim?b.from:[b.x,b.y];
  const x=Math.round(L(f[0],b.x)*T),y=Math.round(L(f[1],b.y)*T);
  const hurt=now-b.hurtAt<160,angry=b.phase===2;
  const src=hurt?TINT.mush_flash:angry?TINT.mush_red:img;
  const winding=(b.st==='ring'||b.st==='cast'||b.st==='volley')&&!b.stun;
  const bob=b.stun?0:Math.floor(now/(winding?70:300))%2;
  ctx.save();ctx.translate(x+16,y+32);
  if(b.stun)ctx.scale(1.06,0.88);       // knocked out: squashed
  if(b.face<0)ctx.scale(-1,1);
  ctx.drawImage(src||img,-16,-48+(winding?bob:-bob),32,48);
  ctx.restore();
  if(b.stun){ctx.fillStyle='#ffe27a';for(let i=0;i<3;i++){const a=now/300+i*2.1;ctx.fillRect(Math.round(x+16+Math.cos(a)*11)-1,Math.round(y-10+Math.sin(a)*3)-1,3,3);}}
}
