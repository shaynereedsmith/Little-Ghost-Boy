/* ---------- contextual tips ----------
   A small banner that explains a monster the first time its trick matters, and suggests a skill
   when it would really help. Pattern tips show once or twice; skill tips can come back now and then. */
const TIPS={
  cornered:{max:3,text:()=>`You’re cornered! ${M.inv.vanish>0?'Vanish lets monsters pass right through you':''}${M.inv.vanish>0&&M.inv.blast>0?', or ':''}${M.inv.blast>0?'Boo blast sends nearby monsters back to their corners':''}.`},
  blast_pair:{max:2,text:()=>'Two monsters are close together. One Boo blast sends both back to where they started.'},
  slash_lane:{max:2,text:()=>`Stuck in a Skelerbell’s lane? Use Slash on the side to ${SKIN.rows?'build a way out':'cut a way out'} before it charges.`},
  dasher_lock:{max:2,text:()=>'A Skelerbell spotted you! Next turn it turns red and shakes, then it charges down the whole lane. Get out of its line.'},
  dasher_kill:{max:1,text:()=>'A Skelerbell’s charge knocks out anything in its lane, monsters included. Lure them into its path!'},
  thumper_hear:{max:2,text:()=>'A Thumper heard something! It’s blind, but it hears anything that moves within two steps. Next turn it winds up, then it slams everything nearby. Get two steps away.'},
  thumper_kill:{max:1,text:()=>'A Thumper’s slam knocks out monsters too. Lure them close and let it do the work!'},
  shifter:{max:2,text:()=>'A Shifter! It doesn’t chase you: it walks to the marked tiles, then opens one up and closes the other off. New shortcuts work for you and the monsters alike.'},
  shifter_shift:{max:1,text:()=>'The Shifter rebuilt the maze! If it closes a tile with a spark, the spark moves onto the new opening, so every spark can still be reached.'},
  dasher_cool:{max:1,text:()=>'The Skelerbell is dizzy after charging, so it can’t lock on again for a turn. Use it to get away.'},
  hopper_ready:{max:2,text:()=>'The Blobfish’s pips are full: next turn it leaps up to three tiles toward you, even over walls and gaps. Get out of the red tiles.'},
  danger_tiles:{max:1,text:()=>'Red tiles show where a nearby monster can step next turn. Avoid ending your move on them.'},
  orb:{max:1,text:()=>'Spooked! For a few turns, monsters flee from you. Catch them for acorns before it wears off.'},
  ambusher:{max:1,text:()=>'The Ambusher heads for where you’re going, not where you are. Doubling back can shake it.'},
  lurker:{max:1,text:()=>'Lurkers only move every other turn. You can outpace them, but they never stop following.'},
  wanderer:{max:1,text:()=>'Wanderers drift around until you get close, then they give chase. Give them a wide berth.'}
};
let tipQueue=[],lastTipTurn=-99,tipTimer=null;
const tipEl=el('div');tipEl.id='tip';tipEl.setAttribute('role','status');stage.appendChild(tipEl);
function hideTip(){tipEl.classList.remove('show');clearTimeout(tipTimer);}
function showTip(id){
  M.tipSeen=M.tipSeen||{};M.tipSeen[id]=(M.tipSeen[id]||0)+1;saveMeta();
  lastTipTurn=S.turn;
  tipEl.textContent=TIPS[id].text();
  const top=S.player.y<S.H/2;tipEl.classList.toggle('low',top); // keep it away from Little Ghost Boy
  tipEl.classList.add('show');Snd.play('tip');
  clearTimeout(tipTimer);tipTimer=setTimeout(hideTip,5200);
}
function checkTips(){
  const queued=tipQueue;tipQueue=[];
  if(M.tipsOff||!S||S.preview||S.mode!=='play'||cinematic||overlayOpen)return;
  if(S.turn<lastTipTurn)lastTipTurn=-99; // a new zone restarts the turn count
  const p=S.player,act=S.enemies.filter(e=>!e.rest&&!e.scared&&!hiddenEnemies.has(e));
  const md=e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y);
  const c=[];
  // essential first: a skill would get you out of real trouble
  if(S.vanish===0&&(M.inv.vanish>0||M.inv.blast>0)){
    const bad=new Set(danger.map(d=>d[0]+','+d[1]));act.forEach(e=>bad.add(e.x+','+e.y));
    const opts=[[0,0]].concat(DIRS).filter(([dx,dy])=>S.g[p.y+dy][p.x+dx]===0);
    if(act.some(e=>md(e)<=3)&&!opts.some(([dx,dy])=>!bad.has((p.x+dx)+','+(p.y+dy))))c.push('cornered');
  }
  for(const e of act){
    if(e.type!=='dasher'||!e.aim||M.inv.punch<=0)continue;
    const side=e.aim[0]?[[0,-1],[0,1]]:[[-1,0],[1,0]];
    const walled=side.every(([dx,dy])=>S.g[p.y+dy][p.x+dx]===1);
    const cuttable=side.some(([dx,dy])=>{const x=p.x+dx,y=p.y+dy;return x>0&&y>0&&x<S.W-1&&y<S.H-1;});
    if(walled&&cuttable)c.push('slash_lane');
  }
  if(M.inv.blast>0&&act.filter(e=>Math.max(Math.abs(e.x-p.x),Math.abs(e.y-p.y))<=2).length>=2)c.push('blast_pair');
  c.push(...queued);
  // how a monster works, the first time it matters
  if(act.some(e=>e.type==='dasher'&&e.aim))c.push('dasher_lock');
  if(act.some(e=>e.type==='thumper'&&e.wind>0&&md(e)<=5))c.push('thumper_hear');
  if(act.some(e=>e.type==='hopper'&&e.charge>=3&&md(e)<=8))c.push('hopper_ready');
  if(act.some(e=>e.type==='dasher'&&e.cool>0&&md(e)<=6))c.push('dasher_cool');
  if(act.some(e=>e.type==='shifter'&&e.site&&md(e)<=8))c.push('shifter');
  if(act.some(e=>e.type==='ambusher'&&md(e)<=4))c.push('ambusher');
  if(act.some(e=>e.type==='lurker'&&md(e)<=5))c.push('lurker');
  if(act.some(e=>e.type==='wanderer'&&md(e)<=6))c.push('wanderer');
  if(danger.some(([x,y])=>Math.abs(x-p.x)+Math.abs(y-p.y)<=1))c.push('danger_tiles');
  const urgent=new Set(['cornered','slash_lane','dasher_lock','hopper_ready','orb','dasher_kill','thumper_hear','thumper_kill']);
  for(const id of c){
    const seen=(M.tipSeen&&M.tipSeen[id])||0;
    if(seen>=TIPS[id].max)continue;
    if(!urgent.has(id)&&S.turn-lastTipTurn<6)continue;
    if(urgent.has(id)&&S.turn-lastTipTurn<2)continue;
    showTip(id);break;
  }
}

