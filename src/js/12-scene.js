/* ---------- the big Little Ghost Boy scene ----------
   Now and then after a clear, a full-screen moment: golden rays, confetti, a big bouncing Little Ghost Boy, a title
   and one line (like Meowdoku's trumpet cat). It's a treat, so it's rare: a set finale, a fast clear (fewer moves than
   most players, from the comparison server), a clean-streak milestone (every 5) or a new best clean streak (3+), and
   never within 3 zones of the last one except for a finale. When hearts run out, a cozy nap version shows first
   instead, so waiting feels gentle rather than like a punishment.
   The hero is Shayne's big Little Ghost Boy (lgb-big.aseprite, 64x96, one frame for now), shown at exactly 3x;
   the normal sprite scaled up is only a fallback if it doesn't load. */
let lastSceneZone=-99;
const sceneEl=el('div');sceneEl.id='scene';sceneEl.setAttribute('role','dialog');
sceneEl.innerHTML=`<div class="sc-rays"></div><div class="sc-glow"></div><div class="sc-moon"></div>
  <div class="sc-stage"><div class="sc-zzz"><i>z</i><i>z</i><i>Z</i></div><canvas class="sc-hero" width="24" height="24"></canvas><div class="sc-shadow"></div></div>
  <h2 class="sc-title"></h2><p class="sc-line"></p><span class="sc-tap">Tap to continue</span>`;
document.body.appendChild(sceneEl);
function drawSceneHero(){
  const c=sceneEl.querySelector('.sc-hero'),big=IMG.lgb_big,w=big?64:24,h=big?96:24,k=big?3:10;
  c.width=w;c.height=h;c.style.width=w*k+'px';c.style.height=h*k+'px';
  sceneEl.querySelector('.sc-stage').style.cssText=`width:${w*k}px;height:${h*k+16}px`;
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,w,h);
  if(big)x.drawImage(big,0,0);
  else if(IMG.lgb)x.drawImage(IMG.lgb,12,12,24,24,0,0,24,24); // frame 1 (facing down), cropped to the ghost
}
// line: plain text, or [before, highlighted number, after]
function showScene(kind,title,line,done){
  drawSceneHero();
  sceneEl.className=kind;
  const t=sceneEl.querySelector('.sc-title');t.textContent='';
  [...title].forEach((ch,i)=>{const s=el('span');s.textContent=ch;s.style.setProperty('--i',i);t.appendChild(s);});
  const l=sceneEl.querySelector('.sc-line');l.textContent='';
  if(Array.isArray(line)){const b=el('b');b.textContent=line[1];l.append(line[0],b,line[2]);}else l.textContent=line;
  cinematic=true;void sceneEl.offsetWidth;sceneEl.classList.add('show');
  if(kind==='cheer'){Snd.play('cheer');setTimeout(burstConfetti,350);}
  else Snd.play('tip');
  const t0=performance.now();
  const close=e=>{
    if(e)e.preventDefault();
    if(performance.now()-t0<900)return; // let it land before a tap can skip it
    sceneEl.removeEventListener('pointerdown',close);removeEventListener('keydown',key,true);
    sceneEl.classList.remove('show');cinematic=false;Snd.play('click');
    setTimeout(done,250);
  };
  const key=e=>{e.preventDefault();e.stopImmediatePropagation();close();};
  sceneEl.addEventListener('pointerdown',close);addEventListener('keydown',key,true);
}
// after a clear: is this one worth the big scene? Returns [title, line] or null
function sceneForClear(){
  if(S.practice)return null;
  const z=S.zone,finale=stageOf(z)===SET_LEN;
  if(!finale&&z-lastSceneZone<3)return null;
  let s=null;
  if(finale)s=[`Set ${setOf(z)} done!`,`Every stage of set ${setOf(z)} cleared. You’re amazing!`];
  else if(S.movesPct>=80)s=['Speedy!',['Fewer moves than ',S.movesPct+'%',' of players!']];
  else if(!S.hit&&M.clean>=5&&M.clean%5===0)s=['Clean streak!',['',M.clean+' zones',' in a row without getting caught!']];
  else if(S.newBest)s=['New best!',['',M.clean+' zones',' in a row without getting caught!']];
  if(s)lastSceneZone=z;
  return s;
}
