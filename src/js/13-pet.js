/* ---------- feeding Little Ghost Boy (the home screen) ----------
   Like Meowdoku's cans of tuna: every TREAT_EVERY zones cleared earns a treat (shown on the clear card). Little Ghost
   Boy gets hungry once a day; feeding him a treat on the home (title) screen makes him happy and he gives a gift back
   (FEED_GIFTS, in turn). His happiness meter (PET_MAX hearts) goes up by one each day he's fed and down by one for
   each day missed after the first. Tapping him any time is a pet: a hop and a few hearts.
   The daily streak reward (13-daily-rewards.js) is separate again: its card shows on Continue as before.
   The home screen is also the hub: the Daily board button lives here (not in the top bar).
   Kept in M (missing in older saves): M.pet {love, last (dayKey he was last fed), fed (meals so far)}, M.food
   (treats in hand; a new or older save starts with one to try), M.foodProg (zones cleared toward the next treat). */
const PET_MAX=5,TREAT_EVERY=5,FOOD_MAX=9;
const FEED_GIFTS=[{punch:1,vanish:1,blast:1},{acorns:60}]; // one of every skill, then 60 spirits, and so on
ICON_ROWS.treat=["...gg...","..gg....",".bbbbb..","bbwbbbb.","bwbbbbb.","bbbbbbb.",".bbbbb..","..bbb..."]; // a spirit berry, a placeholder
ICON.treat='asset:img/icon_treat.png'; // Shayne's (art/icons/life-heart-treat.png)
const daysBetween=(a,b)=>Math.round((Date.parse(b+'T12:00:00')-Date.parse(a+'T12:00:00'))/864e5);
const food=()=>M.food==null?1:M.food;
function petLove(){ // today's happiness, after any days he went unfed
  const P=M.pet;if(!P||!P.last)return 0;
  const gap=daysBetween(P.last,dayKey(new Date()));
  return Math.max(0,Math.min(PET_MAX,P.love-Math.max(0,gap-1)));
}
const fedToday=()=>!!(M.pet&&M.pet.last===dayKey(new Date()));
// a clear (not practice): one step toward the next treat; returns the clear card's line
function treatOnClear(){
  M.food=food();M.foodProg=(M.foodProg||0)+1;
  S.treatProg=M.foodProg; // for the clear card's meter (TREAT_EVERY: a treat earned)
  if(M.foodProg>=TREAT_EVERY){M.foodProg=0;M.food=Math.min(FOOD_MAX,M.food+1);saveMeta();return 'Treat earned! Feed him from the home screen.';}
  saveMeta();
  return '';
}
// the clear card's treat meter (like Meowdoku's tuna can bar): one segment per zone toward the next treat, the
// newest one filling in, the treat at the end (popping when it's earned)
function treatMeter(prog){
  const bar=el('div','treat-bar'),got=prog>=TREAT_EVERY;
  bar.setAttribute('aria-label',got?'Treat earned!':`${prog} of ${TREAT_EVERY} zones to the next treat`);
  for(let i=0;i<TREAT_EVERY;i++){
    const s=el('span','tb-seg'+(i<prog-1?' on':''));
    if(i===prog-1){const f=el('i');s.appendChild(f);setTimeout(()=>s.classList.add('on'),500);}
    bar.appendChild(s);
  }
  const t=iconImg(ICON.treat);t.className='tb-treat';bar.appendChild(t);
  if(got)setTimeout(()=>t.classList.add('pop'),1100);
  return bar;
}
const giftText=g=>g.acorns?`${g.acorns} spirits`:ITEM_IDS.every(k=>g[k]===1)?'one of every skill':rewardText(g);
// the home screen's panel: his happiness, the Feed button, the treat count, and the hub buttons
function petPanel(){
  const box=el('div','pet'),meter=el('div','pet-meter'),love=petLove();
  for(let i=0;i<PET_MAX;i++)meter.appendChild(iconImg(i<love?ICON.heart:ICON.heartEmpty));
  const lab=el('span','pet-lab');lab.textContent=fedToday()?(love>=PET_MAX?'So happy!':'Happy'):'Hungry';
  meter.appendChild(lab);
  const n=food(),btn=el('button','pxbtn pet-feed');
  if(fedToday()){btn.disabled=true;btn.textContent='Fed today ✓';}
  else if(!n){btn.disabled=true;btn.append(iconImg(ICON.treat),document.createTextNode(' No treats yet'));}
  else{btn.append(iconImg(ICON.treat),document.createTextNode(` Feed him (${n})`));btn.onclick=()=>feedPet();}
  const line=el('p','pet-line'),left=TREAT_EVERY-(M.foodProg||0);
  line.textContent=(fedToday()?'Hungry again tomorrow. ':'')+`${n} ${n===1?'treat':'treats'} · ${left} more ${left===1?'zone':'zones'} to the next`;
  const hub=el('div','hub');
  if(Board.on()){const b=smallBtn('',()=>Board.open(null,showTitle));b.prepend(iconImg(ICON.trophy));b.append(' Daily board');b.classList.add('hub-board');
    // the endgame: the last 30 minutes of the day tick down on the button
    const t=el('span','hub-timer');b.appendChild(t);
    const tick=()=>{const ms=Board.msLeft(),fin=ms<Board.FINAL_MS;b.classList.toggle('final',fin);t.textContent=fin?' · '+Board.clock(ms):'';};
    tick();const iv=setInterval(()=>{if(!b.isConnected){clearInterval(iv);return;}tick();},1000);
    if(Board.prizeWaiting()){const d=el('span','dot');b.appendChild(d);}hub.appendChild(b);}
  box.append(meter,btn,line,hub);
  return box;
}
// the treat flies from the button to him, he hops, hearts float up, then his gift
let feeding=false;
function feedPet(){
  if(feeding||fedToday()||!food())return;
  feeding=true;
  const btn=document.querySelector('.pet-feed'),from=(btn||hero).getBoundingClientRect(),to=hero.getBoundingClientRect();
  const tr=iconImg(ICON.treat);tr.className='pet-treat';document.body.appendChild(tr);
  const x0=from.left+from.width/2,y0=from.top+from.height/2,x1=to.left+to.width/2,y1=to.top+to.height*0.42;
  Snd.play('open');
  const done=()=>{
    tr.remove();Snd.play('item');
    const P=M.pet||{},gift=FEED_GIFTS[(P.fed||0)%FEED_GIFTS.length];
    M.pet={love:Math.min(PET_MAX,petLove()+1),last:dayKey(new Date()),fed:(P.fed||0)+1};M.food=food()-1;
    if(gift.acorns)M.acorns+=gift.acorns;for(const k of ITEM_IDS)if(gift[k])M.inv[k]+=gift[k];
    saveMeta();
    // no card: he eats it, then his thank-you gifts pop out of him and fly off to be collected
    petEat(()=>giftFly(gift,()=>{
      feeding=false;updHud();petHop(8);Snd.play('reward');
      const box=document.querySelector('.pet');if(box)box.replaceWith(petPanel());
    }));
  };
  if(!tr.animate){done();return;}
  tr.animate([{transform:`translate(${x0}px,${y0}px) scale(1)`},{transform:`translate(${(x0+x1)/2}px,${Math.min(y0,y1)-90}px) scale(1.4)`,offset:0.5},
    {transform:`translate(${x1}px,${y1}px) scale(0.6)`}],{duration:650,easing:'ease-in-out',fill:'forwards'}).finished.then(done);
}
/* eating the treat. A placeholder (a few chomps of the splash sprite) until Shayne's eat animation arrives: then play
   its frames here and call then() when they finish */
