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
// the daily board name can be changed only after a full 7-day streak (like ArithmaFish); M.nameFree stays true after
// that. The first name, when joining the board, is always free
const nameUnlocked=()=>!!M.nameFree;
function streakNow(){ // days in the current streak (0 if it has lapsed)
  const D=M.daily||{},now=new Date(),y=new Date(now);y.setDate(y.getDate()-1);
  return D.last===dayKey(now)||D.last===dayKey(y)?(D.streak||0):0;
}
function rewardText(r){
  const parts=[];
  if(r.acorns)parts.push(`${r.acorns} spirits`);
  for(const id of ITEM_IDS)if(r[id])parts.push(`${r[id]} ${ITEMS[id].name}`);
  return parts.join(', ');
}
/* the daily reward, on the way into the game from the home screen: prep sets the level up first (during the cut), so
   the reward card sits over the level, and then() (its intro) runs once the reward is collected */
function maybeDaily(then,prep){
  if(prep)prep();
  const st=dailyState();if(!st){if(then)then();return;}
  overHome=false;showDaily(st,()=>{if(then)then();});
}
function showDaily(st,then){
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
  const text=st.day===1
    ?`Here’s ${rewardText(DAILY[0])} for stopping by. Come back tomorrow and the reward gets better. Miss a day and the streak starts over.`
    :`Day ${st.day} in a row! Today’s reward is ${rewardText(DAILY[st.day-1])}.${st.day<7?' Keep the streak going tomorrow.':' That’s the full week. Tomorrow the cycle starts again.'}`;
  openOverlay({title:st.day===1?'Daily reward':`Day ${st.day} streak`,text,body:grid,
    buttons:[{label:'Collect',primary:true,fn:()=>{
      const r=DAILY[st.day-1];
      if(r.acorns)M.acorns+=r.acorns;
      for(const id of ITEM_IDS)if(r[id])M.inv[id]+=r[id];
      M.daily={last:st.today,streak:st.day};if(st.day>=7)M.nameFree=true;saveMeta();updHud();Snd.play('reward');
      if(then)then();
    }}]});
}

