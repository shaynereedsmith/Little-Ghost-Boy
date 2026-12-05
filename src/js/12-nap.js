/* ---------- nap time: out of hearts ----------
   While the hearts are empty, the play area (from the board down to the controls) is covered by a cozy night
   scene: Little Ghost Boy dozing, when the next heart arrives, and the ways to get one (a heart ad). The top bar
   stays usable (spirits/shop, hearts, daily board, pause), and their cards open above it. As soon as a heart
   arrives the nap ends and the Caught card offers Keep going. showCaught() is the way in (after the last heart
   goes, on Continue at launch, and after any card closes). */
const napEl=el('div');napEl.id='nap';napEl.setAttribute('role','region');napEl.setAttribute('aria-label','Out of hearts');
napEl.innerHTML=`<div class="nap-stars"></div><div class="nap-moon"></div>
  <div class="nap-stage"><div class="nap-zzz"><i>z</i><i>z</i><i>Z</i></div><canvas class="nap-hero" width="64" height="64"></canvas></div>
  <h2 class="nap-title">Nap time</h2><p class="nap-line">Little Ghost Boy is resting while your hearts refill. Your zone, skills and spirits are safe.</p>
  <p class="nap-timer"></p><div class="nap-actions"></div>`;
document.body.appendChild(napEl);
let napPlayer=null,napTick=0,napAds=-1;
const napOpen=()=>napEl.classList.contains('show');
function placeNap(){
  const a=$('app').getBoundingClientRect(),top=Math.max(0,$('stage').getBoundingClientRect().top);
  Object.assign(napEl.style,{top:top+'px',left:a.left+'px',width:a.width+'px'});
  const h=innerHeight-top,c=napEl.querySelector('.nap-hero');
  const k=Math.max(2,Math.min(5,Math.floor((a.width-16)/64),Math.floor((h-250)/34)));
  c.style.width=c.style.height=64*k+'px';
  napEl.querySelector('.nap-stage').style.margin=`${-18*k}px 0 ${-14*k}px`; // the frame has room for his slashes: trim it
}
function showNap(){
  tickHearts();
  if(M.hearts>0){hideNap();return showCaught();}
  if(!napOpen()){
    Notify.ask();napAds=-1;napEl.classList.add('show');Snd.play('tip');Snd.sleep(true);
    if(IMG.lgb_big){if(!napPlayer)napPlayer=lgbPlayer(napEl.querySelector('.nap-hero'));napPlayer.idle();}
  }
  placeNap();napRefresh();
  clearInterval(napTick);napTick=setInterval(napRefresh,1000);
}
function hideNap(){
  if(!napOpen())return;
  napEl.classList.remove('show');clearInterval(napTick);if(napPlayer)napPlayer.stop();Snd.sleep(false);
}
function napRefresh(){
  tickHearts();updHud();
  if(M.hearts>0){hideNap();if(!overlayOpen&&S&&S.mode==='caught')showCaught();return;}
  const t=napEl.querySelector('.nap-timer');t.textContent='Next heart in ';
  const b=el('b');b.textContent=fmt(nextHeartMs());t.appendChild(b);
  const left=heartAdsLeft();if(left===napAds)return;
  napAds=left; // the buttons only change when the day's heart ads do
  const box=napEl.querySelector('.nap-actions');box.innerHTML='';
  const ad=heartAdButton(showNap);
  if(ad){const e=el('button','pxbtn btn primary');e.textContent=ad.label;e.onclick=()=>{Snd.play('click');ad.fn();};box.appendChild(e);}
  else{const p=el('p','nap-note');p.textContent='You’ve watched all of today’s heart ads. They come back tomorrow, and your hearts keep refilling until then.';box.appendChild(p);}
}
addEventListener('resize',()=>{if(napOpen())placeNap();});
