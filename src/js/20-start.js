/* ---------- start ---------- */
Promise.all(Object.entries(ASSETS).map(([k,src])=>new Promise(res=>{const i=new Image();i.onload=()=>{IMG[k]=i;res();};i.onerror=res;i.src=src;}))).then(()=>{
  initSpirit();
  for(const s of [...Object.values(SHEETS),'mush']){
    TINT[s+'_scared']=tinted(IMG[s],'rgba(111,140,255,0.78)');
    TINT[s+'_flash']=tinted(IMG[s],'rgba(255,255,255,0.85)');
    TINT[s+'_red']=tinted(IMG[s],'rgba(255,60,70,0.55)');
  }
  const saved=load();
  if(saved)S=saved;else{S=makeZone(1);S.preview=true;}
  const tryType=new URLSearchParams(location.search).get('try');
  if(tryType&&practiceTypes(tryType).length)S=makePractice(practiceTypes(tryType).join(','));
  if(bossKey())S=makeBoss(bossKey());
  if(tryType==='board')S=makeBoardTest();
  if(dailyMode())S=makeDaily(); // ?daily=boss: today's boss (19-boss-daily.js)
  if(tryType==='nap'){S=makePractice('chaser');S.mode='caught';napTest={hearts:M.hearts,heartTs:M.heartTs,started:false};M.hearts=0;M.heartTs=Date.now();} // a fresh timer, or an old one would refill the hearts at once
  heroHidden=S.mode==='caught'||(!S.preview&&S.mode==='play');
  if(heroHidden&&S.mode==='play')S.enemies.forEach(e=>hiddenEnemies.add(e));
  paintTitleHero();fit();updHud();computeDanger();showTitle();
  if(!S.practice)Board.init();
  Store.init(); // the Remove ads purchase, checked with the app store (12-purchases.js; nothing on the web)
  if(S.boss)bossTest={inv:M.inv};
  requestAnimationFrame(render);
});
})();

