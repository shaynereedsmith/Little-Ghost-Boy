/* ---------- input ---------- */
const KEYS={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],' ':[0,0],'.':[0,0]};
addEventListener('keydown',e=>{
  if(overlayOpen)return;
  const key=e.key.toLowerCase();
  if(key==='escape'||key==='p'){openMenu();return;}
  if(key==='1'||key==='2'||key==='3'){useItem(ITEM_IDS[+key-1]);return;}
  const m=KEYS[key];if(m){e.preventDefault();tryMove(m[0],m[1]);}
});
// movement comes only from the d-pad and the keyboard; taps on the board do nothing
let lastPad=0;
const PADB=[['b-up',0,-1],['b-down',0,1],['b-left',-1,0],['b-right',1,0],['b-wait',0,0]];
PADB.forEach(([id,dx,dy])=>{$(id).addEventListener('click',e=>{if(e.detail===0)tryMove(dx,dy);});});
// the whole pad area, gaps and corners included, maps to the nearest direction
document.querySelector('.pad').addEventListener('pointerdown',e=>{
  e.preventDefault();
  if(!e.isPrimary)return;
  lastPad=Date.now();
  const inside=PADB.find(([id])=>{const r=$(id).getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;});
  if(inside){const b=$(inside[0]);b.classList.add('down');setTimeout(()=>b.classList.remove('down'),120);padPress(inside[1],inside[2]);return;}
  const w=$('b-wait').getBoundingClientRect();
  const nx=(e.clientX-(w.left+w.width/2))/w.width,ny=(e.clientY-(w.top+w.height/2))/w.height;
  let m;
  if(Math.abs(nx)<=0.5&&Math.abs(ny)<=0.5)m=PADB[4];
  else if(Math.abs(nx)>Math.abs(ny))m=nx>0?PADB[3]:PADB[2];
  else m=ny>0?PADB[1]:PADB[0];
  const b=$(m[0]);b.classList.add('down');setTimeout(()=>b.classList.remove('down'),120);
  padPress(m[1],m[2]);
});
// holding a direction keeps stepping that way after a short pause; Wait never repeats
let holdTimer=null;
function stopHold(){clearTimeout(holdTimer);holdTimer=null;}
function padPress(dx,dy){
  stopHold();tryMove(dx,dy);
  if(!dx&&!dy)return;
  const again=()=>{
    if(overlayOpen||cinematic||!S||S.mode!=='play'){stopHold();return;}
    const p=S.player;
    if(S.g[p.y+dy]?.[p.x+dx]!==0){stopHold();return;} // stop at a wall instead of bumping into it over and over
    // queue the next step while this one is still moving, so held steps flow into each other
    if(anim){if(!pending)pending=[dx,dy];}else tryMove(dx,dy);
    holdTimer=setTimeout(again,40);
  };
  holdTimer=setTimeout(again,320);
}
['pointerup','pointercancel','pointerleave'].forEach(ev=>document.querySelector('.pad').addEventListener(ev,stopHold));
addEventListener('blur',stopHold);
// belt and braces for phones that ignore the CSS: block double-tap and pinch zoom in code too
let lastTouchEnd=0;
// (buttons are left alone so fast taps on them, like buying several skills, all count)
document.addEventListener('touchend',e=>{const t=Date.now();if(t-lastTouchEnd<350&&e.cancelable&&!(e.target.closest&&e.target.closest('button')))e.preventDefault();lastTouchEnd=t;},{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1&&e.cancelable)e.preventDefault();},{passive:false});
document.querySelectorAll('.item-btn').forEach(b=>{
  // a skill the open tip suggests can be used straight from the tip: close it, then use the skill
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(spot&&spot.open&&b.classList.contains('spot-hi')){hideTip();Snd.play('click');}useItem(b.dataset.item);});
  b.addEventListener('click',e=>{if(e.detail===0)useItem(b.dataset.item);});
});
$('menu').addEventListener('click',openMenu);
$('shop-btn').addEventListener('click',()=>{if(!overlayOpen&&S&&!S.preview&&Date.now()-lastPad>500)openShop();});
$('acorn-btn').addEventListener('click',()=>{if(!overlayOpen&&S&&!S.preview&&Date.now()-lastPad>500)openShop();});
$('home-btn').addEventListener('click',goHome);
$('hearts-btn').addEventListener('click',()=>{if(S&&!S.preview)openHearts();});
document.addEventListener('visibilitychange',()=>{
  Snd.hidden(document.hidden);
  if(document.hidden){save();saveMeta();return;}
  if(!S)return;updHud();
  // came back to an open game on a new day: offer the reward right away
  if(!S.preview&&!overlayOpen&&!cinematic&&S.mode==='play'){const st=dailyState();if(st)showDaily(st,null);}
});
new ResizeObserver(()=>fit()).observe(stage);
setInterval(()=>{if(!S)return;updHearts();if(overlayTick)overlayTick();},1000);


/* developer zone picker: press and hold the Zone number for 3 seconds (a bar fills under it), then pick a set and
   stage and jump there. It's a real zone: it saves, and counts toward the best zone reached */
{
  const zs=$('zone-stat');let hold=0;
  const stop=()=>{clearTimeout(hold);hold=0;zs.classList.remove('holding');};
  zs.addEventListener('pointerdown',e=>{
    if(overlayOpen||cinematic||!S||S.preview)return;
    stop();zs.classList.add('holding');
    hold=setTimeout(()=>{stop();Snd.play('arm');if(navigator.vibrate)navigator.vibrate(30);devZonePicker();},3000);
  });
  ['pointerup','pointerleave','pointercancel'].forEach(t=>zs.addEventListener(t,stop));
  zs.addEventListener('contextmenu',e=>e.preventDefault());
}
function devZonePicker(){
  let set=setOf(S.zone),stage=stageOf(S.zone);
  const body=el('div','dev-pick'),lab=el('div','dev-zone'),note=el('p','dev-note');
  const stepper=(name,get,set_,min,max)=>{
    const r=el('div','dev-row'),l=el('span','dev-lbl'),v=el('span','dev-val');l.textContent=name;
    const upd=()=>{v.textContent=get();draw();};
    const minus=smallBtn('−',()=>{set_(Math.max(min,get()-1));upd();}),plus=smallBtn('+',()=>{set_(Math.min(max(),get()+1));upd();});
    r.append(l,minus,v,plus);r.upd=upd;return r;
  };
  const z=()=>(set-1)*SET_LEN+stage;
  const draw=()=>{
    lab.textContent=`Zone ${zoneLabel(z())}`;
    const mons=UNLOCK.filter(([,at])=>at<=z()).map(([t])=>INFO[t]?INFO[t][0]:t);
    note.textContent=`Zone number ${z()}. Monsters by now: ${mons.join(', ')}.`;
  };
  const rs=stepper('Set',()=>set,v=>set=v,1,()=>99),rt=stepper('Stage',()=>stage,v=>stage=v,1,()=>SET_LEN);
  body.append(lab,rs,rt,note);rs.upd();rt.upd();
  openOverlay({title:'Developer: pick a zone',body,buttons:[
    {label:'Go',primary:true,fn:()=>{const to=z();S.mode='clear';nextZone(to);}},
    {label:'Cancel',fn:afterOverlay}]});
}
