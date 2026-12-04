/* ---------- the Worm (type 'worm') ----------
   Three tiles long to start: a head (e.x, e.y) and a body (e.body: the tiles behind the head, ending with the tail).
   Each monster its head eats adds a segment, up to WORM_MAX; knocked out (or everyone reset after a catch), it's 3 again. It never chases:
   every turn it crawls one tile, following the tunnel. At a junction it picks a way (straight more often); at a
   dead end it digs one tile forward, or to a side if forward is the outer wall, which it never digs. Where it's
   heading next is decided a turn ahead (e.next) and shown as a red tile.
   Its head eats whatever is on that tile: another monster (sent home), another worm (any part of it), or Little Ghost
   Boy (caught, unless he's vanished). Its body hurts nobody: it's a moving wall for him and for monsters.
   It's knocked out (sent home, back in 3 turns) by a Skelerbell's dash or a Thumper's slam through any part of it,
   a Boo blast, a Slash (swing into any part of it with Slash ready), or a monster coming back to life on one of its
   tiles. When it comes back to life itself, anything on its tiles is knocked out, Little Ghost Boy included.
   The orb doesn't scare it: it's a worm. If Vanish runs out while he's inside it, he pops out to the nearest free tile. */
const isWorm=e=>e.type==='worm';
const WORM_MAX=8; // the longest a Fleshworm can grow, head included (it starts at 3)
const wormTiles=e=>[[e.x,e.y],...(e.body||[])];
// the live worm with a tile at (x,y): any part, or only the body
function wormAt(x,y,bodyOnly){
  for(const e of S.enemies){
    if(!isWorm(e)||e.rest||!e.body)continue;
    if(!bodyOnly&&e.x===x&&e.y===y)return e;
    if(e.body.some(b=>b[0]===x&&b[1]===y))return e;
  }
  return null;
}
// give each worm a 3-tile starting spot along open tiles (its home is the head; the body trails behind).
// avoid: tile keys it mustn't sit on. A worm with no room becomes a Windego
function placeWorms(st,avoid){
  const W=st.W,g=st.g,free=(x,y)=>g[y]&&g[y][x]===0&&!avoid.has(x+y*W);
  for(const e of st.enemies){
    if(!isWorm(e)||e.hbody)continue;
    let done=false;
    for(const [dx,dy] of shuffle(DIRS.slice())){
      const b1=[e.hx-dx,e.hy-dy];if(!free(b1[0],b1[1]))continue;
      for(const [ex,ey] of shuffle(DIRS.slice())){
        const b2=[b1[0]-ex,b1[1]-ey];
        if((b2[0]===e.hx&&b2[1]===e.hy)||!free(b2[0],b2[1]))continue;
        e.hbody=[b1,b2];e.hdir=[dx,dy];avoid.add(b1[0]+b1[1]*W);avoid.add(b2[0]+b2[1]*W);done=true;break;
      }
      if(done)break;
    }
    if(!done){e.type='chaser';continue;}
    homeWorm(e);
  }
}
function homeWorm(e){
  if(!isWorm(e)||!e.hbody)return;
  e.x=e.hx;e.y=e.hy;e.body=e.hbody.map(b=>b.slice());e.dir=e.hdir.slice();e.next=null;e.pbody=null;
}
// decide (and remember) the tile the head moves to next turn
function planWorm(e,again){
  e.next=null;
  if(e.rest||!e.body)return;
  const W=S.W,H=S.H,[dx,dy]=e.dir,own=new Set(e.body.map(b=>b[0]+b[1]*W));
  const inner=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1;
  const cand=[[dx,dy],[dy,-dx],[-dy,dx]].map(([a,b])=>[e.x+a,e.y+b,a,b]).filter(([x,y])=>!own.has(x+y*W)&&x>=0&&y>=0&&x<W&&y<H);
  const open=cand.filter(([x,y])=>S.g[y][x]===0);
  let c=null;
  if(open.length){
    const fwd=open.find(o=>o[2]===dx&&o[3]===dy),turns=shuffle(open.filter(o=>o!==fwd));
    c=fwd&&(!turns.length||Math.random()<0.6)?fwd:turns[0];
  }else{
    const dig=cand.filter(([x,y])=>inner(x,y));
    c=dig.find(o=>o[2]===dx&&o[3]===dy)||shuffle(dig)[0]||null;
  }
  if(!c&&!again){
    // boxed in on three sides by the outer wall and itself: it turns around, the tail becoming the head
    const t=wormTiles(e).reverse();
    e.x=t[0][0];e.y=t[0][1];e.body=t.slice(1);e.dir=[t[0][0]-t[1][0],t[0][1]-t[1][1]];
    return planWorm(e,true);
  }
  e.next=c?[c[0],c[1]]:null;
}
// knock out everything (but the worm) on tile (x,y); returns true if Little Ghost Boy was there.
// e.ate counts the monsters knocked out (its head's meals make it grow)
function wormEats(e,x,y,eatHero){
  for(const o of S.enemies){
    if(o===e||o.rest)continue;
    const hit=(o.x===x&&o.y===y)||(isWorm(o)&&o.body&&o.body.some(b=>b[0]===x&&b[1]===y));
    if(!hit)continue;
    if(!knockOut(o))continue; // a Slyclops dodges it
    setTimeout(()=>playFx('hit',x,y),90);tipQueue.push('worm_eat');e.ate=(e.ate||0)+1;
  }
  return eatHero&&S.player.x===x&&S.player.y===y&&S.vanish===0;
}
function wormStep(e){
  if(!e.next)planWorm(e);
  if(!e.next)return;
  const [nx,ny]=e.next,W=S.W;
  if(nx<=0||ny<=0||nx>=W-1||ny>=S.H-1){if(S.g[ny][nx]!==0){planWorm(e);return;}}
  if(S.g[ny][nx]!==0){
    // a dead end: it chews through the wall (the tile it's about to enter)
    S.g[ny][nx]=0;S.sparks[ny][nx]=0;buildBg();Snd.play('shift');
    effects.push({kind:'ring',x:nx*T+8,y:ny*T+8,t0:performance.now(),hooks:{},fired:new Set(),col:COL.worm,size:12});
  }
  e.ate=0;
  if(wormEats(e,nx,ny,true))ranOver=true;
  // every monster it eats adds a segment (up to WORM_MAX): the tail stays where it was while the rest moves up
  const t=wormTiles(e),grow=e.ate>0&&t.length<WORM_MAX;
  e.dir=[nx-e.x,ny-e.y];e.x=nx;e.y=ny;e.body=t.slice(0,grow?t.length:t.length-1);
  if(grow){Snd.play('eat');const [tx,ty]=t[t.length-1];popups.push({x:tx,y:ty,text:'+1',t0:performance.now()});}
  e.ate=0;e.next=null;
}
// a creature came back to life on its home tile: if a worm is lying there, the worm is knocked out
function spawnSquash(e){
  if(isWorm(e)){
    // the worm itself came back: everything on its three tiles is knocked out
    for(const [x,y] of wormTiles(e))if(wormEats(e,x,y,true))ranOver=true;
    planWorm(e);
    return;
  }
  const w=wormAt(e.x,e.y);
  if(w&&w!==e){const x=e.x,y=e.y;sendHome(w);setTimeout(()=>playFx('hit',x,y),90);}
}
// Vanish ended while he's inside a worm: he pops out to the nearest free tile
function popOutOfWorm(){
  const p=S.player;if(!wormAt(p.x,p.y))return;
  const busy=new Set();for(const o of S.enemies)if(!o.rest)for(const [x,y] of isWorm(o)?wormTiles(o):[[o.x,o.y]])busy.add(x+y*S.W);
  const d=bfs(p.x,p.y);let best=-1,bd=1e9;
  for(let i=0;i<d.length;i++)if(d[i]>0&&d[i]<bd&&!busy.has(i)){bd=d[i];best=i;}
  if(best<0)return;
  p.x=best%S.W;p.y=(best/S.W)|0;Snd.play('wait');
}
// swinging into a monster (any part of a worm) with Slash ready knocks it out (then he steps into the space)
function slashMonster(w,dx,dy){
  M.inv.punch--;S.skillsUsed=(S.skillsUsed||0)+1;S.armed=false;saveMeta();updHud();Snd.play('slash');
  cinematic=true;danger=[];
  heroAnim={kind:'swing',dir:[dx,dy],t0:performance.now()};
  setTimeout(()=>{const x=S.player.x+dx,y=S.player.y+dy;if(knockOut(w))playFx('hit',x,y);save();},180);
  setTimeout(()=>{heroAnim=null;cinematic=false;tryMove(dx,dy);},SWING_MS.reduce((a,b)=>a+b,0));
}
