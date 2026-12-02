/* ---------- effects and round intro ---------- */
function playFx(kind,tx,ty,opts){
  opts=opts||{};
  Snd.play(kind==='hit'?'hit':kind==='bolt'?'zap':'swell');
  effects.push({kind,x:tx*T+8,y:ty*T+(kind==='bolt'?T:8),t0:performance.now(),hooks:opts.hooks||{},fired:new Set(),done:opts.done});
}
function boltIn(e){
  hiddenEnemies.add(e);
  playFx('bolt',e.hx,e.hy,{hooks:{4:()=>hiddenEnemies.delete(e)}});
}
function roundIntro(){
  cinematic=true;heroHidden=true;danger=[];
  S.enemies.forEach(e=>hiddenEnemies.add(e));
  playFx('rebirth',S.player.x,S.player.y,{hooks:{15:()=>{heroHidden=false;}},done:()=>{
    const list=S.enemies.filter(e=>!e.rest);
    if(!list.length)return endIntro();
    list.forEach((e,i)=>setTimeout(()=>{
      playFx('bolt',e.x,e.y,{hooks:{4:()=>hiddenEnemies.delete(e)},done:i===list.length-1?endIntro:null});
    },i*300));
  }});
}
function endIntro(){cinematic=false;hiddenEnemies.clear();computeDanger();}

