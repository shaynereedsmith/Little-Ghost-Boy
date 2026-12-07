/* ---------- HUD ---------- */
const heartImgs=[];
for(let i=0;i<MAX_HEARTS;i++){const im=iconImg(ICON.heart);heartImgs.push(im);$('hearts-row').appendChild(im);}
$('acorn-ico').src=ICON.acorn;$('shop-ico').src=ICON.acorn;
document.querySelectorAll('.item-btn').forEach(b=>{b.querySelector('img').src=ICON[b.dataset.item];});
function updHearts(){
  if(S&&S.boss)return bossHud();
  tickHearts();
  heartImgs.forEach((im,i)=>{const s=i<M.hearts?ICON.heart:ICON.heartEmpty;if(im.src!==s)im.src=s;});
  $('heart-timer').textContent=M.hearts>=MAX_HEARTS?'Hearts full':`+1 in ${fmt(nextHeartMs())}`;
  $('hearts-btn').setAttribute('aria-label',`${M.hearts} of ${MAX_HEARTS} hearts`);
}
function updStatus(){
  let t;
  if(statusMsg&&Date.now()<statusMsg.until)t=statusMsg.text;
  else if(S.armed)t=SKIN.slash.prompt;
  else if(S.vanish>0)t=`Hidden for ${S.vanish} ${S.vanish===1?'turn':'turns'}`;
  else if(S.scare>0)t=`Spooked for ${S.scare} ${S.scare===1?'turn':'turns'}`;
  else if(S.boss)t=bossStatus();
  else t=`${S.sparksLeft} ${S.sparksLeft===1?'spark':'sparks'} left`;
  $('status').textContent=t;
}
let acornHold=null; // while a zone's reward flies to the counter, the counter shows this instead of M.acorns
function updHud(){
  $('zone').textContent=S.practice?'Try':zoneLabel(S.zone);
  $('acorns').textContent=(acornHold??M.acorns).toLocaleString();
  updHearts();
  $('bar').style.width=((S.sparksTotal-S.sparksLeft)/S.sparksTotal*100)+'%';
  if(S.boss)bossHud();
  updStatus();
  document.querySelectorAll('.item-btn').forEach(b=>{
    const id=b.dataset.item,c=b.querySelector('.count'),n=M.inv[id];
    c.textContent=n>0?n:S.boss?'0':'AD';c.classList.toggle('zero',n<=0);
    b.classList.toggle('armed',id==='punch'&&!!S.armed);
    b.classList.toggle('active',id==='vanish'&&S.vanish>0);
  });
}

