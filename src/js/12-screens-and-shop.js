/* ---------- overlays ---------- */
const overlay=$('overlay'),ovTitle=$('ov-title'),ovText=$('ov-text'),ovBody=$('ov-body'),ovActions=$('ov-actions'),hero=$('hero');
function openOverlay({title,text,body,buttons,showHero,onTick}){
  pending=null;hideTip();
  hero.style.display=showHero?'':'none';
  ovTitle.textContent=title;
  ovText.textContent=text||'';ovText.hidden=!text;
  ovBody.innerHTML='';if(body)ovBody.appendChild(body);
  ovActions.innerHTML='';
  (buttons||[]).forEach(b=>{
    const e=el('button','pxbtn btn'+(b.primary?' primary':''));
    e.textContent=b.label;e.disabled=!!b.disabled;
    e.onclick=()=>{Snd.play('click');closeOverlay();if(b.fn)b.fn();};
    ovActions.appendChild(e);
  });
  overlayTick=onTick||null;
  if(!overlayOpen)Snd.play('open');
  overlay.classList.add('open');overlayOpen=true;
  const first=ovActions.querySelector('button:not(:disabled)')||ovBody.querySelector('button:not(:disabled)');
  setTimeout(()=>first&&first.focus({preventScroll:true}),30);
}
function closeOverlay(){overlay.classList.remove('open');overlayOpen=false;overlayTick=null;}
function showTitle(){
  if(S.practice){
    openOverlay({title:'Practice: '+INFO[S.practice][0],showHero:true,
      text:`A zone full of ${INFO[S.practice][0]}s to try out. Nothing here is saved, and you won’t lose any hearts.`,
      buttons:[{label:'Start practice',primary:true,fn:()=>{if(!introIfNew())roundIntro();}},{label:'Back to my game',fn:backToGame}]});
    const tag=el('p','build-tag');tag.textContent='Version '+BUILD;ovActions.appendChild(tag);
    return;
  }
  const text='Collect every spark to open the next zone. Monsters only move when you do. Your zone, skills and acorns are always saved.';
  openOverlay({title:'Little Ghost Boy',text,showHero:true,
    buttons:[S.preview?{label:'Start',primary:true,fn:()=>maybeDaily(newGame)}:{label:`Continue zone ${zoneLabel(S.zone)}`,primary:true,fn:()=>maybeDaily(()=>S.mode==='play'?roundIntro():resume())}]});
  // which build this is, so playtesters (and Shayne) can tell whether an update has arrived
  const tag=el('p','build-tag');tag.textContent='Version '+BUILD;ovActions.appendChild(tag);
}
function monsterThumb(t){
  const c=el('canvas');c.width=32;c.height=32;
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;
  if(SHEETS[t])x.drawImage(IMG[SHEETS[t]],0,0,48,48,-8,-8,48,48);
  else drawPlaceholder(x,t,8,8,'normal',[0,1],0,false);
  return c;
}
function introBody(types){
  const wrap=el('div','intro');
  types.forEach(t=>{
    const row=el('div','intro-row');
    const p=el('p'),s=el('strong');s.textContent=INFO[t][0];p.append(s,' '+INFO[t][1]);
    row.append(monsterThumb(t),p);wrap.appendChild(row);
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
  tickHearts();
  if(M.hearts<=0)return showNoHearts();
  openOverlay({title:'Caught!',
    text:`${M.hearts} ${M.hearts===1?'heart':'hearts'} left. Everyone goes back to their starting spots, and the sparks you’ve collected stay collected.`
      +(S.streakLost>=2?` Your clean streak of ${S.streakLost} zones ended.`:''),
    buttons:[{label:'Keep going',primary:true,fn:respawn}]});
}
function showNoHearts(){
  Notify.ask();
  const txt=()=>`Your next heart arrives in ${fmt(nextHeartMs())}. Your zone and skills are safe while you wait.`+heartAdNote();
  openOverlay({title:'Out of hearts',text:txt(),
    buttons:[heartAdButton(showCaught),{label:'Close'}].filter(Boolean),
    onTick:()=>{tickHearts();if(M.hearts>0)showCaught();else ovText.textContent=txt();}});
}
function showClear(){
  if(!S||S.mode!=='clear')return; // the zone already moved on (a late timer or a stray tap)
  if(S.practice){
    openOverlay({title:'Practice cleared',text:'Nice! Want another round?',
      buttons:[{label:'Practice again',primary:true,fn:()=>{S=makePractice(S.practice);startZone();}},{label:'Back to my game',fn:backToGame}]});
    return;
  }
  const finale=stageOf(S.zone)===SET_LEN;
  openOverlay({title:finale?`Set ${setOf(S.zone)} complete!`:`Zone ${zoneLabel(S.zone)} cleared`,
    text:(finale?`+${S.reward} acorns, including a set bonus. Set ${setOf(S.zone)+1} starts gentle again, but every stage is a notch tougher.`
      :`+${S.reward} acorns${S.swarm?', including a swarm bonus':''}. Next up: stage ${stageOf(S.zone)+1} of ${SET_LEN}.`)
      +(S.streakMsg?'\n\n'+S.streakMsg:'')+(S.compareMsg?'\n\n'+S.compareMsg:''),
    buttons:[{label:`Enter zone ${zoneLabel(S.zone+1)}`,primary:true,fn:nextZone}]});
}
function openMenu(){
  if(overlayOpen||!S||S.preview||cinematic)return;
  if(S.mode!=='play'){resume();return;}
  openOverlay({title:'Paused',text:`Zone ${zoneLabel(S.zone)}, ${S.sparksLeft} sparks left. Your game saves after every move, so you can close this anytime.`,
    buttons:[{label:'Resume',primary:true},{label:'Shop',fn:openShop},
      {label:`Music: ${Snd.trackName()}`,fn:()=>{Snd.cycleMusic();openMenu();}},
      {label:`Sound effects: ${M.sfx===false?'off':'on'}`,fn:()=>{Snd.setSfx(M.sfx===false);openMenu();}},
      {label:`Tips: ${M.tipsOff?'off':'on'}`,fn:()=>{M.tipsOff=!M.tipsOff;saveMeta();if(M.tipsOff)hideTip();openMenu();}},
      S.practice?{label:'Back to my game',fn:backToGame}:{label:'Start over from zone 1',fn:newGame}]});
}
function openHearts(){
  if(overlayOpen)return;
  tickHearts();
  const txt=()=>M.hearts>=MAX_HEARTS?'Your hearts are full. You lose one each time a monster catches you.'
    :`You have ${M.hearts} of ${MAX_HEARTS}. One heart refills every 30 minutes, and the next arrives in ${fmt(nextHeartMs())}.`+heartAdNote();
  const btns=[];
  if(M.hearts<MAX_HEARTS){const b=heartAdButton(afterOverlay);if(b)btns.push(b);}
  btns.push({label:'Close',fn:afterOverlay});
  openOverlay({title:'Hearts',text:txt(),buttons:btns,onTick:()=>{tickHearts();ovText.textContent=txt();}});
}
function afterOverlay(){if(S&&!S.preview&&S.mode!=='play')resume();}
function watchAd(reward,onDone){
  let n=5;
  const note=el('p','ad-note');note.textContent='Prototype: ads are simulated, so this is just a short wait.';
  openOverlay({title:'Ad break',text:`A short video ad would play here. Your reward: ${reward}.`,body:note,
    buttons:[{label:`Reward in ${n}`,primary:true,disabled:true,fn:()=>{Snd.play('reward');onDone();}},{label:'Cancel'}],
    onTick:()=>{n--;const b=ovActions.firstChild;if(!b)return;if(n>=0)Snd.play('tick');
      if(n>0)b.textContent=`Reward in ${n}`;else{b.textContent='Collect reward';b.disabled=false;b.focus({preventScroll:true});}}});
}
function smallBtn(label,fn,primary){
  const b=el('button','pxbtn btn sm'+(primary?' primary':''));b.textContent=label;b.onclick=()=>{Snd.play('click');fn();};return b;
}
function openShop(msg){
  const body=el('div','shop');
  if(typeof msg==='string'){const m=el('p','shop-msg');m.textContent=msg;body.appendChild(m);}
  const bal=el('p','shop-bal');bal.append(iconImg(ICON.acorn),`${M.acorns} acorns`);body.appendChild(bal);
  const h1=el('h2');h1.textContent='Skills';body.appendChild(h1);
  ITEM_IDS.forEach(id=>{
    const it=ITEMS[id],row=el('div','shop-row'),info=el('div'),name=el('div','name'),desc=el('div','desc'),acts=el('div','acts');
    name.textContent=`${it.name} (you have ${M.inv[id]})`;desc.textContent=it.desc;info.append(name,desc);
    const lower=it.name.toLowerCase();
    const buy=smallBtn(`${it.price} acorns`,()=>{
      if(M.acorns<it.price)return;Snd.play('coin');M.acorns-=it.price;M.inv[id]++;saveMeta();updHud();openShop(`Bought 1 ${lower}.`);},true);
    buy.disabled=M.acorns<it.price;
    acts.append(smallBtn(`Ad: +${SKILL_AD}`,()=>watchAd(`${SKILL_AD} ${lower}`,()=>{M.inv[id]+=SKILL_AD;saveMeta();updHud();openShop(`Added ${SKILL_AD} ${lower}.`);})),buy);
    row.append(iconImg(ICON[id]),info,acts);body.appendChild(row);
  });
  const h2=el('h2');h2.textContent='Acorns';body.appendChild(h2);
  PACKS.forEach(pk=>{
    const row=el('div','shop-row'),info=el('div'),name=el('div','name'),acts=el('div','acts');
    name.textContent=`${pk.n.toLocaleString()} acorns`;info.append(name);
    acts.append(smallBtn(`Buy for ${pk.price}`,()=>{Snd.play('coin');M.acorns+=pk.n;saveMeta();updHud();
      openShop(`Added ${pk.n.toLocaleString()} acorns. This purchase was simulated.`);}));
    row.append(iconImg(ICON.acorn),info,acts);body.appendChild(row);
  });
  const note=el('p','shop-note');
  note.textContent='Prototype: ads and purchases are simulated, so nothing is charged. You also earn acorns by clearing zones and catching spooked monsters, and you can pick up extra skill charges in the maze.';
  body.appendChild(note);
  openOverlay({title:'Shop',body,buttons:[{label:'Done',primary:true,fn:afterOverlay}]});
}

