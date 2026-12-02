/* ---------- phone notifications (app only) ----------
   In the iPhone and Android apps the game schedules its reminders on the phone itself, so no server is
   needed: when your hearts will be full again, and the next morning once you've used up the day's heart
   ads. Each time the game is put away it clears its old reminders and schedules fresh ones.
   On the web (the playtest site) there is no notification plugin, so all of this does nothing. */
const Notify=(()=>{
  const cap=window.Capacitor;
  const LN=cap&&cap.isNativePlatform&&cap.isNativePlatform()&&cap.Plugins&&cap.Plugins.LocalNotifications;
  const IDS={hearts:1,ads:2},MORNING=9;
  async function allowed(ask){
    try{
      let s=await LN.checkPermissions();
      if(ask&&s.display!=='granted'&&s.display!=='denied')s=await LN.requestPermissions();
      return s.display==='granted';
    }catch(e){return false;}
  }
  async function plan(ask){
    if(!LN)return;
    try{
      if(!(await allowed(ask)))return;
      await LN.cancel({notifications:[{id:IDS.hearts},{id:IDS.ads}]});
      tickHearts();
      const list=[],now=Date.now();
      if(M.hearts<MAX_HEARTS){
        const at=M.heartTs+(MAX_HEARTS-M.hearts)*HEART_MS;
        if(at>now+60000)list.push({id:IDS.hearts,title:'Your hearts are full!',body:'Little Ghost Boy is ready to go. Come collect some sparks.',at});
      }
      if(heartAdsLeft()===0){
        const d=new Date();d.setDate(d.getDate()+1);d.setHours(MORNING,0,0,0);
        list.push({id:IDS.ads,title:'Heart refills are back!',body:`Your ${HEART_ADS_PER_DAY} daily heart refills have refreshed.`,at:d.getTime()});
      }
      if(list.length)await LN.schedule({notifications:list.map(n=>({id:n.id,title:n.title,body:n.body,schedule:{at:new Date(n.at),allowWhileIdle:true}}))});
    }catch(e){}
  }
  // the system asks for permission the first time a reminder would actually help: when the hearts run out
  // or the day's heart ads are used up. Otherwise the game never prompts
  document.addEventListener('visibilitychange',()=>{if(document.hidden)plan(false);});
  return {native:!!LN,plan,ask:()=>plan(true)};
})();
