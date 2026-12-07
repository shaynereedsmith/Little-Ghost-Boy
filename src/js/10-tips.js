/* ---------- contextual tips ----------
   Explains a monster the first time its trick matters, and suggests a skill when it would really help.
   Pattern tips show once or twice; skill tips can come back now and then.
   A tip pauses the game (it's turn-based, so nothing is missed): the board dims except what the tip is about
   (its focus: tiles and characters), the skill buttons it mentions light up, and a tap anywhere carries on. */
const TIPS={
  cornered:{max:3,text:()=>{
    const o=[M.inv.vanish>0&&'Vanish lets monsters pass right through you',M.inv.blast>0&&'Boo blast sends nearby monsters back to their corners',M.inv.punch>0&&'Slash knocks out a monster next to you'].filter(Boolean);
    return `You’re cornered! ${o.length>1?o.slice(0,-1).join(', ')+', or '+o[o.length-1].replace(/^./,c=>c.toLowerCase()):o[0]||''}.`;}},
  blast_pair:{max:2,text:()=>'Two monsters are close together. One Boo blast sends both back to where they started.'},
  slash_lane:{max:2,text:()=>`Stuck in a Skelerbell’s lane? Use Slash on the side to ${SKIN.rows?'build a way out':'cut a way out'} before it charges.`},
  dasher_lock:{max:2,text:()=>'A Skelerbell spotted you! Next turn it turns red and shakes, then it charges down the whole lane. Get out of its line.'},
  dasher_kill:{max:1,text:()=>'A Skelerbell’s charge knocks out anything in its lane, monsters included. Lure them into its path!'},
  thumper_hear:{max:2,text:()=>'A Thumper heard something! It’s blind, but it hears anything that moves within two steps. Next turn it winds up, then it slams everything nearby. Get two steps away.'},
  thumper_kill:{max:1,text:()=>'A Thumper’s slam knocks out monsters too. Lure them close and let it do the work!'},
  shifter:{max:2,text:()=>'A Shifter! It doesn’t chase you: it walks to the marked tiles, then opens one up and closes the other off. New shortcuts work for you and the monsters alike.'},
  shifter_shift:{max:1,text:()=>'The Shifter rebuilt the maze! If it closes a tile with a spark, the spark moves onto the new opening, so every spark can still be reached.'},
  dasher_cool:{max:1,text:()=>'The Skelerbell is dizzy after charging, so it can’t lock on again for a turn. Use it to get away.'},
  hopper_ready:{max:2,text:()=>'The Blobfish’s pips are full: next turn it leaps up to three tiles toward you, even over walls and gaps. Get out of the red tiles.'},
  danger_tiles:{max:1,text:()=>'Red tiles show where a nearby monster can step next turn. Avoid ending your move on them.'},
  orb:{max:1,text:()=>'Spooked! For a few turns, monsters flee from you. Catch them for spirits before it wears off.'},
  ambusher:{max:1,text:()=>'The Ambusher heads for where you’re going, not where you are. Doubling back can shake it.'},
  lurker:{max:1,text:()=>'Lurkers only move every other turn. You can outpace them, but they never stop following.'},
  worm:{max:2,text:()=>'The Fleshworm just crawls forward and digs through dead ends. Its body is a wall, but stay off the red tile in front of its head!'},
  worm_eat:{max:1,text:()=>'The Fleshworm eats monsters too! Lead them into its path.'},
  slyclops:{max:1,text:()=>'The Slyclops vanishes whenever something is about to hit him. Hit him while he’s dazed, just after he comes back!'},
  slyclops_dodge:{max:2,text:()=>'Poof! He’ll be back in the same spot in a few turns, dazed for a turn. That’s when he can be hit.'},
  wanderer:{max:1,text:()=>'Wanderers drift around until you get close, then they give chase. Give them a wide berth.'}
};
/* what each tip points at: tiles [x,y] and characters ('hero' or a monster), plus the skill buttons it mentions */
const near=(e,n)=>Math.abs(e.x-S.player.x)+Math.abs(e.y-S.player.y)<=n;
const liveMons=()=>S.enemies.filter(e=>!e.rest&&!hiddenEnemies.has(e));
function laneTiles(e){ // a Skelerbell's lane: from it to the first wall along where it's looking
  const out=[],d=e.aim;if(!d)return out;
  let x=e.x+d[0],y=e.y+d[1];
  while(S.g[y]&&S.g[y][x]===0){out.push([x,y]);x+=d[0];y+=d[1];}
  return out;
}
const nearDanger=n=>danger.filter(([x,y])=>Math.abs(x-S.player.x)+Math.abs(y-S.player.y)<=n).map(([x,y])=>[x,y]);
const TIP_FOCUS={
  cornered:()=>({mons:liveMons().filter(e=>!e.scared&&near(e,3)),tiles:nearDanger(2),items:['vanish','blast','punch']}),
  blast_pair:()=>({mons:liveMons().filter(e=>Math.max(Math.abs(e.x-S.player.x),Math.abs(e.y-S.player.y))<=2),items:['blast']}),
  slash_lane:()=>{const ds=liveMons().filter(e=>e.type==='dasher'&&e.aim);
    const p=S.player,side=ds[0]&&ds[0].aim[0]?[[0,-1],[0,1]]:[[-1,0],[1,0]];
    return {mons:ds,tiles:ds.flatMap(laneTiles).concat(side.map(([dx,dy])=>[p.x+dx,p.y+dy])),items:['punch']};},
  dasher_lock:()=>{const ds=liveMons().filter(e=>e.type==='dasher'&&e.aim);return {mons:ds,tiles:ds.flatMap(laneTiles)};},
  dasher_kill:()=>({mons:liveMons().filter(e=>e.type==='dasher')}),
  dasher_cool:()=>({mons:liveMons().filter(e=>e.type==='dasher'&&e.cool>0)}),
  thumper_hear:()=>{const ts=liveMons().filter(e=>e.type==='thumper'&&e.wind>0);return {mons:ts,tiles:ts.flatMap(thumpArea)};},
  thumper_kill:()=>({mons:liveMons().filter(e=>e.type==='thumper')}),
  shifter:()=>{const ss=liveMons().filter(e=>e.type==='shifter'&&e.site);return {mons:ss,tiles:ss.flatMap(e=>[e.site.dig,e.site.fill])};},
  shifter_shift:()=>{const ss=liveMons().filter(e=>e.type==='shifter');return {mons:ss,tiles:ss.filter(e=>e.site).flatMap(e=>[e.site.dig,e.site.fill])};},
  hopper_ready:()=>({mons:liveMons().filter(e=>e.type==='hopper'&&e.charge>=3),tiles:nearDanger(4)}),
  danger_tiles:()=>({tiles:nearDanger(2)}),
  orb:()=>({mons:liveMons()}),
  ambusher:()=>({mons:liveMons().filter(e=>e.type==='ambusher')}),
  lurker:()=>({mons:liveMons().filter(e=>e.type==='lurker')}),
  wanderer:()=>({mons:liveMons().filter(e=>e.type==='wanderer')}),
  slyclops:()=>({mons:liveMons().filter(e=>e.type==='slyclops')}),
  slyclops_dodge:()=>({mons:liveMons().filter(e=>e.type==='slyclops')}),
  worm:()=>{const ws=liveMons().filter(isWorm);return {mons:ws,tiles:ws.flatMap(e=>[...(e.body||[]),...(e.next?[e.next]:[])])};},
  worm_eat:()=>({mons:liveMons().filter(isWorm)})
};
let tipQueue=[],lastTipTurn=-99,tipTimer=null;
// at most TIPS_PER_ZONE tips per try at a zone, never the same one twice in a zone, and a repeat only TIP_GAP zones later
const TIPS_PER_ZONE=2,TIP_GAP=5;let tipZone=null,tipZoneShown=[];
let spot=null; // the open tip's spotlight: {mons:Set, tiles:Set of x+y*W, t0} (the game is paused while it's set)
const tipEl=el('div');tipEl.id='tip';tipEl.setAttribute('role','dialog');stage.appendChild(tipEl);
const tipText=el('p','tip-text'),tipGo=el('span','tip-go');tipGo.textContent='Tap to continue';tipEl.append(tipText,tipGo);
const tipCatch=el('div');tipCatch.id='tip-catch';document.body.appendChild(tipCatch); // a tap anywhere closes the tip
tipCatch.addEventListener('pointerdown',e=>{e.preventDefault();closeTip();});
function hideTip(){
  clearTimeout(tipTimer);tipEl.classList.remove('show');tipCatch.classList.remove('on');
  document.body.classList.remove('spotlight');document.querySelectorAll('.item-btn.spot-hi').forEach(b=>b.classList.remove('spot-hi'));
  spot=null;
}
function closeTip(){
  if(!spot||performance.now()-spot.t0<450)return; // ignore the tail end of the tap that made the move
  Snd.play('click');hideTip();
}
function showTip(id){
  M.tipSeen=M.tipSeen||{};M.tipSeen[id]=(M.tipSeen[id]||0)+1;M.tipAt=M.tipAt||{};M.tipAt[id]=S.zone;saveMeta();tipZoneShown.push(id);
  lastTipTurn=S.turn;stopHold();pending=null;
  const f=(TIP_FOCUS[id]||(()=>({})))();
  const mons=new Set(f.mons||[]),tiles=new Set();
  for(const [x,y] of f.tiles||[])if(x>=0&&y>=0&&x<S.W&&y<S.H)tiles.add(x+y*S.W);
  const items=(f.items||[]).filter(i=>M.inv[i]>0);
  spot={mons,tiles,t0:performance.now()+1e9,open:false}; // paused right away; shown once this turn's moves finish
  const open=()=>{
    if(!spot)return;
    spot.t0=performance.now();spot.open=true;
    tipText.textContent=TIPS[id].text();
    // keep the card on the side of the board away from what it's pointing at
    const ys=[S.player.y,...[...mons].map(e=>e.y),...[...tiles].map(i=>(i/S.W)|0)];
    const mid=ys.reduce((a,b)=>a+b,0)/ys.length;
    tipEl.classList.toggle('low',mid<S.H/2);
    tipEl.classList.add('show');tipCatch.classList.add('on');document.body.classList.add('spotlight');
    items.forEach(i=>{const b=document.querySelector(`.item-btn[data-item="${i}"]`);if(b)b.classList.add('spot-hi');});
    Snd.play('tip');
  };
  clearTimeout(tipTimer);tipTimer=setTimeout(open,(anim?anim.dur:0)+120);
}
addEventListener('keydown',e=>{if(spot&&spot.open){e.preventDefault();e.stopImmediatePropagation();closeTip();}},true);
function checkTips(){
  const queued=tipQueue;tipQueue=[];
  if(M.tipsOff||!S||S.boss||S.preview||S.mode!=='play'||cinematic||overlayOpen)return;
  if(S.turn<lastTipTurn)lastTipTurn=-99; // a new zone restarts the turn count
  if(tipZone!==S){tipZone=S;tipZoneShown=[];}
  if(tipZoneShown.length>=TIPS_PER_ZONE)return;
  const p=S.player,act=S.enemies.filter(e=>!e.rest&&!e.scared&&!hiddenEnemies.has(e));
  const md=e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y);
  const c=[];
  // essential first: a skill would get you out of real trouble
  if(S.vanish===0&&(M.inv.vanish>0||M.inv.blast>0||M.inv.punch>0)){
    const bad=new Set(danger.map(d=>d[0]+','+d[1]));act.forEach(e=>bad.add(e.x+','+e.y));
    const opts=[[0,0]].concat(DIRS).filter(([dx,dy])=>S.g[p.y+dy][p.x+dx]===0);
    if(act.some(e=>md(e)<=3)&&!opts.some(([dx,dy])=>!bad.has((p.x+dx)+','+(p.y+dy))))c.push('cornered');
  }
  for(const e of act){
    if(e.type!=='dasher'||!e.aim||M.inv.punch<=0)continue;
    const side=e.aim[0]?[[0,-1],[0,1]]:[[-1,0],[1,0]];
    const walled=side.every(([dx,dy])=>S.g[p.y+dy][p.x+dx]===1);
    const cuttable=side.some(([dx,dy])=>{const x=p.x+dx,y=p.y+dy;return x>0&&y>0&&x<S.W-1&&y<S.H-1;});
    if(walled&&cuttable)c.push('slash_lane');
  }
  if(M.inv.blast>0&&act.filter(e=>Math.max(Math.abs(e.x-p.x),Math.abs(e.y-p.y))<=2).length>=2)c.push('blast_pair');
  c.push(...queued);
  // how a monster works, the first time it matters
  if(act.some(e=>e.type==='dasher'&&e.aim))c.push('dasher_lock');
  if(act.some(e=>e.type==='thumper'&&e.wind>0&&md(e)<=5))c.push('thumper_hear');
  if(act.some(e=>e.type==='hopper'&&e.charge>=3&&md(e)<=8))c.push('hopper_ready');
  if(act.some(e=>e.type==='dasher'&&e.cool>0&&md(e)<=6))c.push('dasher_cool');
  if(act.some(e=>e.type==='shifter'&&e.site&&md(e)<=8))c.push('shifter');
  if(act.some(e=>e.type==='ambusher'&&md(e)<=4))c.push('ambusher');
  if(act.some(e=>e.type==='lurker'&&md(e)<=5))c.push('lurker');
  if(act.some(e=>e.type==='wanderer'&&md(e)<=6))c.push('wanderer');
  if(act.some(e=>isWorm(e)&&md(e)<=5))c.push('worm');
  if(act.some(e=>e.type==='slyclops'&&md(e)<=6))c.push('slyclops');
  if(danger.some(([x,y])=>Math.abs(x-p.x)+Math.abs(y-p.y)<=1))c.push('danger_tiles');
  const urgent=new Set(['cornered','slash_lane','dasher_lock','hopper_ready','orb','dasher_kill','thumper_hear','thumper_kill']);
  for(const id of c){
    const seen=(M.tipSeen&&M.tipSeen[id])||0;
    if(seen>=TIPS[id].max||tipZoneShown.includes(id))continue;
    if(seen&&M.tipAt&&M.tipAt[id]!=null&&Math.abs(S.zone-M.tipAt[id])<TIP_GAP)continue;
    if(!urgent.has(id)&&S.turn-lastTipTurn<6)continue;
    if(urgent.has(id)&&S.turn-lastTipTurn<2)continue;
    showTip(id);break;
  }
}

