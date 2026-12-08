/* ---------- daily streak rewards ----------
   One reward per calendar day. Coming back the next day moves the streak forward;
   missing a day starts it over at day 1. After day 7 the cycle begins again. */
const DAILY=[{acorns:10},{punch:3},{acorns:50},{vanish:3},{acorns:100},{blast:3},{punch:3,vanish:3,blast:3}];
function dayKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dailyState(){
  const now=new Date(),today=dayKey(now),y=new Date(now);y.setDate(y.getDate()-1);
  const D=M.daily||{};
  if(D.last===today)return null;
  return {today,day:D.last===dayKey(y)?(D.streak%7)+1:1};
}
function rewardText(r){
  const parts=[];
  if(r.acorns)parts.push(`${r.acorns} spirits`);
  for(const id of ITEM_IDS)if(r[id])parts.push(`${r[id]} ${ITEMS[id].name}`);
  return parts.join(', ');
}
// before playing: today's reward comes from feeding him (13-pet.js), so an unfed Little Ghost Boy asks first
function maybeDaily(then){const st=dailyState();if(!st){if(then)then();return;}if(fedToday())showDaily(st,then,true);else petHungry(then);}
function showDaily(st,then,fed){
  const grid=el('div','daily');
  DAILY.forEach((r,i)=>{
    const d=i+1,tile=el('div','day'+(d<st.day?' done':d===st.day?' today':''));
    const lab=el('div','dlabel');lab.textContent=d===st.day?'Today':`Day ${d}`;
    const icons=el('div','icons');
    if(r.acorns)icons.appendChild(iconImg(ICON.acorn));
    for(const id of ITEM_IDS)if(r[id])icons.appendChild(iconImg(ICON[id]));
    const amt=el('div','amt');
    amt.textContent=d<st.day?'Collected':r.acorns?`${r.acorns}`:(i===6?'3 of each':`×${r[ITEM_IDS.find(k=>r[k])]}`);
    tile.append(lab,icons,amt);grid.appendChild(tile);
  });
  const text=fed?(st.day===1
    ?`Yum! Here’s ${rewardText(DAILY[0])}. Feed him tomorrow for a better reward.`
    :`Yum! Day ${st.day} in a row: ${rewardText(DAILY[st.day-1])}.${st.day<7?' Feed him tomorrow to keep it going.':' The full week! It starts again tomorrow.'}`)
    :st.day===1
    ?`Here’s ${rewardText(DAILY[0])} for stopping by. Come back tomorrow and the reward gets better. Miss a day and the streak starts over.`
    :`Day ${st.day} in a row! Today’s reward is ${rewardText(DAILY[st.day-1])}.${st.day<7?' Keep the streak going tomorrow.':' That’s the full week. Tomorrow the cycle starts again.'}`;
  openOverlay({title:fed?(st.day===1?'Yum!':`Day ${st.day} streak`):st.day===1?'Daily reward':`Day ${st.day} streak`,text:fed?text.replace(/^Yum! /,st.day===1?'':'Yum! '):text,body:grid,showHero:!!fed,
    buttons:[{label:'Collect',primary:true,fn:()=>{
      const r=DAILY[st.day-1];
      if(r.acorns)M.acorns+=r.acorns;
      for(const id of ITEM_IDS)if(r[id])M.inv[id]+=r[id];
      M.daily={last:st.today,streak:st.day};saveMeta();updHud();Snd.play('reward');
      if(then)then();
    }}]});
}

