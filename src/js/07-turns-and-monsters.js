/* ---------- turns ---------- */
function blocked(){return !S||S.preview||overlayOpen||cinematic||!!spot;}
function tryMove(dx,dy){
  if(blocked())return;
  if(S.mode!=='play'){resume();return;}
  if(anim){pending=[dx,dy];return;}
  const p=S.player;
  if(dx||dy){
    const nx=p.x+dx,ny=p.y+dy;
    if(S.g[ny][nx]!==0){
      p.face=[dx,dy];
      if(S.armed&&nx>0&&ny>0&&nx<S.W-1&&ny<S.H-1)return slashTree(nx,ny,dx,dy);
      bump={t0:performance.now(),dx,dy};Snd.play('bump');
      if(S.armed)flash(SKIN.slash.edge);
      return;
    }
    if(S.boss&&bossAt(nx,ny))return bossBumpOrSlash(dx,dy); // the boss arena test (19-boss.js)
    // Slash ready: moving into a monster (or any part of a worm) knocks it out
    const w=wormAt(nx,ny);
    if(w&&S.armed)return slashMonster(w,dx,dy);
    const mon=S.armed&&S.enemies.find(o=>!o.rest&&!hiddenEnemies.has(o)&&o.x===nx&&o.y===ny);
    if(mon)return slashMonster(mon,dx,dy); // (a Slyclops vanishes instead of being knocked out)
    // otherwise a worm's body is a wall (unless he's vanished) and its head is a monster
    if(w&&S.vanish===0&&!(w.x===nx&&w.y===ny)){p.face=[dx,dy];bump={t0:performance.now(),dx,dy};Snd.play('bump');return;}
  }
  const from={p:[p.x,p.y],e:S.enemies.map(e=>[e.x,e.y])};
  S.enemies.forEach(e=>e.hopped=false);
  if(dx||dy){p.x+=dx;p.y+=dy;p.face=[dx,dy];Snd.play('step');if(SKIN.winter)addPrint(from.p[0],from.p[1],dx,dy,'hero');if(SKIN.pool)addRipple(p.x,p.y);}else Snd.play('wait');
  if(S.sparks[p.y][p.x]){S.sparks[p.y][p.x]=0;S.sparksLeft--;Snd.play('spark');if(!S.practice||S.boardTest)Board.spark();}
  if(S.crate&&S.crate[0]===p.x&&S.crate[1]===p.y){
    const id=S.crate[2];M.inv[id]++;saveMeta();S.crate=null;Snd.play('item');
    popups.push({x:p.x,y:p.y,text:'+1 '+ITEMS[id].name.toLowerCase(),t0:performance.now()});
  }
  if(S.orb&&S.orb[0]===p.x&&S.orb[1]===p.y){
    S.orb=null;S.scare=Math.max(6,12-Math.floor(S.zone/2));Snd.play('orb');tipQueue.push('orb');
    S.enemies.forEach(e=>{if(!e.rest&&!isWorm(e)){e.scared=true;e.aim=null;e.wind=0;e.charge=0;e.dir=[-e.dir[0],-e.dir[1]];}});
    staggerHoppers(S.enemies.filter(e=>!e.rest));
  }
  if(S.boss){S.turn++;bossPickup();}
  // the last spark wins the zone, even if a monster is standing on it
  if(S.sparksLeft<=0)return zoneClear(from);
  if(contact(from))return caught(from);
  enemyPhase(from);
}
function zoneClear(from){
  // acorns: 10 + 2 per zone, + a set finale or swarm bonus, then +25% for a clear without getting caught
  const base=10+2*S.zone+(stageOf(S.zone)===SET_LEN?25:0)+(S.swarm?SWARM_BONUS:0);
  S.cleanBonus=S.practice||S.hit?0:Math.round(base*CLEAN_BONUS);
  S.reward=S.practice?0:base+S.cleanBonus;M.acorns+=S.reward;
  if(!S.practice){S.streakMsg=streakOnClear();S.treatMsg=treatOnClear();Compare.send();Board.push();}else if(S.boardTest)Board.push();S.mode='clear';S.armed=false;cinematic=true;stopHold&&stopHold();pending=null;
  if(S.reward)acornHold=M.acorns-S.reward; // the counter catches up as the acorns fly in on the clear screen
  saveMeta();save();updHud();danger=[];
  startAnim(from,celebrate);
}
function enemyPhase(from){
  moveEnemies(from.p[0]!==S.player.x||from.p[1]!==S.player.y);
  if(SKIN.winter)S.enemies.forEach((e,i)=>{const f=from.e[i];if(f&&!e.rest&&(f[0]!==e.x||f[1]!==e.y))addPrint(f[0],f[1],Math.sign(e.x-f[0]),Math.sign(e.y-f[1]),'mon');});
  if(SKIN.pool)S.enemies.forEach((e,i)=>{const f=from.e[i];if(f&&!e.rest&&(f[0]!==e.x||f[1]!==e.y))addRipple(e.x,e.y);}); // splashing through the Poolroom
  if(S.boss)bossTurn(from);
  if(ranOver||contact(from)){ranOver=false;return caught(from);}
  if(S.scare>0){S.scare--;if(!S.scare)S.enemies.forEach(e=>e.scared=false);}
  if(S.vanish>0){S.vanish--;if(!S.vanish)popOutOfWorm();}
  if(S.boss&&bossEnd(from))return;
  save();saveMeta();updHud();computeDanger();checkTips();startAnim(from);
}
function slashTree(nx,ny,dx,dy){
  M.inv.punch--;S.skillsUsed=(S.skillsUsed||0)+1;S.armed=false;saveMeta();updHud();Snd.play('slash');
  cinematic=true;danger=[];
  const t0=performance.now();
  heroAnim={kind:'swing',dir:[dx,dy],t0};
  setTimeout(()=>{
    S.g[ny][nx]=0;S.sparks[ny][nx]=0;buildBg();save();
    playFx('hit',nx,ny);
  },180);
  setTimeout(()=>{
    heroAnim=null;cinematic=false;
    tryMove(dx,dy);
  },SWING_MS.reduce((a,b)=>a+b,0));
}
function contact(from){
  const p=S.player;
  for(let i=0;i<S.enemies.length;i++){
    const e=S.enemies[i];
    if(e.rest||e.x!==p.x||e.y!==p.y)continue;
    if(e.scared){
      M.acorns+=2;popups.push({x:e.x,y:e.y,text:'+2 spirits',t0:performance.now()});Snd.play('eat');
      playFx('hit',e.x,e.y);sendHome(e);from.e[i]=[e.hx,e.hy];
    } else if(S.vanish>0){continue;}
    else if(S.boss){bossHurt();if(knockOut(e))from.e[i]=[e.hx,e.hy];continue;}
    else return true;
  }
  return false;
}
// Blobfish (type 'hopper') take turns: when several start charging together, each one starts a turn
// after the one before (a negative charge is a turn of waiting), so their leaps don't all land at once
function staggerHoppers(list){let k=0;for(const e of list)if(e.type==='hopper')e.charge=-(k++);}
function sendHome(e){e.dodged=false;e.daze=0;e.x=e.hx;e.y=e.hy;e.scared=false;e.rest=3;e.dir=[0,0];e.aim=null;e.charge=0;e.cool=0;e.wind=0;homeWorm(e);}
function caught(from){
  if(!S.practice){loseHeart();S.streakLost=streakOnCaught();}S.mode='caught';S.armed=false;danger=[];save();updHud();
  startAnim(from,()=>{
    shake=1;heroHidden=true;playFx('hit',S.player.x,S.player.y);Snd.play('caught');
    // showCaught: the Caught card, or with the last heart gone, the nap scene over the play area (12-nap.js)
    setTimeout(showCaught,650);
  });
}
function options(e){return DIRS.map(([dx,dy])=>[e.x+dx,e.y+dy,dx,dy]).filter(o=>S.g[o[1]][o[0]]===0&&!bossAt(o[0],o[1]));}
function isReverse(e,o){return (e.dir[0]||e.dir[1])&&o[2]===-e.dir[0]&&o[3]===-e.dir[1];}
function stepTo(e,c){e.x=c[0];e.y=c[1];e.dir=[c[2],c[3]];}
function pick(e,dm,mode,taken){
  const W=S.W,pk=S.player.x+S.player.y*W,here=dm[e.x+e.y*W];
  const scored=shuffle(options(e)).map(o=>{
    let v=dm[o[0]+o[1]*W];if(v<0)v=999;if(mode==='away')v=-v;
    if(isReverse(e,o))v+=0.5;return [o,v];
  }).sort((a,b)=>a[1]-b[1]);
  for(const [o] of scored){
    const k=o[0]+o[1]*W;
    // a chaser never steps farther from its target; if a moving monster is in the way, it waits
    if(mode==='toward'&&here>=0&&dm[k]>=here&&k!==pk)continue;
    if(!taken.has(k)||k===pk)return o;
  }
  return mode==='toward'?detour(e,taken):null;
}
function bfsAvoid(block){
  const W=S.W,H=S.H,d=new Int16Array(W*H).fill(-1),q=[S.player.x+S.player.y*W];d[q[0]]=0;let h=0;
  while(h<q.length){
    const i=q[h++],x=i%W,y=(i/W)|0;
    for(const [dx,dy] of DIRS){
      const nx=x+dx,ny=y+dy,j=nx+ny*W;
      if(nx<0||ny<0||nx>=W||ny>=H||S.g[ny][nx]!==0||d[j]>=0||block.has(j))continue;
      d[j]=d[i]+1;q.push(j);
    }
  }
  return d;
}
// if the way is plugged by a monster that isn't going anywhere (a Skelerbell waiting to charge,
// a Hopper charging up), find the shortest route around it instead of waiting forever
function detour(e,taken){
  const W=S.W,H=S.H,block=new Set();
  for(const o of S.enemies){
    if(o===e||o.rest)continue;
    if(o.type==='dasher'||(o.type==='hopper'&&o.charge<3))block.add(o.x+o.y*W);
  }
  if(!block.size)return null;
  const d=new Int16Array(W*H).fill(-1),q=[S.player.x+S.player.y*W];d[q[0]]=0;let h=0;
  while(h<q.length){
    const i=q[h++],x=i%W,y=(i/W)|0;
    for(const [dx,dy] of DIRS){
      const nx=x+dx,ny=y+dy,j=nx+ny*W;
      if(nx<0||ny<0||nx>=W||ny>=H||S.g[ny][nx]!==0||d[j]>=0||block.has(j))continue;
      d[j]=d[i]+1;q.push(j);
    }
  }
  const here=d[e.x+e.y*W];if(here<0)return null;
  for(const o of shuffle(options(e))){const k=o[0]+o[1]*W;if(d[k]>=0&&d[k]<here&&!taken.has(k))return o;}
  return null;
}
// a wanderer (and the Thumper's shuffle) keeps going forward, but if a monster blocks every way forward
// (a Skelerbell holding still, say) it bumps into it and turns around instead of waiting there forever
function wander(e,taken){
  const W=S.W,free=shuffle(options(e)).filter(o=>!taken.has(o[0]+o[1]*W));
  if(!free.length)return null;
  const fwd=free.filter(o=>!isReverse(e,o)),list=fwd.length?fwd:free;
  const straight=list.find(o=>o[2]===e.dir[0]&&o[3]===e.dir[1]);
  if(straight&&Math.random()<0.5)return straight;
  return list[0];
}
// while Little Ghost Boy is vanished, monsters have lost him: they never step closer, and
// would rather stand still than drift his way down a corridor
function lost(e,dP,taken){
  const W=S.W,p=S.player,here=dP[e.x+e.y*W];
  const opts=shuffle(options(e)).filter(o=>!taken.has(o[0]+o[1]*W)&&!(o[0]===p.x&&o[1]===p.y)&&dP[o[0]+o[1]*W]>=here);
  if(!opts.length)return null;
  const fwd=opts.filter(o=>!isReverse(e,o));
  return (fwd.length&&Math.random()<0.7?fwd:opts)[0];
}
function ambushTarget(e,dP){
  const p=S.player;if(dP[e.x+e.y*S.W]<=4)return null;
  const [fx,fy]=p.face;
  for(let k=4;k>=1;k--){
    const tx=p.x+fx*k,ty=p.y+fy*k;
    if(tx>0&&ty>0&&tx<S.W-1&&ty<S.H-1&&S.g[ty][tx]===0)return [tx,ty];
  }
  return null;
}
let ranOver=false,dashTiles=new Set();
function slide(e,taken){
  const [dx,dy]=e.aim,p=S.player,W=S.W,sx=e.x,sy=e.y;
  for(;;){
    const nx=e.x+dx,ny=e.y+dy;
    if(S.g[ny][nx]!==0)break;
    // anything in the Skelerbell's path gets knocked out and sent back to where it started
    let crash=false;
    for(const o of S.enemies){
      if(o===e||o.rest)continue;
      if(o.x!==nx||o.y!==ny){if(isWorm(o)&&o.body&&o.body.some(b=>b[0]===nx&&b[1]===ny)){for(const [x,y] of wormTiles(o))taken.delete(x+y*W);sendHome(o);setTimeout(()=>playFx('hit',nx,ny),110);}continue;}
      if(isWorm(o))for(const [x,y] of wormTiles(o))taken.delete(x+y*W);
      taken.delete(nx+ny*W);
      if(knockOut(o)){tipQueue.push('dasher_kill');setTimeout(()=>playFx('hit',nx,ny),110);}
      if(o.type==='dasher')crash=true;
    }
    // two Skelerbells colliding shatter each other: the charging one is knocked out too
    if(crash){
      e.dashFx={t0:performance.now(),dir:[dx,dy],x0:sx,y0:sy};
      sendHome(e);setTimeout(()=>{playFx('hit',nx,ny);shake=Math.max(shake,1);},160);
      return;
    }
    const here=nx===p.x&&ny===p.y;
    if(taken.has(nx+ny*W)&&!here)break;
    e.x=nx;e.y=ny;e.dir=[dx,dy];dashTiles.add(nx+ny*W);
    if(here&&S.vanish===0)ranOver=true; // it plows right through him to the end of the hall (or through his ghost, if vanished)
  }
  e.cool=1;
  e.dashFx={t0:performance.now(),dir:[dx,dy],x0:sx,y0:sy};
}
// the Hopper's leap: it flies up to three tiles (counting straight steps) in any direction, over monsters,
// gaps and walls alike, and lands on the open tile that leaves it closest to Little Ghost Boy by walking
// distance. Only the map's outer edge stops it, and it needs a free tile to land on
function hopTargets(e){
  const out=[];
  for(let y=1;y<S.H-1;y++)for(let x=1;x<S.W-1;x++){
    const m=Math.abs(x-e.x)+Math.abs(y-e.y);
    if(m>0&&m<=3&&S.g[y][x]===0)out.push([x,y]);
  }
  return out;
}
function hopLeap(e,dP,taken){
  const p=S.player,W=S.W,busy=new Set(taken);
  for(const o of S.enemies)if(o!==e&&!o.rest)for(const [x,y] of isWorm(o)?wormTiles(o):[[o.x,o.y]])busy.add(x+y*W);
  let best=null,bd=dP[e.x+e.y*W]<0?1e9:dP[e.x+e.y*W];
  for(const [x,y] of shuffle(hopTargets(e))){
    const k=x+y*W,d=dP[k];
    if(d<0||(busy.has(k)&&!(x===p.x&&y===p.y)))continue;
    if(d<bd){bd=d;best=[x,y];}
  }
  if(best){
    e.dir=[Math.sign(best[0]-e.x),Math.sign(best[1]-e.y)];e.x=best[0];e.y=best[1];
    e.landFx={t0:performance.now()+200,x:best[0],y:best[1]}; // a ring of dust as it touches down
  }
}
// the Shifter doesn't hunt Little Ghost Boy: it walks to a spot and rebuilds the maze there, opening a wall
// (or gap) beside it and sealing an open tile beside it in the same move. A spark on the sealed tile moves
// onto the new opening (it prefers spots without one). It never seals an item,
// a monster, a monster's home or him, the opening always joins up with the maze on its far side, and
// afterwards every open tile can still be reached
function floorJoined(){
  const W=S.W,g=S.g;let n=0,s=-1;
  for(let y=0;y<S.H;y++)for(let x=0;x<W;x++)if(g[y][x]===0){n++;if(s<0)s=x+y*W;}
  if(s<0)return true;
  const d=bfs(s%W,(s/W)|0);let r=0;for(let i=0;i<d.length;i++)if(d[i]>=0)r++;
  return r===n;
}
function siteOK(e,s){
  const g=S.g,[ax,ay]=s.dig,[bx,by]=s.fill,p=S.player,at=(o,x,y)=>o&&o[0]===x&&o[1]===y;
  if(g[ay][ax]!==1||g[by][bx]!==0||g[s.y][s.x]!==0)return false;
  if((p.x===bx&&p.y===by)||at(S.orb,bx,by)||at(S.crate,bx,by)||at(S.start,bx,by))return false;
  if(wormAt(bx,by)||S.enemies.some(o=>isWorm(o)&&((o.next&&o.next[0]===bx&&o.next[1]===by)||(o.hbody&&o.hbody.some(b=>b[0]===bx&&b[1]===by)))))return false;
  for(const o of S.enemies){
    if((o.x===bx&&o.y===by)||(o.hx===bx&&o.hy===by))return false;
    if(o!==e&&o.site&&((o.site.fill[0]===bx&&o.site.fill[1]===by)||(o.site.dig[0]===ax&&o.site.dig[1]===ay)||(o.site.x===bx&&o.site.y===by)))return false;
  }
  if(DIRS.filter(([dx,dy])=>g[ay+dy][ax+dx]===0&&!(ax+dx===bx&&ay+dy===by)).length<2)return false;
  g[ay][ax]=0;g[by][bx]=1;const ok=floorJoined();g[ay][ax]=1;g[by][bx]=0;
  return ok;
}
function findSite(e){
  const d=bfs(e.x,e.y),W=S.W,far=[],near=[],farS=[],nearS=[];
  for(let y=1;y<S.H-1;y++)for(let x=1;x<W-1;x++){
    const v=d[x+y*W];if(v<2)continue;
    for(const [ax,ay] of DIRS.map(([dx,dy])=>[x+dx,y+dy])){
      if(ax<1||ay<1||ax>W-2||ay>S.H-2||S.g[ay][ax]!==1)continue;
      for(const [bx,by] of DIRS.map(([dx,dy])=>[x+dx,y+dy]))
        if(S.g[by][bx]===0)(S.sparks[by][bx]?(v>=5&&v<=12?farS:nearS):(v>=5&&v<=12?far:near)).push({x,y,dig:[ax,ay],fill:[bx,by]});
    }
  }
  for(const list of [shuffle(far),shuffle(near),shuffle(farS),shuffle(nearS)])for(const s of list)if(siteOK(e,s))return s;
  return null;
}
function shifterStep(e,taken,shifts){
  if(e.site&&!siteOK(e,e.site))e.site=null;
  if(!e.site)e.site=findSite(e);
  if(!e.site){const c=wander(e,taken);if(c)stepTo(e,c);return;}
  if(e.x===e.site.x&&e.y===e.site.y){e.stuck=0;shifts.push(e);return;}
  // straight down the shortest path, worked out fresh every turn, so it reroutes when the maze changes.
  // If its spot gets cut off or the way round grows too long, it picks a new spot;
  // if monsters block the way for two turns running, it gives up on that spot too (it tramples Little Ghost Boy, though)
  const W=S.W,pk=S.player.x+S.player.y*W;
  let dm=bfs(e.site.x,e.site.y);
  if(dm[e.x+e.y*W]<0||dm[e.x+e.y*W]>16||(e.stuck||0)>=2){
    e.stuck=0;e.site=null;e.site=findSite(e);
    if(!e.site){const c=wander(e,taken);if(c)stepTo(e,c);return;}
    if(e.x===e.site.x&&e.y===e.site.y){shifts.push(e);return;}
    dm=bfs(e.site.x,e.site.y);
  }
  const here=dm[e.x+e.y*W];
  const c=shuffle(options(e)).filter(o=>{const k=o[0]+o[1]*W;return dm[k]>=0&&dm[k]<here&&(!taken.has(k)||k===pk);})[0];
  if(c){stepTo(e,c);e.stuck=0;}else e.stuck=(e.stuck||0)+1;
}
function shiftMaze(e){
  const s=e.site;e.site=null;
  if(!s||!siteOK(e,s))return;
  const [ax,ay]=s.dig,[bx,by]=s.fill;
  S.g[ay][ax]=0;S.g[by][bx]=1;S.sparks[ay][ax]=S.sparks[by][bx];S.sparks[by][bx]=0;buildBg();
  e.dir=[Math.sign(ax-e.x),Math.sign(ay-e.y)];
  Snd.play('shift');shake=Math.max(shake,0.5);tipQueue.push('shifter_shift');
  const now=performance.now();
  for(const [x,y] of [[ax,ay],[bx,by]])effects.push({kind:'ring',x:x*T+8,y:y*T+8,t0:now,hooks:{},fired:new Set(),col:COL.shifter,size:14});
}
function losDir(e,p){
  if((e.x!==p.x&&e.y!==p.y)||(e.x===p.x&&e.y===p.y))return null;
  const dx=Math.sign(p.x-e.x),dy=Math.sign(p.y-e.y);
  let x=e.x+dx,y=e.y+dy;
  while(x!==p.x||y!==p.y){if(S.g[y][x]!==0)return null;x+=dx;y+=dy;}
  return [dx,dy];
}
function setAims(){
  for(const e of S.enemies){
    if(e.type!=='dasher')continue;
    if(e.wind>0&&e.aim&&!e.rest&&!e.scared&&(S.vanish===0||e.wind===2))continue; // already committed to this charge
    e.aim=null;e.wind=0;
    if(e.rest||e.scared||S.vanish>0||e.cool>0)continue;
    e.aim=losDir(e,S.player);if(e.aim){e.wind=1;Snd.play('alert');}
  }
}
function moveEnemies(playerMoved){
  S.turn++;
  const p=S.player,W=S.W,dP=bfs(p.x,p.y),taken=new Set(),hidden=S.vanish>0;
  const startPos=S.enemies.map(e=>[e.x,e.y,e.rest]),slams=[],shifts=[];
  dashTiles.clear();
  // worms crawl first (their next tile was shown last turn); then all their tiles are claimed, so nobody walks in
  for(const e of S.enemies)if(isWorm(e)){e.pbody=e.body?e.body.map(b=>b.slice()):null;if(!e.rest)wormStep(e);}
  // monsters that hold still this turn claim their tiles up front, so nobody walks into them,
  // and chasers plan their route around them instead of queueing behind them
  const still=new Set();
  for(const e of S.enemies)if(isWorm(e)&&!e.rest)for(const [x,y] of wormTiles(e)){taken.add(x+y*W);still.add(x+y*W);}
  for(const e of S.enemies){
    if(e.rest||e.scared)continue;
    if(e.type==='dasher'||(e.type==='hopper'&&(e.charge<3||hidden))||(e.type==='thumper'&&(e.wind>0||e.cool>0||S.turn%2===1))
      ||(e.type==='lurker'&&S.turn%2===1&&!hidden)||e.daze){taken.add(e.x+e.y*W);still.add(e.x+e.y*W);}
  }
  const dS=still.size?bfsAvoid(still):dP;
  const mapFor=e=>{
    if(dS===dP)return dP;
    if(dS[e.x+e.y*W]>=0||options(e).some(o=>dS[o[0]+o[1]*W]>=0))return dS;
    return dP;
  };
  for(const e of S.enemies){
    const k0=e.x+e.y*W;
    if(e.rest>0){
      // a vanished Slyclops comes back where he was, a turn late if someone's standing there, then is dazed a turn
      if(e.dodged){
        if(e.rest===1&&((S.player.x===e.x&&S.player.y===e.y)||taken.has(k0)||wormAt(e.x,e.y)))continue;
        e.rest--;
        if(!e.rest){e.dodged=false;e.daze=2;e.backAt=performance.now();taken.add(k0);} // fades back in (no bolt)
        continue;
      }
      e.rest--;taken.add(k0);
      if(!e.rest){boltIn(e);spawnSquash(e);if(isWorm(e))for(const [x,y] of wormTiles(e))taken.add(x+y*W);}
      continue;
    }
    if(e.daze&&!e.scared){taken.add(k0);continue;} // dazed: stands still
    if(isWorm(e))continue; // already crawled
    if(e.scared){
      if(S.turn%2===0){const c=pick(e,dP,'away',taken);if(c)stepTo(e,c);}
    } else if(e.type==='thumper'){
      // heard something last turn (1) -> winds up this turn (2) -> slams once everyone has moved
      if(e.wind===2)slams.push(e);
      else if(e.wind===1){e.wind=2;Snd.play('windup');}
      else if(e.cool>0)e.cool--;
      // its shuffle never bumps into Little Ghost Boy: holding still really does keep him safe from it
      else if(S.turn%2===0){const tk=new Set(taken);tk.add(p.x+p.y*W);const c=wander(e,tk);if(c)stepTo(e,c);}
    } else if(e.type==='shifter'){
      // it ignores Little Ghost Boy (and Vanish): it's busy with its building work
      shifterStep(e,taken,shifts);
    } else if(e.type==='dasher'){
      // a locked-on Skelerbell waits for everyone else, then charges below
      if(!(e.aim&&(!hidden||e.wind===2))&&e.cool>0)e.cool--;
    } else if(e.type==='hopper'){
      if(!hidden){
        if(e.charge<3)e.charge++;
        else{
          e.charge=0;e.hopped=true;Snd.play('hop');
          hopLeap(e,dP,taken);
        }
      }
    } else if(hidden){
      const c=lost(e,dP,taken);if(c)stepTo(e,c);
    } else if(e.type==='lurker'){
      if(S.turn%2===0){const c=pick(e,mapFor(e),'toward',taken);if(c)stepTo(e,c);}
    } else {
      let c;
      if(e.type==='ambusher'){const t=ambushTarget(e,dP);c=pick(e,t?bfs(t[0],t[1]):dP,'toward',taken);}
      else if(e.type==='wanderer')c=dP[k0]<=5?pick(e,mapFor(e),'toward',taken):wander(e,taken);
      else c=pick(e,mapFor(e),'toward',taken);
      if(c)stepTo(e,c);
    }
    taken.add(e.x+e.y*W);
  }
  // nobody shares a tile: if a monster stepped onto one whose owner then couldn't move away, it steps back
  for(let pass=0;pass<3;pass++){
    let fixed=false;
    const at=new Map();
    S.enemies.forEach((e,i)=>{
      if(e.rest)return;
      for(const [x,y] of isWorm(e)?wormTiles(e):[[e.x,e.y]]){const k=x+y*W;(at.get(k)||at.set(k,[]).get(k)).push(i);}
    });
    for(const [,ids] of at){
      if(ids.length<2)continue;
      for(const i of ids){
        const e=S.enemies[i],[sx,sy]=startPos[i];
        if(isWorm(e)||(e.x===sx&&e.y===sy))continue; // the one that moved goes back
        if(at.has(sx+sy*W)&&at.get(sx+sy*W).some(j=>j!==i))continue;
        e.x=sx;e.y=sy;e.dir=[0,0];fixed=true;break;
      }
    }
    if(!fixed)break;
  }
  // Skelerbells charge last, after everyone else has stepped, so any monster in the lane gets hit
  for(const e of S.enemies){
    if(e.type!=='dasher'||e.rest||e.scared)continue;
    // (a Skelerbell already red and shaking charges even if he vanished: it's committed)
    if(e.aim&&(!hidden||e.wind===2)){
      // two warning turns: it notices you (wind 1), then turns red and shakes (wind 2), then charges
      if(e.wind===1){e.wind=2;Snd.play('windup');continue;}
      taken.delete(e.x+e.y*W);slide(e,taken);Snd.play('dash');taken.add(e.x+e.y*W);
    }
    e.aim=null;e.wind=0;
  }
  // Thumpers slam last too, so anything that wandered into the shockwave gets hit
  for(const e of slams)if(!e.rest&&!e.scared)thump(e);
  // Shifters rebuild last, once everyone is where they'll end the turn, so nobody gets walled in
  for(const e of shifts)if(!e.rest&&!e.scared)shiftMaze(e);
  for(const e of S.enemies)if(e.daze)e.daze--; // a Slyclops' daze lasts the turn after he reappears
  // worms decide where they're heading next, now that the maze and everyone have settled
  for(const e of S.enemies)if(isWorm(e))planWorm(e);
  // then they listen: anything that moved within two steps this turn is heard
  S.enemies.forEach((e,i)=>{
    if(e.type!=='thumper'||e.rest||e.scared||e.wind||e.cool)return;
    const d=bfs(e.x,e.y),near=(x,y)=>{const v=d[x+y*W];return v>0&&v<=2;};
    const heardHero=playerMoved&&!hidden&&near(p.x,p.y);
    const heardMonster=S.enemies.some((o,j)=>o!==e&&!o.rest&&!startPos[j][2]&&(o.x!==startPos[j][0]||o.y!==startPos[j][1])&&near(o.x,o.y));
    if(heardHero||heardMonster){e.wind=1;Snd.play('hear');}
  });
  setAims();
}
// the Thumper's slam: every creature within two steps of open ground is knocked out, other monsters
// included; walls block the shockwave. Afterwards it's dizzy for a turn
function thumpArea(e){
  const d=bfs(e.x,e.y),out=[];
  for(let i=0;i<d.length;i++)if(d[i]>=0&&d[i]<=2)out.push([i%S.W,(i/S.W)|0]);
  return out;
}
function thump(e){
  const W=S.W,area=new Set(thumpArea(e).map(([x,y])=>x+y*W)),p=S.player;
  e.wind=0;e.cool=1;
  effects.push({kind:'blast',x:e.x*T+8,y:e.y*T+8,t0:performance.now(),hooks:{},fired:new Set()});
  Snd.play('thump');shake=Math.max(shake,1);
  for(const o of S.enemies){
    if(o===e||o.rest||!(isWorm(o)?wormTiles(o):[[o.x,o.y]]).some(([x,y])=>area.has(x+y*W)))continue;
    const x=o.x,y=o.y;if(!knockOut(o))continue;tipQueue.push('thumper_kill');setTimeout(()=>playFx('hit',x,y),120);
  }
  if(S.vanish===0&&area.has(p.x+p.y*W))ranOver=true;
}
function computeDanger(){
  danger=[];
  if(!S||S.preview||S.mode!=='play'||cinematic)return;
  const ghost=S.vanish>0; // vanished: monsters can't hurt him, so only show what can still hit other monsters
  const p=S.player,nt=S.turn+1;
  // a monster coming back next turn: its home tile(s) are dangerous (it knocks out whatever is standing there)
  if(!ghost)for(const e of S.enemies)if(e.rest===1&&!e.dodged)for(const [x,y] of respawnTiles(e))danger.push([x,y,1]);
  for(const e of S.enemies){
    if(e.rest||e.scared)continue;
    if(ghost&&!isWorm(e)&&!(e.type==='dasher'&&e.wind===2&&e.aim))continue;
    if(e.daze)continue; // a dazed Slyclops won't move
    if(isWorm(e)){
      if(!e.next)planWorm(e);
      if(e.next)danger.push([e.next[0],e.next[1],1]);
      continue;
    }
    if(e.type==='dasher'){
      if(!e.aim||e.wind<2)continue; // the lane only lights up the turn before it charges
      let x=e.x+e.aim[0],y=e.y+e.aim[1];
      while(S.g[y][x]===0){danger.push([x,y,1]);x+=e.aim[0];y+=e.aim[1];}
      continue;
    }
    if(e.type==='thumper'){
      if(e.wind===2)for(const [x,y] of thumpArea(e))danger.push([x,y,1]);
      continue;
    }
    if(e.type==='hopper'){
      if(e.charge<3||Math.abs(e.x-p.x)+Math.abs(e.y-p.y)>8)continue;
      for(const [x,y] of hopTargets(e))danger.push([x,y,0]);
      continue;
    }
    if(e.type==='lurker'&&nt%2===1)continue;
    if(Math.abs(e.x-p.x)+Math.abs(e.y-p.y)>5)continue;
    for(const o of options(e))danger.push([o[0],o[1],0]);
  }
}

