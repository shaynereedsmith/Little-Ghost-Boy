/* ---------- overlays ---------- */
const overlay=$('overlay'),ovTitle=$('ov-title'),ovText=$('ov-text'),ovBody=$('ov-body'),ovActions=$('ov-actions'),hero=$('hero');
// overHome: cards opened from the home screen (the daily board, the daily reward) sit over the home scene, dimmed,
// instead of over the game board. Set by whoever opens them from home; showTitle clears it
let overHome=false;
function openOverlay({title,text,body,buttons,showHero,onTick}){
  pending=null;hideTip();
  const home=overHome&&!showHero;overlay.classList.toggle('homebg',home);
  hero.style.display=showHero?'':'none';overlay.classList.toggle('splash',!!showHero);
  if(typeof titlePlayer!=='undefined'&&titlePlayer){if(showHero)titlePlayer.idle();else titlePlayer.stop();}
  ovTitle.textContent=title;ovTitle.className='';
  ovText.textContent=text||'';ovText.hidden=!text;
  ovBody.innerHTML='';if(body)ovBody.appendChild(body);
  ovActions.innerHTML='';
  (buttons||[]).forEach(b=>{
    const e=el('button','pxbtn btn'+(b.primary?' primary':''));
    e.textContent=b.label;e.disabled=!!b.disabled;
    e.onclick=()=>{
      Snd.play('click');
      if(b.stay){b.fn(e);return;} // stay: the card stays open (Share)
      // victory: Little Ghost Boy's victory animation, then the screen is cut open onto what comes next
      if(b.victory&&titlePlayer&&hero.style.display!=='none'){
        ovActions.querySelectorAll('button').forEach(x=>x.disabled=true);
        titlePlayer.victory(()=>lgbCut(lgbCutX(hero),()=>{titlePlayer.stop();closeOverlay();if(b.fn)b.fn();}));
        return;
      }
      closeOverlay();if(b.fn)b.fn();
    };
    ovActions.appendChild(e);
  });
  overlayTick=onTick||null;
  if(!overlayOpen)Snd.play('open');
  overlay.classList.add('open');overlayOpen=true;
  splashScene(!!showHero||home); // the illustrated splash scene behind the title card (12-splash-scene.js)
  const first=ovActions.querySelector('button:not(:disabled)')||ovBody.querySelector('button:not(:disabled)');
  setTimeout(()=>first&&first.focus({preventScroll:true}),30);
}
function closeOverlay(){overlay.classList.remove('open');overlayOpen=false;overlayTick=null;}
function showTitle(){
  overHome=false;
  if(S.boss)return bossTitle();
  if(napTest){ // ?try=nap
    openOverlay({title:'Nap screen test',showHero:true,
      text:'The nap screen with 20 seconds on the life timer. Poke Little Ghost Boy to wake him sooner. Your real lives and game aren’t touched.',
      buttons:[{label:'Start test',primary:true,victory:true,fn:showCaught},{label:'Back to my game',fn:backToGame}]});
    return;
  }
  if(S.boardTest){
    openOverlay({title:'Board test',showHero:true,
      text:'A pretend daily board with made-up players. Clear small zones to watch yourself climb, and see the pretend players send you hearts. Nothing is saved or sent.',
      buttons:[{label:'Start',primary:true,victory:true,fn:()=>roundIntro()},{label:'Back to my game',fn:backToGame}]});
    homePrize();
    return;
  }
  if(S.practice){
    openOverlay({title:'Practice: '+practiceName(S.practice),showHero:true,
      text:`A zone full of ${practiceName(S.practice)} to try out. Nothing here is saved, and you won’t lose any lives.`,
      buttons:[{label:'Start practice',primary:true,victory:true,fn:()=>{if(!introIfNew())roundIntro();}},{label:'Back to my game',fn:backToGame}]});
    const tag=el('p','build-tag');tag.textContent='Version '+BUILD;ovActions.appendChild(tag);
    return;
  }
  const text='Collect every spark to open the next zone. Monsters only move when you do.';
  openOverlay({title:'Little Ghost Boy',text,body:petPanel(),showHero:true,
    buttons:[S.preview?{label:'Start',primary:true,victory:true,fn:()=>maybeDaily(zoneIntro,()=>newGame(true))}:{label:`Continue zone ${zoneLabel(S.zone)}`,primary:true,victory:true,fn:()=>maybeDaily(()=>S.mode==='play'?roundIntro():S.mode==='caught'&&(tickHearts(),M.hearts>0)?respawn():resume())},dailyBossButton()]});
  // which build this is, so playtesters (and Shayne) can tell whether an update has arrived
  const tag=el('p','build-tag');tag.textContent='Version '+BUILD;ovActions.appendChild(tag);
  // a podium prize waiting: the gift screen comes first, over the home screen (once the prize list is in)
  homePrize();
}
function homePrize(){const s=S;setTimeout(()=>{if(S===s&&overlayOpen&&!cinematic)Board.prizeGate();},400);}
function monsterThumb(t){
  const c=el('canvas');c.width=32;c.height=32;
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;
  if(SHEETS[t]&&TALL.has(t)){c.height=40;x.imageSmoothingEnabled=false;x.drawImage(IMG[SHEETS[t]],0,0,48,48,-8,0,48,48);} // tall ones keep their heads
  else if(SHEETS[t])x.drawImage(IMG[SHEETS[t]],0,0,48,48,-8,-8,48,48);
  else if(t==='worm'){ // a straight three-segment worm, heading right (a wider picture than the others)
    c.width=56;c.height=24;x.imageSmoothingEnabled=false;
    const chain=[[38,4],[22,4],[6,4]];
    withOutline(x,56,24,a=>{if(IMG.fleshworm)drawFleshworm(a,IMG.fleshworm,[1,0],chain,0);else{drawWormSeg(a,chain,2,0);drawWormSeg(a,chain,1,0);drawWormHead(a,{dir:[1,0]},16,8,chain,0);}});
  }
  else drawPlaceholder(x,t,8,8,'normal',[0,1],0,false);
  return c;
}
// each new monster big and centred (4x), its name, then a line or two
function introBody(types){
  const wrap=el('div','intro'+(types.length>1?' several':''));
  const k=4; // css px per art pixel: a fixed size (the board's tile size can be tiny while the zone is still being set up)
  types.forEach(t=>{
    const row=el('div','intro-row'),c=monsterThumb(t),h=el('div','intro-name'),p=el('p');
    const f=k*(types.length>2?0.75:1);c.style.width=Math.round(c.width*f)+'px';c.style.height=Math.round(c.height*f)+'px';
    h.textContent=INFO[t][0];p.textContent=INFO[t][1];
    row.append(c,h,p);wrap.appendChild(row);
  });
  return wrap;
}
function introIfNew(){
  M.seen=M.seen||[];
  const fresh=[...new Set(S.enemies.map(e=>e.type))].filter(t=>!M.seen.includes(t));
  if(!fresh.length)return false;
  if(!S.practice){M.seen.push(...fresh);saveMeta();}
  openOverlay({title:fresh.length>1?'Meet the monsters':'New monster',body:introBody(fresh),
    buttons:[{label:'Let’s go',primary:true,fn:roundIntro}]});
  return true;
}
function showCaught(){
  if(S.boss)return bossLostCard();
  tickHearts();
  if(M.hearts<=0&&(!S.practice||napTest))return showNap();
  // a heart came while napping (on its own, or while a card was open over the nap): he wakes up and slashes back in
  if(napOpen()&&IMG.nap_layers){if(!napWaking)napWake();return;}
  hideNap();
  openOverlay({title:'Caught!',
    text:`${M.hearts} ${M.hearts===1?'life':'lives'} left. Everyone goes back to their starting spots, and the sparks you’ve collected stay collected.`
      +(S.streakLost>=2?` Your clean streak of ${S.streakLost} zones ended.`:''),
    buttons:[{label:'Keep going',primary:true,fn:respawn}]});
}
function showClear(){
  if(!S||S.mode!=='clear')return; // the zone already moved on (a late timer or a stray tap)
  if(S.boss)return bossWonCard();
  if(S.boardTest){
    openOverlay({title:'Zone cleared!',text:'Clear another to keep climbing, or open the board to see where you are and give hearts.',
      buttons:[{label:'Next zone',primary:true,fn:()=>{S=makeBoardTest();pending=null;hiddenEnemies.clear();heroHidden=true;fit();updHud();danger=[];roundIntro();}},{label:'Daily board',fn:()=>Board.open(null,()=>{S.mode==='clear'&&showClear();})},{label:'Back to my game',fn:backToGame}]});
    return;
  }
  if(S.practice){
    openOverlay({title:'Practice cleared',text:'Nice! Want another round?',
      buttons:[{label:'Practice again',primary:true,fn:()=>{S=makePractice(S.practice);startZone();}},{label:'Back to my game',fn:backToGame}]});
    return;
  }
  const finale=stageOf(S.zone)===SET_LEN,z=S.zone;
  // the card: a cheer that bounces in letter by letter, which zone you cleared, the reward counting up while
  // acorns fly into the counter at the top, then what's next and any streak or comparison news
  const body=el('div','clear-card');
  const sub=el('div','clear-sub');sub.textContent=finale?`Set ${setOf(z)} complete!`:`Zone ${zoneLabel(z)} cleared`;
  const row=el('div','reward-row'),ico=iconImg(ICON.acorn),num=el('span','reward-num'),lbl=el('span','reward-lbl');
  lbl.textContent=CURRENCY;row.append(ico,num,lbl);
  const bonus=el('div','clean-bonus');
  if(S.cleanBonus){bonus.textContent=`+${S.cleanBonus} for not getting caught!`;}
  const note=el('p','clear-note');
  note.textContent=finale?`Including a set bonus! Set ${setOf(z)+1} starts gentle again, but every stage is a notch tougher.`
    :(S.swarm?'Including a swarm bonus! ':'')+`Next up: stage ${stageOf(z)+1} of ${SET_LEN}.`;
  const msgs=el('p','clear-msgs');msgs.id='clear-msgs';msgs.textContent=[S.treatMsg,S.streakMsg,S.compareMsg].filter(Boolean).join('\n\n');
  body.append(sub,row);if(S.cleanBonus)body.appendChild(bonus);body.append(note);if(S.treatProg)body.appendChild(treatMeter(S.treatProg));body.appendChild(msgs);
  if(Board.on()&&Board.today()>0){const bl=el('p','clear-board');bl.append('Sparks today: ');const b=el('b');b.textContent=Board.today().toLocaleString();bl.append(b);body.appendChild(bl);}
  // the cheer: a big one for a clean clear, a friendly one otherwise
  const cheers=S.hit?CHEERS_OK:CHEERS;
  openOverlay({title:finale?'Amazing!':cheers[z%cheers.length],body,
    buttons:[{label:`Enter zone ${zoneLabel(z+1)}`,primary:true,fn:()=>{finishAcorns();nextZone();}},
      Board.on()&&{label:'Daily board',fn:()=>{finishAcorns();Board.open();}},
      {label:'Share',stay:true,fn:btn=>shareMoment(btn,zoneShareText(z,finale))}].filter(Boolean)});
  bounceTitle();Snd.play('cheer');
  if(finale)setTimeout(()=>{if(S.zone===z&&overlayOpen)burstConfetti();},250);
  const fly=acornHold!=null;num.textContent='+'+(fly?0:S.reward);
  if(fly)setTimeout(()=>{if(S.zone===z&&S.mode==='clear')rewardRun(S.reward,num,ico);},450);
}
const CURRENCY='spirits'; // the currency's name on the clear screen
const CHEERS=['Spook-tacular!','Boo-tiful!','Ghostly good!','Sparkly!','Wow!','Boo-rilliant!','Fang-tastic!'];
const CHEERS_OK=['Nice!','Cleared!','Good job!','Phew!','You did it!','Onward!'];
// split the card's title into letters that pop in one after another, then keep a gentle wave going
function bounceTitle(){
  const t=ovTitle.textContent;ovTitle.textContent='';ovTitle.className='cheer-title';
  [...t].forEach((ch,i)=>{const s=el('span');s.textContent=ch;s.style.setProperty('--i',i);ovTitle.appendChild(s);});
}
// the reward: the card's number counts up with climbing ticks while acorns fly from it to the counter at the top,
// which goes up as each one lands
let rewardTimers=[];
function rewardRun(n,num,from){
  const hud=$('acorn-ico'),btn=$('acorn-btn'),start=acornHold,flights=Math.min(n,14),dur=1100;
  btn.classList.add('lift');
  const t0=performance.now();
  const tick=()=>{
    const k=Math.min(1,(performance.now()-t0)/dur),v=Math.round(n*k*(2-k));
    if('+'+v!==num.textContent){num.textContent='+'+v;Snd.play('count',1+0.8*k);}
    if(k<1)rewardTimers.push(requestAnimationFrame(tick));
    else{num.classList.add('done');Snd.play('coin');}
  };
  rewardTimers.push(requestAnimationFrame(tick));
  const a=from.getBoundingClientRect(),b=hud.getBoundingClientRect();
  let landed=0;
  for(let i=0;i<flights;i++){
    rewardTimers.push(setTimeout(()=>{
      const im=iconImg(ICON.acorn);im.className='flying-acorn';document.body.appendChild(im);
      const x0=a.left+a.width/2+(Math.random()-.5)*30,y0=a.top+a.height/2,x1=b.left+b.width/2,y1=b.top+b.height/2;
      const mx=(x0+x1)/2+(Math.random()-.5)*120,my=Math.min(y0,y1)-40-Math.random()*60;
      const anim_=im.animate([
        {transform:`translate(${x0}px,${y0}px) scale(.6)`,opacity:0},
        {transform:`translate(${mx}px,${my}px) scale(1.5)`,opacity:1,offset:.45},
        {transform:`translate(${x1}px,${y1}px) scale(.9)`,opacity:1}
      ],{duration:620,easing:'cubic-bezier(.45,0,.6,1)'});
      anim_.onfinish=()=>{
        im.remove();landed++;
        acornHold=landed>=flights?null:start+Math.round(n*landed/flights);updHud();
        btn.classList.remove('bump');void btn.offsetWidth;btn.classList.add('bump');
        Snd.play('land',1+landed*0.04);
        if(landed>=flights)setTimeout(()=>btn.classList.remove('lift'),300);
      };
    },120+i*70));
  }
}
// leaving the clear screen early: drop any acorns still in the air and show the full count
function finishAcorns(){
  rewardTimers.forEach(t=>{clearTimeout(t);cancelAnimationFrame(t);});rewardTimers=[];
  document.querySelectorAll('.flying-acorn').forEach(e=>e.remove());
  acornHold=null;$('acorn-btn').classList.remove('lift','bump');updHud();
}
function openMenu(){
  if(overlayOpen||!S||S.preview||cinematic)return;
  if(S.mode!=='play'&&!napOpen()){resume();return;} // napping: the menu still opens over the nap
  openOverlay({title:'Paused',text:`Zone ${zoneLabel(S.zone)}, ${S.sparksLeft} sparks left. Your game saves after every move, so you can close this anytime.`,
    buttons:[{label:napOpen()?'Close':'Resume',primary:true,fn:()=>Board.prizeGate()},{label:'Shop',fn:openShop},
      {label:`Music: ${Snd.trackName()}`,fn:()=>{Snd.cycleMusic();openMenu();}},
      {label:`Sound effects: ${M.sfx===false?'off':'on'}`,fn:()=>{Snd.setSfx(M.sfx===false);openMenu();}},
      {label:`Tips: ${M.tipsOff?'off':'on'}`,fn:()=>{M.tipsOff=!M.tipsOff;saveMeta();if(M.tipsOff)hideTip();openMenu();}},
      S.practice?{label:'Back to my game',fn:backToGame}:napOpen()?null:{label:'Start over from zone 1',fn:newGame}].filter(Boolean)}); // no fresh start while napping (it would skip the wait)
}
function openHearts(){
  if(overlayOpen)return;
  tickHearts();
  const txt=()=>M.hearts>=MAX_HEARTS?'Your lives are full. You lose one each time a monster catches you.'
    :`You have ${M.hearts} of ${MAX_HEARTS}. One life refills every 30 minutes, and the next arrives in ${fmt(nextHeartMs())}.`+heartAdNote();
  const btns=[];
  if(M.hearts<MAX_HEARTS){const b=heartAdButton(afterOverlay);if(b)btns.push(b);}
  btns.push({label:'Close',fn:afterOverlay});
  openOverlay({title:'Lives',text:txt(),buttons:btns,onTick:()=>{tickHearts();ovText.textContent=txt();}});
}
function afterOverlay(){if(S&&!S.preview&&S.mode!=='play')resume();}
function watchAd(reward,onDone,onCancel){
  if(adFree()){Snd.play('reward');onDone();return;} // Remove ads bought: the reward at once (12-purchases.js)
  let n=5;
  const note=el('p','ad-note');note.textContent='Prototype: ads are simulated, so this is just a short wait.';
  openOverlay({title:'Ad break',text:`A short video ad would play here. Your reward: ${reward}.`,body:note,
    buttons:[{label:`Reward in ${n}`,primary:true,disabled:true,fn:()=>{Snd.play('reward');onDone();}},{label:'Cancel',fn:onCancel}],
    onTick:()=>{n--;const b=ovActions.firstChild;if(!b)return;if(n>=0)Snd.play('tick');
      if(n>0)b.textContent=`Reward in ${n}`;else{b.textContent='Collect reward';b.disabled=false;b.focus({preventScroll:true});}}});
}
function smallBtn(label,fn,primary){
  const b=el('button','pxbtn btn sm'+(primary?' primary':''));b.textContent=label;b.onclick=()=>{Snd.play('click');fn();};return b;
}
function openShop(msg){
  const body=el('div','shop');
  if(typeof msg==='string'){const m=el('p','shop-msg');m.textContent=msg;body.appendChild(m);}
  const bal=el('p','shop-bal');bal.append(iconImg(ICON.acorn),`${M.acorns} spirits`);body.appendChild(bal);
  const h1=el('h2');h1.textContent='Skills';body.appendChild(h1);
  ITEM_IDS.forEach(id=>{
    const it=ITEMS[id],row=el('div','shop-row'),info=el('div'),name=el('div','name'),desc=el('div','desc'),acts=el('div','acts');
    name.textContent=`${it.name} (you have ${M.inv[id]})`;desc.textContent=it.desc;info.append(name,desc);
    const lower=it.name.toLowerCase();
    const buy=smallBtn(`${it.price} spirits`,()=>{
      if(M.acorns<it.price)return;Snd.play('coin');M.acorns-=it.price;M.inv[id]++;saveMeta();updHud();openShop(`Bought 1 ${lower}.`);},true);
    buy.disabled=M.acorns<it.price;
    acts.append(smallBtn(adFree()?`Free: +${SKILL_AD}`:`Ad: +${SKILL_AD}`,()=>watchAd(`${SKILL_AD} ${lower}`,()=>{M.inv[id]+=SKILL_AD;saveMeta();updHud();openShop(`Added ${SKILL_AD} ${lower}.`);})),buy);
    row.append(iconImg(ICON[id]),info,acts);body.appendChild(row);
  });
  noAdsSection(body);
  const h2=el('h2');h2.textContent='Spirits';body.appendChild(h2);
  PACKS.forEach(pk=>{
    const row=el('div','shop-row'),info=el('div'),name=el('div','name'),acts=el('div','acts');
    name.textContent=`${pk.n.toLocaleString()} spirits`;info.append(name);
    acts.append(smallBtn(`Buy for ${pk.price}`,()=>{Snd.play('coin');M.acorns+=pk.n;saveMeta();updHud();
      openShop(`Added ${pk.n.toLocaleString()} spirits. This purchase was simulated.`);}));
    row.append(iconImg(ICON.acorn),info,acts);body.appendChild(row);
  });
  const note=el('p','shop-note');
  note.textContent='Prototype: ads and purchases are simulated, so nothing is charged. You also earn spirits by clearing zones and catching spooked monsters, and you can pick up extra skill charges in the maze.';
  body.appendChild(note);
  openOverlay({title:'Shop',body,buttons:[{label:'Done',primary:true,fn:afterOverlay}]});
}