const EAT_MS=900;
function petEat(then){
  hero.classList.remove('hop','eat');void hero.offsetWidth;hero.classList.add('eat');
  for(let i=0;i<3;i++)setTimeout(()=>Snd.play('thump',1.3+i*0.1),120+i*260);
  setTimeout(()=>{hero.classList.remove('eat');then();},EAT_MS);
}
/* the gifts: each pops out of him in an arc, hangs for a moment with its amount, then flies to the spirits counter
   (spirits) or up off the top (skills), with a coin sound as each is collected */
function giftFly(gift,then){
  const r=hero.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height*0.52; // his body (see onHeroFigure)
  const items=[['acorn',gift.acorns||0],...ITEM_IDS.map(k=>[k,gift[k]||0])].filter(x=>x[1]);
  const ac=$('acorns'),ar=ac&&ac.getBoundingClientRect(),acOk=ar&&ar.width>0&&ar.top>=0;
  let left=items.length;if(!left)return then();
  items.forEach(([k,n],i)=>{
    const e=el('div','gift-fly'),lab=el('span');lab.textContent=k==='acorn'?`+${n}`:`×${n}`;
    e.append(iconImg(ICON[k]),lab);e.style.left=cx+'px';e.style.top=cy+'px';document.body.appendChild(e);
    const spread=items.length>1?(i/(items.length-1)-0.5)*2:0,ox=spread*Math.min(110,r.width*0.28),oy=-70-(1-Math.abs(spread))*24;
    const tx=k==='acorn'&&acOk?ar.left+ar.width/2-cx:ox*0.4,ty=k==='acorn'&&acOk?ar.top+ar.height/2-cy:-cy-40;
    setTimeout(()=>Snd.play('open',1.2+i*0.1),i*120);
    if(!e.animate){setTimeout(()=>{e.remove();if(!--left)then();},1600);return;}
    e.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:0},{transform:`translate(calc(-50% + ${ox}px),calc(-50% + ${oy}px)) scale(1.25)`,opacity:1,offset:0.3},
      {transform:`translate(calc(-50% + ${ox}px),calc(-50% + ${oy}px)) scale(1)`,opacity:1,offset:0.62},
      {transform:`translate(calc(-50% + ${tx}px),calc(-50% + ${ty}px)) scale(.5)`,opacity:0.2}],
      {duration:1700,delay:i*120,easing:'ease-in-out',fill:'backwards'}).finished.then(()=>{
        e.remove();Snd.play('coin',1+i*0.1);if(k==='acorn')updHud();if(!--left)then();
      });
  });
}
// a happy hop and n hearts floating up from him (also the pet when he's tapped)
function petHop(n){
  hero.classList.remove('hop');void hero.offsetWidth;hero.classList.add('hop');
  const r=hero.getBoundingClientRect();
  for(let i=0;i<n;i++)setTimeout(()=>{
    const h=iconImg(ICON.heart);h.className='pet-heart';document.body.appendChild(h);
    const x=r.left+r.width*(0.3+Math.random()*0.4),y=r.top+r.height*0.3;
    h.style.left=x+'px';h.style.top=y+'px';
    if(!h.animate){setTimeout(()=>h.remove(),900);return;}
    h.animate([{transform:'translate(-50%,0) scale(.6)',opacity:1},{transform:`translate(${-50+(Math.random()-.5)*120}%,-${70+Math.random()*60}px) scale(1.2)`,opacity:0}],
      {duration:900+Math.random()*300,easing:'ease-out'}).finished.then(()=>h.remove());
  },i*90);
}
let petTapAt=0;
// the big hero canvas lets taps through, so taps on the splash are checked against where his figure is drawn
const onHeroFigure=(x,y)=>{const r=hero.getBoundingClientRect();return x>r.left+r.width*0.36&&x<r.right-r.width*0.36&&y>r.top+r.height*0.36&&y<r.top+r.height*0.66;};
overlay.addEventListener('click',e=>{
  if(!overlay.classList.contains('splash')||!document.querySelector('.pet')||feeding||performance.now()-petTapAt<500)return;
  if(!onHeroFigure(e.clientX,e.clientY))return;
  petTapAt=performance.now();Snd.play('heart');petHop(3);
});
// the back button in the top bar: to the home screen (the zone is saved after every move; Continue picks it up)
function goHome(){
  if(overlayOpen||cinematic||spot||anim||!S||S.preview||changingZone)return;
  if(napOpen())hideNap();
  showTitle();
}
