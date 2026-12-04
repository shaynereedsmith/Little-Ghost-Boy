/* ---------- maze ---------- */
/* zones come in sets of 10: each set starts gentle and ramps up slowly, and each new set starts a notch harder.
   in set 1: stages 1-3 are one Windego in a small maze, 4-6 add a Skelerbell, 7-9 add a third monster, 10 has four */
const SET_LEN=10;
const SIZES=[[9,11],[11,13],[11,15],[13,17],[15,19],[15,21]];
const UNLOCK=[['chaser',1],['dasher',4],['hopper',11],['thumper',16],['shifter',21],['worm',31],['slyclops',41],['lurker',51]]; // (the Wanderer's slot went to the Worm, the Ambusher's to the Slyclops)
const setOf=z=>Math.floor((z-1)/SET_LEN)+1,stageOf=z=>(z-1)%SET_LEN+1,zoneLabel=z=>setOf(z)+'-'+stageOf(z);
function zoneSize(z){
  const s=setOf(z),p=stageOf(z)-1,i=Math.min(5,Math.floor(p/3)+Math.min(3,s-1));
  return {W:SIZES[i][0],H:SIZES[i][1]};
}
/* swarm zones: from set 2 on, one stage per set (somewhere in 4-9, fixed per set) is packed with one kind
   of monster the player has already met, plus a Windego or two. It has one more monster than usual
   (Skelerbells don't get the extra one: a lane full of them is brutal) and pays a bonus */
const SWARM_TYPES=['dasher','hopper','thumper','shifter'],SWARM_BONUS=15,CLEAN_BONUS=0.25; // +25% acorns for not getting caught
function swarmFor(z){
  const s=setOf(z);if(s<2||stageOf(z)!==4+Math.floor(hash(s,7,13)*6))return null;
  const met=UNLOCK.filter(u=>u[1]<z&&SWARM_TYPES.includes(u[0])).map(u=>u[0]);
  return met.length?met.reverse()[s%met.length]:null; // rotates through them set by set, so it varies
}
function rosterFor(z){
  const s=setOf(z),p=stageOf(z)-1,n=Math.min(8,1+Math.floor(p/3)+(s-1));
  const sw=swarmFor(z);
  if(sw){
    const m=Math.min(9,n+(sw==='dasher'?0:1)),wind=m>=5?2:1;
    return Array.from({length:m},(_,i)=>i<wind?'chaser':sw);
  }
  const open=UNLOCK.filter(u=>u[1]<=z).map(u=>u[0]),out=['chaser'];
  for(let i=1;i<n;i++)out.push(open[open.length-1-((i-1)%open.length)]);
  return out;
}
function genMaze(W,H){
  const g=Array.from({length:H},()=>Array(W).fill(1));
  const stack=[[1,1]];g[1][1]=0;
  while(stack.length){
    const [x,y]=stack[stack.length-1];
    const opts=shuffle([[2,0],[-2,0],[0,2],[0,-2]]).filter(([dx,dy])=>{
      const nx=x+dx,ny=y+dy;return nx>0&&ny>0&&nx<W-1&&ny<H-1&&g[ny][nx]===1;});
    if(!opts.length){stack.pop();continue;}
    const [dx,dy]=opts[0];g[y+dy/2][x+dx/2]=0;g[y+dy][x+dx]=0;stack.push([x+dx,y+dy]);
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(g[y][x]!==0)continue;
    const walls=DIRS.filter(([dx,dy])=>g[y+dy][x+dx]===1);
    if(walls.length<3)continue;
    const opts=shuffle(walls.filter(([dx,dy])=>{const wx=x+dx,wy=y+dy;
      return wx>0&&wy>0&&wx<W-1&&wy<H-1&&g[y+2*dy]?.[x+2*dx]===0;}));
    if(opts.length){const [dx,dy]=opts[0];g[y+dy][x+dx]=0;}
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(g[y][x]!==1)continue;
    const h=g[y][x-1]===0&&g[y][x+1]===0&&g[y-1][x]===1&&g[y+1][x]===1;
    const v=g[y-1][x]===0&&g[y+1][x]===0&&g[y][x-1]===1&&g[y][x+1]===1;
    if((h||v)&&Math.random()<0.1)g[y][x]=0;
  }
  return g;
}
function bfs(sx,sy){
  const W=S.W,H=S.H,g=S.g,d=new Int16Array(W*H).fill(-1);
  const q=[sx+sy*W];d[q[0]]=0;let h=0;
  while(h<q.length){
    const i=q[h++],x=i%W,y=(i/W)|0;
    for(const [dx,dy] of DIRS){
      const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;
      const j=nx+ny*W;if(g[ny][nx]===0&&d[j]<0){d[j]=d[i]+1;q.push(j);}
    }
  }
  return d;
}
function makeZone(z){
  const {W,H}=zoneSize(z),g=genMaze(W,H);
  const cx=W>>1,cy=H-2;let start=null,bd=1e9;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(g[y][x]===0){
    const dd=Math.abs(x-cx)+Math.abs(y-cy)*1.2;if(dd<bd){bd=dd;start=[x,y];}
  }
  S={W,H,g};const d=bfs(start[0],start[1]);
  let maxD=0;const floors=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(g[y][x]===0){const v=d[x+y*W];floors.push([x,y,v]);if(v>maxD)maxD=v;}
  const types=rosterFor(z),homes=[];
  for(const f of shuffle(floors.filter(f=>f[2]>=maxD*0.55))){
    if(homes.length>=types.length)break;
    if(homes.every(h=>Math.abs(h[0]-f[0])+Math.abs(h[1]-f[1])>=4))homes.push(f);
  }
  for(const f of floors.filter(f=>f[2]>=maxD*0.4).sort((a,b)=>b[2]-a[2])){
    if(homes.length>=types.length)break;
    if(!homes.some(h=>h[0]===f[0]&&h[1]===f[1]))homes.push(f);
  }
  const enemies=homes.map((h,i)=>({type:types[i],x:h[0],y:h[1],hx:h[0],hy:h[1],dir:[0,0],scared:false,rest:0,charge:0,aim:null,hopped:false}));
  staggerHoppers(enemies);
  // worms need room for their bodies: two tiles trailing behind the head, clear of every other home and the start
  const avoid=new Set([start[0]+start[1]*W,...homes.map(h=>h[0]+h[1]*W)]);
  placeWorms({W,g,enemies},avoid);
  const isHome=f=>avoid.has(f[0]+f[1]*W);
  const mid=shuffle(floors.filter(f=>f[2]>=maxD*0.3&&f[2]<=maxD*0.75&&!isHome(f)));
  const orb=(setOf(z)<=2||stageOf(z)<=7)&&mid[0]?[mid[0][0],mid[0][1]]:null;
  const cs=mid[1]||null;
  const crate=cs?[cs[0],cs[1],ITEM_IDS[rnd(3)]]:null;
  const sparks=g.map(r=>r.map(c=>c===0?1:0));
  sparks[start[1]][start[0]]=0;
  if(orb)sparks[orb[1]][orb[0]]=0;
  if(crate)sparks[crate[1]][crate[0]]=0;
  let total=0;sparks.forEach(r=>r.forEach(v=>total+=v));
  return {zone:z,swarm:swarmFor(z),W,H,g,seed:rnd(1e9),sparks,sparksLeft:total,sparksTotal:total,orb,crate,start,
    player:{x:start[0],y:start[1],face:[0,1]},enemies,scare:0,vanish:0,turn:0,mode:'play',armed:false,reward:0};
}

