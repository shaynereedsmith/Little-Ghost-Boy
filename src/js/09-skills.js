/* ---------- items ---------- */
function useItem(id){
  if(blocked()||anim)return;
  if(S.mode!=='play'){resume();return;}
  if(M.inv[id]<=0){if(S.boss)flash(`Grab a ${ITEMS[id].name} on the arena`);else adForItem(id);return;}
  if(id==='punch'){S.armed=!S.armed;Snd.play('arm');updHud();return;}
  if(id==='vanish'){
    if(S.vanish>0)return;
    if(S.boss)S.boss.skills++;
    M.inv.vanish--;S.skillsUsed=(S.skillsUsed||0)+1;S.vanish=4;Snd.play('vanish');
    // monsters lose track of him, except a Skelerbell that's already red and shaking: it charges anyway (a trap!)
    S.enemies.forEach(e=>{if(!(e.type==='dasher'&&e.wind===2&&e.aim)){e.aim=null;e.wind=0;}});
  }
  if(id==='blast'){
    M.inv.blast--;S.skillsUsed=(S.skillsUsed||0)+1;const p=S.player,now=performance.now();Snd.play('boom');
    effects.push({kind:'blast',x:p.x*T+8,y:p.y*T+8,t0:now,hooks:{},fired:new Set()});
    S.enemies.forEach(e=>{
      if(!e.rest&&(isWorm(e)?wormTiles(e):[[e.x,e.y]]).some(([x,y])=>Math.max(Math.abs(x-p.x),Math.abs(y-p.y))<=2)){
        const x=e.x,y=e.y;
        if(knockOut(e)){popups.push({x,y,text:'Boo!',t0:now});playFx('hit',x,y);}
      }
    });
    if(S.boss)bossBlast();
  }
  saveMeta();save();updHud();computeDanger();
}

function adForItem(id){
  const name=ITEMS[id].name.toLowerCase();
  watchAd(`${SKILL_AD} ${name}`,()=>{M.inv[id]+=SKILL_AD;saveMeta();updHud();flash(`+${SKILL_AD} ${name}`);});
}

