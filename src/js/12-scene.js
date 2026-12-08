/* ---------- the big Little Ghost Boy scene ----------
   Now and then after a clear, a full-screen moment: golden rays, confetti, a big bouncing Little Ghost Boy, a title
   and one line (like Meowdoku's trumpet cat). It's a treat, so it's rare: a set finale, a fast clear (fewer moves than
   most players, from the comparison server), a clean-streak milestone (every 5) or a new best clean streak (3+), and
   never within 3 zones of the last one except for a finale. When hearts run out, a cozy nap version shows first
   instead, so waiting feels gentle rather than like a punishment.
   The hero is Shayne's animated Little Ghost Boy (lgb-big.aseprite, 64x64 frames): an "idle" loop (frames 1-5) plays
   while the scene is up; a tap plays "victory" (frames 6-27: a spin slash, a rising slash, then one line straight down
   through him), and on its last frame the screen is cut along that line: a cyan band opens from it to fill the screen,
   the next screen is set up behind, and the cyan fades away (lgbCut). The title screen does the same (18-anim-helpers.js).
   The Nap time version only idles. The normal sprite is a fallback if the art doesn't load. */
let lastSceneZone=-99;
const sceneEl=el('div');sceneEl.id='scene';sceneEl.setAttribute('role','dialog');
sceneEl.innerHTML=`<div class="sc-rays"></div><div class="sc-glow"></div><div class="sc-moon"></div>
  <div class="sc-stage"><div class="sc-zzz"><i>z</i><i>z</i><i>Z</i></div><canvas class="sc-hero" width="64" height="64"></canvas><div class="sc-shadow"></div></div>
  <h2 class="sc-title"></h2><p class="sc-line"></p><p class="sc-rank"></p><span class="sc-tap">Tap to continue</span>`;
