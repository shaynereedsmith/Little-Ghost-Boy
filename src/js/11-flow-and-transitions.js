/* ---------- flow ---------- */
// hold: set the zone up on screen but wait to start its intro (zoneIntro), e.g. while the daily reward is shown
function newGame(hold){const prev=S&&!S.preview?S.skin:null;S=makeZone(1);S.skin=pickSkin(prev);startZone(hold);}
function celebrate(){
  cinematic=true;Snd.play('fanfare');Snd.duck(2.2);burstConfetti();
  S.enemies.forEach((e,i)=>setTimeout(()=>{
    if(e.rest||hiddenEnemies.has(e))return;
    playFx('hit',e.x,e.y);hiddenEnemies.add(e);
  },250+i*110));
  const z=S.zone;
  // meanwhile, post the sparks and see how far up the daily board this zone took us (gives up after 3.5 s)
  const rank=(S.practice&&!S.boardTest)||!Board.on()?Promise.resolve(null):Promise.race([Board.rankCheck(),new Promise(r=>setTimeout(()=>r(null),3500))]);
  setTimeout(async()=>{
    const rk=await rank;
    if(S.zone!==z||S.mode!=='clear')return;cinematic=false;
    // a podium prize waiting comes first (Board.prizeGate), then the clear card
    const toClear=()=>Board.prizeGate(()=>{if(S.zone===z&&S.mode==='clear')showClear();});
    // moved up the daily board: the climb screen (it brings in the hearts too), then any other scene, then the card
    if(rk&&rk.now>=0&&(rk.prev<0||rk.now<rk.prev)){
      showClimb(rk,()=>{const sc=sceneForClear(null);if(sc)showScene('cheer',sc[0],sc[1],toClear,sc[2]);else toClear();});
      return;
    }
    heartParade(Board.takeGot()); // anyone who hearted us on the board since the last look
    const sc=sceneForClear(rk);
    if(sc)showScene('cheer',sc[0],sc[1],toClear,sc[2]);else toClear();
  },1900);
}
/* confetti on a full-screen layer */
const fxc=$('fx-layer'),fxx=fxc.getContext('2d');
let confetti=[],fxDirty=false;
function sizeFx(){const d=Math.min(2,window.devicePixelRatio||1);fxc.width=innerWidth*d;fxc.height=innerHeight*d;fxx.setTransform(d,0,0,d,0,0);}
function burstConfetti(){
  sizeFx();
  const cols=['#ffcf6e','#ff6fb5','#39d0c8','#4caf6a','#c17bff','#ff5d6c','#9fe0ff','#ffffff'];
  for(let i=0;i<150;i++){
    const left=i%2===0,top=i%5===0;
    confetti.push(top
      ?{x:Math.random()*innerWidth,y:-10-Math.random()*120,vx:(Math.random()-.5)*2,vy:Math.random()*2,s:4+rnd(3)*2,c:cols[rnd(cols.length)],a:Math.random()*6,va:(Math.random()-.5)*0.4,life:0}
      :{x:left?-8:innerWidth+8,y:innerHeight*(0.6+Math.random()*0.25),vx:(left?1:-1)*(3+Math.random()*7),vy:-(8+Math.random()*10),s:4+rnd(3)*2,c:cols[rnd(cols.length)],a:Math.random()*6,va:(Math.random()-.5)*0.4,life:0});
  }
}
function stepConfetti(){
  if(!confetti.length){if(fxDirty){fxx.clearRect(0,0,innerWidth,innerHeight);fxDirty=false;}return;}
  fxDirty=true;fxx.clearRect(0,0,innerWidth,innerHeight);
  for(const p of confetti){
    p.vy+=0.32;p.vx*=0.985;
    if(p.vy>2.6){p.vy=2.6;p.x+=Math.sin(p.a*2)*0.9;}
    p.x+=p.vx;p.y+=p.vy;p.a+=p.va;p.life++;
    const h=Math.max(1,Math.round(Math.abs(Math.cos(p.a))*p.s));
    fxx.fillStyle=p.c;fxx.fillRect(Math.round(p.x),Math.round(p.y+(p.s-h)/2),p.s,h);
  }
  confetti=confetti.filter(p=>p.y<innerHeight+20&&p.life<420);
}
/* iris transition into the next zone */
function heroScreen(){const r=cvs.getBoundingClientRect();return [r.left+3+(S.player.x+.5)*tileCss,r.top+3+(S.player.y+.5)*tileCss];}
function iris(x,y,from,to,ms){
  const ir=$('iris');ir.style.display='block';ir.style.left=x+'px';ir.style.top=y+'px';
  if(!ir.animate){ir.style.width=ir.style.height=to+'px';return Promise.resolve();}
  return ir.animate([{width:from+'px',height:from+'px'},{width:to+'px',height:to+'px'}],{duration:ms,easing:'steps(12,end)',fill:'forwards'}).finished;
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let changingZone=false;
// to: jump to that zone instead of the next one (the developer zone picker)
async function nextZone(to){
  if(changingZone||!S||(S.mode!=='clear'&&!to))return;
  changingZone=true;
  const big=Math.hypot(innerWidth,innerHeight)*2.2,z=to||S.zone+1;
  cinematic=true;$('blocker').style.display='block';
  let [x,y]=heroScreen();
  Snd.play('whoosh');
  await iris(x,y,big,0,550);
  confetti=[];
  const sk=pickSkin(S.skin);$('zc-num').textContent='Zone '+zoneLabel(z);$('zc-sub').textContent=`${SKINS[sk].name}, stage ${stageOf(z)} of ${SET_LEN}`;
  const stat=Compare.preview(z);$('zc-stat').textContent=stat;$('zc-stat').hidden=!stat;
  const card=$('zone-card');card.style.display='flex';card.classList.remove('show');void card.offsetWidth;card.classList.add('show');
  Snd.play('zone');
  S=makeZone(z);S.skin=sk;M.best=Math.max(M.best||1,z);saveMeta();
  pending=null;hiddenEnemies.clear();S.enemies.forEach(e=>hiddenEnemies.add(e));heroHidden=true;save();fit();updHud();danger=[];
  await wait(stat?3000:1150); // a little longer when there's a line to read
  card.style.display='none';
  [x,y]=heroScreen();
  Snd.play('whoosh');
  await iris(x,y,0,big,600);
  $('iris').style.display='none';$('blocker').style.display='none';cinematic=false;changingZone=false;
  if(!introIfNew())roundIntro();
}
function startZone(hold){
  pending=null;hiddenEnemies.clear();heroHidden=true;save();fit();updHud();danger=[];
  if(hold){S.enemies.forEach(e=>hiddenEnemies.add(e));return;}
  zoneIntro();
}
function zoneIntro(){
  if(!introIfNew())roundIntro();
  if(S.swarm&&!S.practice)swarmBanner(`${INFO[S.swarm][0]} swarm!`);
}
// a banner across the board as a swarm zone begins
function swarmBanner(text){
  const b=el('div','swarm-banner');b.textContent=text;$('stage').appendChild(b);
  Snd.play('reward');setTimeout(()=>b.remove(),2600);
}
function respawn(){
  const p=S.player;p.x=S.start[0];p.y=S.start[1];p.face=[0,1];
  S.enemies.forEach(e=>{e.x=e.hx;e.y=e.hy;e.scared=false;e.rest=0;e.dodged=false;e.daze=0;e.dir=[0,0];e.aim=null;e.charge=0;e.hopped=false;e.cool=0;e.wind=0;homeWorm(e);});staggerHoppers(S.enemies);
  S.scare=0;S.vanish=0;S.armed=false;S.mode='play';pending=null;save();updHud();
  // a save from before the last-spark fix can be caught with no sparks left: that zone is already won
  if(S.sparksLeft<=0){heroHidden=false;return zoneClear({p:[p.x,p.y],e:S.enemies.map(e=>[e.x,e.y])});}
  roundIntro();
}
function resume(){
  if(S.mode==='caught')showCaught();
  else if(S.mode==='clear')showClear();
}
function save(){if(S&&!S.preview&&!S.practice)storeSet(SAVE_KEY,JSON.stringify(S));}
/* practice: open the game with ?try=thumper (or any monster) for a zone full of that monster.
   Nothing is saved, no hearts are lost and no acorns are earned; the real save is left alone */
// type: one monster type, or several joined by commas (?try=worm,shifter), handed out in turn
const practiceTypes=t=>String(t||'').split(',').filter(k=>INFO[k]);
const practiceName=t=>{const n=practiceTypes(t).map(k=>INFO[k][0]+'s');return n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0];};
function makePractice(type){
  // ?zone=N makes the practice maze that zone's size and roster (e.g. ?zone=1 for a small starter maze); default 17
  const zq=+new URLSearchParams(location.search).get('zone'),z=zq>=1&&zq<=300?Math.floor(zq):17,s=makeZone(z),types=practiceTypes(type);
  s.enemies.forEach((e,i)=>{if(i>0)e.type=types[(i-1)%types.length];});
  if(types.includes('worm')){
    const avoid=new Set([s.start[0]+s.start[1]*s.W,...s.enemies.map(e=>e.hx+e.hy*s.W)]);
    if(s.orb)avoid.add(s.orb[0]+s.orb[1]*s.W);if(s.crate)avoid.add(s.crate[0]+s.crate[1]*s.W);
    placeWorms(s,avoid);
  }
  s.practice=type;s.skin=pickSkin(S&&S.skin);staggerHoppers(s.enemies);
  return s;
}
function backToGame(){location.href=location.pathname;}
// ?try=board: small zone 1 mazes on the pretend board (13-daily-board.js), practice in every other way (nothing saved)
function makeBoardTest(){const s=makeZone(1);s.practice='board';s.boardTest=true;s.skin=pickSkin(S&&S.skin);return s;}
function load(){try{const s=JSON.parse(storeGet(SAVE_KEY));if(s&&s.g&&s.player&&s.enemies){s.armed=false;s.enemies.forEach(e=>{e.dashFx=null;e.landFx=null;e.pbody=null;});if(s.seed==null)s.seed=1;if(!SKINS[s.skin])s.skin=pickSkin(null);return s;}}catch(e){}return null;}
function flash(text){statusMsg={text,until:Date.now()+1600};updStatus();setTimeout(updStatus,1650);}

