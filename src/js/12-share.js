/* ---------- sharing a clear or a boss win (set up like ArithmaFish's "Share your run") ----------
   A Share button on the zone-clear card and the boss-win card: a short, cute line about what just happened and a link
   to the landing page (SHARE_URL). Opens the system share sheet (Messages, Mail, AirDrop...): the Capacitor Share
   plugin in the app, the Web Share API in a browser. Where neither works (embedded previews like the Claude app) it
   copies the text and the button says so. Nothing is shared on losing. */
// the landing page (site/ in the repo). For now on the playtest site; later bithead.io/s/little-ghost-boy/
const SHARE_URL='https://little-ghost-boy.shaynereedsmith-9f5.workers.dev/site/';
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
function zoneShareText(z,finale){
  const zone=zoneLabel(z),area=(SKINS[S.skin]||{}).name||'the maze';
  const line=finale?pickOne([
    `👻🎉 Little Ghost Boy finished set ${setOf(z)}! Every spark, every zone. On to set ${setOf(z)+1}!`,
    `👻✨ Set ${setOf(z)} complete! Little Ghost Boy is getting brave out there.`])
  :pickOne([
    `👻 Little Ghost Boy just cleared zone ${zone} in ${area}!`,
    ...(S.cleanBonus?[`👻✨ Zone ${zone}: every spark collected, and not one monster got close.`]:[]),
    `👻 I helped Little Ghost Boy sneak through ${area} (zone ${zone}). The monsters never saw us coming!`,
    `👻💨 Zone ${zone} cleared! Little Ghost Boy says boo to you.`,
    `👻 Little Ghost Boy grabbed every spark in zone ${zone}. Can you keep up?`]);
  return `${line}\n${SHARE_URL}`;
}
function bossShareText(b){
  const n=BOSSES[b.id].name;
  const line=pickOne([
    `👻⚔️ Little Ghost Boy beat ${n} in ${b.turns} turns!`,
    `👻🏆 ${n} is down! Little Ghost Boy won the boss fight in ${b.turns} turns.`,
    `👻 Boss beaten: ${n}! ${b.hits?`Only ${b.hits} ${b.hits===1?'bump':'bumps'} along the way.`:'Not a single scratch!'}`]);
  return `${line}\n${SHARE_URL}`;
}
async function shareMoment(btn,text){
  const label=btn?btn.textContent:'',say=msg=>{if(btn){btn.textContent=msg;setTimeout(()=>{if(btn.isConnected)btn.textContent=label;},1800);}};
  try{
    const cap=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Share;
    if(cap){await cap.share({text,dialogTitle:'Share'});return;}
    if(navigator.share&&(!navigator.canShare||navigator.canShare({text}))){await navigator.share({text});return;}
  }catch(e){if(e&&(e.name==='AbortError'||/cancel/i.test(e.message||'')))return;}
  try{await navigator.clipboard.writeText(text);say('Copied!');return;}catch(e){}
  const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();
  try{document.execCommand('copy');say('Copied!');}catch(e){say('Couldn’t copy');}ta.remove();
}