document.body.appendChild(sceneEl);
const LGB_IDLE=[0,4],LGB_WIN=[5,26],CUT_COL='#55ffd2';
// each frame's time in ms, from the .aseprite file (frames 11-12 and 15-19 are quick, 22-23 linger)
const LGB_MS=[100,100,100,100,100,100,100,100,100,100,50,50,100,100,50,50,50,50,50,100,100,150,150,100,100,50,100];
// a player for one canvas: idle() loops, victory(done) plays once then calls done (sounds on the two big slashes)
function lgbPlayer(canvas){
  let t=0;
  const draw=f=>{const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,64,64);if(IMG.lgb_big)c.drawImage(IMG.lgb_big,f*64,0,64,64,0,0,64,64);};
  const stop=()=>clearTimeout(t);
  const idle=()=>{stop();let f=LGB_IDLE[0];const step=()=>{draw(f);t=setTimeout(()=>{f=f>=LGB_IDLE[1]?LGB_IDLE[0]:f+1;step();},LGB_MS[f]||100);};step();};
  const victory=done=>{stop();let f=LGB_WIN[0];
    const step=()=>{draw(f);if(f===10||f===17)Snd.play('slash');
      if(f>=LGB_WIN[1]){t=setTimeout(done,LGB_MS[f]||100);return;}
      t=setTimeout(()=>{f++;step();},LGB_MS[f]||100);};
    step();};
  return {draw,idle,victory,stop};
}
// where the final slash line is on screen (the column of the last victory frame with the most cyan)
let lgbLineCol=null;
function lgbCutX(canvas,flipped){
  if(lgbLineCol===null&&IMG.lgb_big){
    const t=document.createElement('canvas');t.width=64;t.height=64;const x=t.getContext('2d');
    x.drawImage(IMG.lgb_big,LGB_WIN[1]*64,0,64,64,0,0,64,64);const d=x.getImageData(0,0,64,64).data;
    let best=32,bn=-1;
    for(let c=0;c<64;c++){let n=0;for(let r=0;r<64;r++){const i=(r*64+c)*4;if(d[i+3]&&d[i+1]>200&&d[i+2]>170&&d[i]<150)n++;}if(n>bn){bn=n;best=c;}}
    lgbLineCol=best;
  }
  const r=canvas.getBoundingClientRect(),c=(lgbLineCol??32)+0.5;return r.left+(flipped?64-c:c)*r.width/64; // flipped: mirrored (scaleX(-1))
}
// the cut: a cyan band opens from x to fill the screen, then mid() sets up the next screen behind it, then it fades
function lgbCut(x,mid){
  const c=el('div');c.id='cut';document.body.appendChild(c);
  c.style.clipPath=`inset(0 ${Math.max(0,innerWidth-x-1)}px 0 ${Math.max(0,x-1)}px)`;
  void c.offsetWidth;c.classList.add('open');c.style.clipPath='inset(0 0 0 0)';
  Snd.play('slash');Snd.play('blast');
  setTimeout(()=>{mid();setTimeout(()=>{c.classList.add('fade');setTimeout(()=>c.remove(),420);},160);},200);
}
const sceneHero=()=>sceneEl.querySelector('.sc-hero');
let scenePlayer=null;
function drawSceneHero(){
  const c=sceneHero();
  if(!IMG.lgb_big){ // fallback: the normal sprite, cropped to the ghost
    c.width=c.height=24;c.style.width=c.style.height='240px';
    const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,24,24);if(IMG.lgb)x.drawImage(IMG.lgb,12,12,24,24,0,0,24,24);return;
  }
  const k=Math.max(3,Math.min(5,Math.floor((innerWidth-16)/64))); // 5x, or less on narrow phones
  c.width=c.height=64;c.style.width=c.style.height=64*k+'px';c.style.translate=k+'px 0';
  sceneEl.querySelector('.sc-stage').style.cssText=`width:${64*k}px;height:${64*k}px;margin-top:${-18*k}px;margin-bottom:${-14*k}px`;
  if(!scenePlayer)scenePlayer=lgbPlayer(c);
  scenePlayer.draw(0);
}
// line: plain text, or [before, highlighted number, after]
function showScene(kind,title,line,done,chip){
  drawSceneHero();
  sceneEl.className=kind;
  const t=sceneEl.querySelector('.sc-title');t.textContent='';
  [...title].forEach((ch,i)=>{const s=el('span');s.textContent=ch;s.style.setProperty('--i',i);t.appendChild(s);});
  const l=sceneEl.querySelector('.sc-line');l.textContent='';
  if(Array.isArray(line)){const b=el('b');b.textContent=line[1];l.append(line[0],b,line[2]);}else l.textContent=line;
  const rc=sceneEl.querySelector('.sc-rank');rc.textContent=chip||'';rc.hidden=!chip;
  cinematic=true;void sceneEl.offsetWidth;sceneEl.classList.add('show');
  if(scenePlayer)scenePlayer.idle();
  if(kind==='cheer'){Snd.play('cheer');setTimeout(burstConfetti,350);}
  else Snd.play('tip');
  const t0=performance.now();
  const finish=()=>{sceneEl.classList.remove('show','playing');cinematic=false;if(scenePlayer)scenePlayer.stop();};
  const close=e=>{
    if(e)e.preventDefault();
    if(performance.now()-t0<900)return; // let it land before a tap can skip it
    sceneEl.removeEventListener('pointerdown',close);removeEventListener('keydown',key,true);
    if(kind==='cheer'&&scenePlayer){
      // the victory: his slash, then the screen is cut along the line and the next screen appears behind it
      sceneEl.classList.add('playing');Snd.play('click');
      scenePlayer.victory(()=>lgbCut(lgbCutX(sceneHero()),()=>{sceneEl.style.transition='none';finish();done();requestAnimationFrame(()=>sceneEl.style.transition='');}));
      return;
    }
    finish();Snd.play('click');setTimeout(done,250);
  };
  const key=e=>{e.preventDefault();e.stopImmediatePropagation();close();};
  sceneEl.addEventListener('pointerdown',close);addEventListener('keydown',key,true);
}
// after a clear: is this one worth the big scene? Returns [title, line, rank chip] or null.
// rank (from Board.rankCheck) is {prev, now, players, passed} or null; climbing the daily board earns a scene too
// (Meowdoku-style "Beat 92% of players!"), every other zone at most, but always on reaching the top 3 or #1.
const RANK_TITLES=['Brilliant!','Awesome!','Superb!'];let rankTitleI=0;
function sceneForClear(rank){
  if(S.practice&&!S.boardTest)return null;
  if(S.boardTest)lastSceneZone=-99; // the board test shows the climb after every clear
  const z=S.zone,finale=stageOf(z)===SET_LEN;
  const up=!!rank&&rank.now>=0&&(rank.prev<0||rank.now<rank.prev);
  const big=up&&rank.prev!==-1&&(rank.now===0||(rank.now<3&&rank.prev>=3));
  if(!finale&&!big&&z-lastSceneZone<(up?2:3))return null;
  let s=null;
  if(finale)s=[`Set ${setOf(z)} done!`,`Every stage of set ${setOf(z)} cleared. You’re amazing!`];
  else if(S.movesPct>=80)s=['Speedy!',['Fewer moves than ',S.movesPct+'%',' of players!']];
  else if(!S.hit&&M.clean>=5&&M.clean%5===0)s=['Clean streak!',['',M.clean+' zones',' in a row without getting caught!']];
  else if(S.newBest)s=['New best!',['',M.clean+' zones',' in a row without getting caught!']];
  else if(up)s=[rank.now===0?'Number one!':RANK_TITLES[rankTitleI++%RANK_TITLES.length],rankLine(rank)];
  if(s&&up)s[2]=rankChip(rank);
  if(s)lastSceneZone=z;
  return s;
}
function rankLine(r){
  if(r.now===0)return ['You’re ','#1',' on today’s board!'];
  const beat=r.players>=5?Math.floor(100*(r.players-r.now-1)/r.players):0;
  if(beat>=50)return ['Beat ',beat+'%',' of today’s players!'];
  return ['You’re ','#'+(r.now+1),' on today’s board!'];
}
function rankChip(r){
  if(r.prev<0)return `New on today’s board at #${r.now+1}`;
  const n=r.passed.length;
  return `▲${r.prev-r.now}  ·  #${r.now+1} today`+(n?`  ·  passed ${r.passed[0]}${n>1?` +${n-1}`:''}`:'');
}
