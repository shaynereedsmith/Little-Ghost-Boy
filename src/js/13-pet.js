/* ---------- feeding Little Ghost Boy (the splash screen) ----------
   Once a day you can feed him a treat on the title screen. Feeding is how the daily streak reward (13-daily-rewards.js)
   is collected: the same 7-day rewards and M.daily as before, now handed over after he eats. Feeding also fills his
   happiness meter (PET_MAX hearts): +1 each day he's fed, -1 for each day missed after the first. Tapping him any
   time is a pet: a hop and a few hearts, nothing else. Continuing to the game before feeding him asks first (he's
   hungry), so nobody misses the day's reward. A first version: Shayne may grow this into a bigger system.
   Kept in M.pet = {love, last} (missing in older saves; last = the day he was last fed, as a dayKey). */
const PET_MAX=5;
ICON_ROWS.treat=["...gg...","..gg....",".bbbbb..","bbwbbbb.","bwbbbbb.","bbbbbbb.",".bbbbb..","..bbb..."]; // a spirit berry, a placeholder
ICON.treat=iconURL(ICON_ROWS.treat,{g:'#5fbf5a',b:'#8b6cff',w:'#e4dcff'});
const daysBetween=(a,b)=>Math.round((Date.parse(b+'T12:00:00')-Date.parse(a+'T12:00:00'))/864e5);
function petLove(){ // today's happiness, after any days he went unfed
  const P=M.pet;if(!P||!P.last)return 0;
  const gap=daysBetween(P.last,dayKey(new Date()));
  return Math.max(0,Math.min(PET_MAX,P.love-Math.max(0,gap-1)));
}
const fedToday=()=>!!(M.pet&&M.pet.last===dayKey(new Date()));
// the panel on the title card: the happiness hearts and the Feed button
function petPanel(){
  const box=el('div','pet'),meter=el('div','pet-meter'),love=petLove();
  for(let i=0;i<PET_MAX;i++)meter.appendChild(iconImg(i<love?ICON.heart:ICON.heartEmpty));
  const lab=el('span','pet-lab');lab.textContent=love>=PET_MAX?'So happy!':love>=3?'Happy':love>=1?'Content':'Hungry';
  meter.appendChild(lab);
  const st=dailyState(),btn=el('button','pxbtn pet-feed');
  if(fedToday()){btn.disabled=true;btn.textContent='Fed today ✓';}
  else{btn.append(iconImg(ICON.treat),document.createTextNode(' Feed him'));btn.onclick=()=>feedPet(showTitle);}
  const line=el('p','pet-line');
  line.textContent=fedToday()?'Come back tomorrow to feed him again.':st&&st.day>1?`Day ${st.day} in a row: feed him for today’s reward!`:'Feed him every day for a reward. Tap him to say hi.';
  box.append(meter,btn,line);
  return box;
}
// the treat flies from the button to him, he hops, hearts float up, then the day's reward
let feeding=false;
function feedPet(then){
  if(feeding||fedToday())return;
  feeding=true;
  const st=dailyState()||{today:dayKey(new Date()),day:1};
  const btn=document.querySelector('.pet-feed'),from=(btn||hero).getBoundingClientRect(),to=hero.getBoundingClientRect();
  const tr=iconImg(ICON.treat);tr.className='pet-treat';document.body.appendChild(tr);
  const x0=from.left+from.width/2,y0=from.top+from.height/2,x1=to.left+to.width/2,y1=to.top+to.height*0.42;
  Snd.play('open');
  const done=()=>{
    tr.remove();Snd.play('item');
    M.pet={love:Math.min(PET_MAX,petLove()+1),last:dayKey(new Date())};saveMeta();
    petHop(8);
    setTimeout(()=>{feeding=false;showDaily(st,then,true);},1100);
  };
  if(!tr.animate){done();return;}
  tr.animate([{transform:`translate(${x0}px,${y0}px) scale(1)`},{transform:`translate(${(x0+x1)/2}px,${Math.min(y0,y1)-90}px) scale(1.4)`,offset:0.5},
    {transform:`translate(${x1}px,${y1}px) scale(0.6)`}],{duration:650,easing:'ease-in-out',fill:'forwards'}).finished.then(done);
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
// tapping Continue before he's been fed today
function petHungry(then){
  openOverlay({title:'Little Ghost Boy is hungry!',showHero:true,
    text:'Feed him a treat before you go, and collect today’s reward.',
    buttons:[{label:'Feed him',primary:true,fn:()=>{showTitle();setTimeout(()=>feedPet(then),250);}},{label:'Not now',fn:then}]});
}
// the back button in the top bar: to the title screen (the zone is saved after every move; Continue picks it up)
function goHome(){
  if(overlayOpen||cinematic||spot||anim||!S||S.preview||changingZone)return;
  if(napOpen())hideNap();
  showTitle();
}
