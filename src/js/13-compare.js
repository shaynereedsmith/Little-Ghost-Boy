/* ---------- how you did compared to other players ----------
   After each clear (not practice) the game sends one small, anonymous batch to the comparison server: the zone,
   moves taken, sparks in the zone, whether you got caught, and how many skills you used. No name, account or
   player id. The server answers with how that compares with everyone else's clears of the same zone, and the
   clear screen shows one line about it. Offline, or with API_URL empty, nothing is sent and nothing is shown. */
const Compare=(()=>{
  function line(r,z){
    const lab=zoneLabel(z),out=[];
    if(r.movesPct!=null&&r.movesPct>=50)out.push(`You cleared it in fewer moves than ${r.movesPct}% of players.`);
    if(S.hit===undefined||!S.hit){if(r.cleanPct!=null&&r.cleanPct<=50)out.push(`Only ${r.cleanPct}% of players clear zone ${lab} without getting caught.`);}
    if(!out.length&&!(S.skillsUsed>0)&&r.noSkillPct!=null&&r.noSkillPct<=60)out.push(`Only ${r.noSkillPct}% of players clear zone ${lab} without using a skill.`);
    if(!out.length&&r.movesPct!=null&&r.movesPct>=25)out.push(`You cleared it in fewer moves than ${r.movesPct}% of players.`);
    return out.slice(0,2).join(' ');
  }
  async function send(){
    if(!API_URL||!navigator.onLine)return;
    const s=S,body={z:s.zone,moves:s.turn,sparks:s.sparksTotal,caught:s.hit?1:0,skills:s.skillsUsed||0};
    try{
      const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),4000);
      const res=await fetch(API_URL+'/v1/clear',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ctl.signal});
      clearTimeout(tm);if(!res.ok)return;
      const msg=line(await res.json(),body.z);
      if(!msg||S!==s)return;
      s.compareMsg=msg;save();
      // if the clear screen is already up, add the line to it
      const t=$('ov-text');if(overlayOpen&&s.mode==='clear'&&t&&!t.textContent.includes(msg))t.textContent+='\n\n'+msg;
    }catch(e){}
  }
  return {send};
})();
