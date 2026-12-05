function startAnim(from,done){
  const long=S.enemies.some((e,i)=>Math.abs(e.x-from.e[i][0])+Math.abs(e.y-from.e[i][1])>1);
  anim={t0:performance.now(),dur:long?220:130,from,done};
}
function tinted(img,color){
  const c=el('canvas');c.width=img.width;c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=color;x.fillRect(0,0,c.width,c.height);
  return c;
}
// the hero on the title card (and other cards that show him): the big animated Little Ghost Boy when it's loaded
let titlePlayer=null;
function paintTitleHero(){
  if(IMG.lgb_big){
    hero.width=hero.height=64;hero.classList.add('big');
    if(!titlePlayer)titlePlayer=lgbPlayer(hero);
    titlePlayer.draw(0);return;
  }
  const h=hero.getContext('2d');h.imageSmoothingEnabled=false;h.clearRect(0,0,20,20);
  h.drawImage(IMG.lgb,0,0,48,48,-14,-14,48,48);
}

