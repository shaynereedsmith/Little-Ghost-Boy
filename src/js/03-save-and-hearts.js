/* ---------- persistent meta ---------- */
let M=loadMeta();
function loadMeta(){
  try{const m=JSON.parse(storeGet(META_KEY));if(m&&m.inv)return m;}catch(e){}
  return {hearts:MAX_HEARTS,heartTs:Date.now(),acorns:50,inv:{punch:1,vanish:1,blast:1},best:1,seen:[]};
}
// ?try=nap: a test of the nap screen with 20 s on the timer (12-nap.js). While it runs the real hearts are kept in
// napTest and nothing is saved, so the player's real save is untouched
let napTest=null;
// ?boss=...: the boss arena test (19-boss.js) holds the real skills here and saves nothing while it runs
let bossTest=null;
function saveMeta(){if(napTest||bossTest)return;storeSet(META_KEY,JSON.stringify(M));}
function tickHearts(){
  const now=Date.now();
  if(M.hearts>=MAX_HEARTS){M.heartTs=now;return;}
  const gain=Math.floor((now-M.heartTs)/HEART_MS);
  if(gain>0){M.hearts=Math.min(MAX_HEARTS,M.hearts+gain);M.heartTs+=gain*HEART_MS;if(M.hearts>=MAX_HEARTS)M.heartTs=now;saveMeta();}
}
function nextHeartMs(){return Math.max(0,HEART_MS-(Date.now()-M.heartTs));}
function loseHeart(){tickHearts();if(M.hearts>=MAX_HEARTS)M.heartTs=Date.now();M.hearts=Math.max(0,M.hearts-1);saveMeta();}
function addHeart(){Snd.play('heart');tickHearts();M.hearts=Math.min(MAX_HEARTS,M.hearts+1);if(M.hearts>=MAX_HEARTS)M.heartTs=Date.now();saveMeta();}
/* clean streak: zones in a row cleared without getting caught, plus the best ever. Kept on the device in
   M.clean and M.bestClean (missing in older saves). S.hit marks a zone where Little Ghost Boy got caught */
function streakOnClear(){
  if(S.hit)return `You got caught in this zone, so your clean streak starts fresh next zone.${M.bestClean?` Best: ${M.bestClean}.`:''}`;
  M.clean=(M.clean||0)+1;const best=M.clean>(M.bestClean||0);if(best)M.bestClean=M.clean;saveMeta();
  S.newBest=best&&M.clean>=3; // for the big scene
  if(M.clean===1)return `Clean clear! That starts a clean streak.${M.bestClean>1?` Best: ${M.bestClean}.`:''}`;
  return `Clean streak: ${M.clean} zones in a row without getting caught.${best?' A new best!':` Best: ${M.bestClean}.`}`;
}
function streakOnCaught(){const n=M.clean||0;S.hit=true;M.clean=0;saveMeta();return n;}
// ads for hearts are capped per calendar day; the count lives in M.heartAds ({day,n}), missing in older saves
const HEART_ADS_PER_DAY=5;
function heartAdsLeft(){const d=M.heartAds;return d&&d.day===dayKey(new Date())?Math.max(0,HEART_ADS_PER_DAY-d.n):HEART_ADS_PER_DAY;}
function useHeartAd(){const today=dayKey(new Date()),d=M.heartAds;M.heartAds={day:today,n:(d&&d.day===today?d.n:0)+1};saveMeta();if(!heartAdsLeft())Notify.ask();}
function heartAdButton(after){
  const left=heartAdsLeft();if(!left)return null;
  return {label:adFree()?`Get a free life (${left} left today)`:`Watch an ad for a life (${left} left today)`,primary:true,fn:()=>watchAd('1 life',()=>{useHeartAd();addHeart();updHud();after();})};
}
const heartAdNote=()=>heartAdsLeft()?'':' You’ve watched all of today’s life ads; they refresh tomorrow.';
function fmt(ms){const s=Math.ceil(ms/1000),m=Math.floor(s/60);return m+':'+String(s%60).padStart(2,'0');}

