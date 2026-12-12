/* ---------- the daily boss challenge ----------
   A Daily boss button on the home screen (under Start) opens ?daily=boss: today's boss (BOSS_ORDER by day, board
   time), with the fight's luck seeded from the day (seedLuck, grand in 02) so everyone gets the same fight. Scored
   like golf: the fewest turns to win, against par (BOSS_PAR); a loss doesn't score. Skills come only from the field
   (bossBegin empties the inventory for the fight; the real one is untouched, as saveMeta is off in boss fights).
   The first try each day is free; more tries cost an ad (watchAd, the simulated ad for now), unless adFree() (a
   future no-ads purchase). Tries live in their own key (lgb-boss-v1), counted when a fight starts, so reloading
   doesn't give a free try. Best scores go to the server (Board.bossScore; server/src/boss.js), which keeps each
   player's best a day, ranks the week by golf totals (a missed day counts +BOSS_MISS) and gives the week's top 3
   a prize (WEEK_PRIZES, the gift screen). BOSS_ORDER and BOSS_PAR must match server/src/boss.js. */
const BOSS_ORDER=['mush','thumper','blob'],BOSS_PAR={mush:45,thumper:40,blob:40},BOSS_MISS=10;
const DKEY='lgb-boss-v1';
const dailyMode=()=>new URLSearchParams(location.search).get('daily')==='boss';
const dayBoss=day=>BOSS_ORDER[Math.floor(Date.parse(day+'T12:00:00Z')/864e5)%BOSS_ORDER.length];
const adFree=()=>!!M.noAds; // a future "no ads" purchase: extra tries (and other ad rewards) without the ad
function dailyLoad(){
  let d=null;try{d=JSON.parse(storeGet(DKEY));}catch(e){}
  const day=Board.dayNow();
  if(!d||d.day!==day)d={day,tries:0,credits:0,best:null}; // best: {turns, lives}
  return d;
}
const dailySave=d=>storeSet(DKEY,JSON.stringify(d));
const canTry=d=>d.tries===0||d.credits>0||adFree();
const parText=(turns,par)=>{const n=turns-par;return n===0?'right on par':n<0?`${-n} under par`:`${n} over par`;};
// a small, quick seeded generator (mulberry32) from the day
function seedLuck(day){
  let a=0;for(const c of 'lgb-boss-'+day)a=(a*31+c.charCodeAt(0))>>>0;
  grand=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
// the home screen button
function dailyBossButton(){
  const d=dailyLoad(),k=dayBoss(d.day);
  return {label:d.best?`Daily boss · best ${d.best.turns} (${Board.golf(d.best.turns-BOSS_PAR[k])})`:`Daily boss: ${BOSSES[k].name}`,
    fn:()=>{location.href=location.pathname+'?daily=boss';}};
}
function makeDaily(){const day=Board.dayNow(),s=makeBoss(dayBoss(day));s.daily=day;return s;}
// the try button: free, or an ad for another go
function tryButton(label){
  const d=dailyLoad();
  if(canTry(d))return {label:d.tries===0?'Start (free try)':label||'Try again',primary:true,victory:true,fn:dailyStart};
  return {label:'▶ Watch an ad to try again',primary:true,
    fn:()=>watchAd('another try at today’s boss',()=>{const d=dailyLoad();d.credits++;dailySave(d);dailyStart();},dailyTitle)};
}
function dailyStart(){
  const d=dailyLoad();
  if(d.day!==S.daily){location.reload();return;} // a new day: today's boss
  if(!canTry(d))return dailyTitle();
  if(d.tries>0&&!adFree())d.credits--;
  d.tries++;dailySave(d);
  S=makeDaily();seedLuck(S.daily);bossBegin();
}
function dailyTitle(){
  const d=dailyLoad(),k=S.boss.id,B=BOSSES[k],par=BOSS_PAR[k];
  openOverlay({title:'Daily boss: '+B.name,showHero:true,
    text:`Everyone gets the same fight today. Like golf, beat ${B.name} in as few turns as you can: par is ${par}. You can take ${BOSS_LIFE} hits, and skills come only from the field.`
      +(d.best?` Your best today: ${d.best.turns} turns, ${parText(d.best.turns,par)}.`:''),
    buttons:[tryButton('Start'),{label:'Boss board',fn:()=>Board.bossBoard(dailyTitle)},{label:'Home',fn:backToGame}]});
  const tag=el('p','build-tag');tag.textContent='Version '+BUILD;ovActions.appendChild(tag);
}
function dailyLost(){
  const b=S.boss;
  openOverlay({title:'Knocked out!',
    text:`${BOSSES[b.id].name} still had ${b.hp} of ${b.max} health left after ${b.turns} turns. A loss doesn’t count on the board.`,
    buttons:[tryButton(),{label:'Boss board',fn:()=>Board.bossBoard(dailyLost)},{label:'Home',fn:backToGame}]});
}
function dailyWon(){
  const b=S.boss,par=BOSS_PAR[b.id],d=dailyLoad(),turns=b.turns,lives=b.life;
  const better=!d.best||turns<d.best.turns||(turns===d.best.turns&&lives>d.best.lives);
  if(better&&d.day===S.daily){d.best={turns,lives};dailySave(d);}
  const base=`You beat ${BOSSES[b.id].name} in ${turns} turns, ${parText(turns,par)}${better?'. A new best for today!':'.'}`;
  const card=()=>openOverlay({title:'Boss defeated!',text:base+' '+note,
    buttons:[tryButton(),{label:'Boss board',fn:()=>Board.bossBoard(card)},{label:'Share',stay:true,fn:btn=>shareMoment(btn,bossShareText(b))},{label:'Home',fn:backToGame}]});
  let note=Board.on()?'Saving your score…':'';
  card();
  if(!Board.on())return;
  if(Board.dayNow()!==S.daily){note='The day changed during the fight, so this one can’t count.';card();return;}
  Board.bossScore({day:S.daily,boss:b.id,turns,lives}).then(r=>{
    note=r&&r.ok?`You’re #${r.place+1} today with your best of ${r.best.turns}.`:'Couldn’t save your score. Check your connection.';
    if(overlayOpen&&ovTitle.textContent==='Boss defeated!')card();
  });
}
