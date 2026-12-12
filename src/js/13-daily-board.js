/* ---------- the daily sparks board ----------
   Like ArithmaFish's daily board, on the same comparison server (server/src/board.js): every spark collected
   today counts (not in practice), days run midnight to midnight US Eastern, and the top 3 on days at least 5 people
   played win a prize they collect here within 7 days. Players get an id + token on first use (no sign-in) and
   pick a name, which the server checks; anyone can report a name, which hides it until Shayne reviews it.
   Sparks are counted locally and posted in small batches, so offline play still counts once back online.
   Hearts: anyone can give a heart to others on today's board (one each a day, 30 a day at most; the server checks).
   Every board fetch sends q.since (the server's clock at the last fetch) and gets back the names of who hearted us
   since; after a clear (rankCheck) those float across the screen as little cards (heartParade). No extra requests.
   Its own localStorage keys (lgb-player-v1, lgb-board-v1): the save and meta keys are untouched. */
// the top 3's prizes, given in a gift opened on the podium screen (showGift); an ad can double it
const BOARD_PRIZES=[
  {acorns:300,inv:{punch:3,vanish:3,blast:3},label:'300 spirits + 3 of every skill'},
  {acorns:150,inv:{punch:3,vanish:3,blast:3},label:'150 spirits + 3 of every skill'},
  {acorns:75,inv:{punch:3,vanish:3,blast:3},label:'75 spirits + 3 of every skill'}
];
const PLACE=['1st','2nd','3rd'];
// the daily boss challenge's weekly prizes (the top 3 of the week's golf totals; 19-boss-daily.js)
const WEEK_PRIZES=[
  {acorns:600,inv:{punch:5,vanish:5,blast:5},label:'600 spirits + 5 of every skill'},
  {acorns:400,inv:{punch:5,vanish:5,blast:5},label:'400 spirits + 5 of every skill'},
  {acorns:250,inv:{punch:5,vanish:5,blast:5},label:'250 spirits + 5 of every skill'}
];
// golf scores: -3, E (even par), +2
const golf=n=>n===0?'E':n>0?'+'+n:'−'+(-n);
const Board=(()=>{
  const PKEY='lgb-player-v1',QKEY='lgb-board-v1',TZ='America/New_York';
  // ?try=board: a pretend board (mockApi below) with made-up players, for seeing the climb and the hearts. Nothing
  // is sent anywhere and nothing is saved: the real player and board keys aren't read or written
  const mock=new URLSearchParams(location.search).get('try')==='board';
  const load=(k,d)=>{if(mock)return d;try{return JSON.parse(storeGet(k))||d;}catch(e){return d;}};
  let player=mock?{id:'me',token:'mock',name:'Little Ghost',named:true}:load(PKEY,null); // {id, token, name, named}
  const q=Object.assign({n:0,day:'',today:0},load(QKEY,{}),mock?{since:1}:{}); // n: sparks not yet posted; today: this device's count for the day
  let timer=0,results=null,gotQueue=[],gotExtra=0,back=null; // back: where Close goes (the home screen when opened from there)
  const done=()=>{const f=back;back=null;overHome=false;clearParade();(f||afterOverlay)();};
  const on=()=>!!API_URL||mock;
  const savePlayer=()=>{if(!mock)storeSet(PKEY,JSON.stringify(player));},saveQ=()=>{if(!mock)storeSet(QKEY,JSON.stringify(q));};
  const dayNow=()=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}};
  /* the countdown to the board's new day (like Meowdoku's): worked out from TZ on this device, so it needs no request.
     ?try=board&ends=20 pretends the day ends 20 minutes after the page opened. The last FINAL_MS is the endgame */
  const FINAL_MS=30*6e4,mockEnds=mock&&+new URLSearchParams(location.search).get('ends'),pageT=Date.now();
  function msLeft(){
    if(mockEnds)return Math.max(0,pageT+mockEnds*6e4-Date.now());
    try{
      const pt=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
      const v=k=>+pt.find(x=>x.type===k).value;
      return 864e5-((v('hour')*60+v('minute'))*60+v('second'))*1000-new Date().getMilliseconds();
    }catch(e){return 0;}
  }
  const clock=ms=>{const t=Math.ceil(ms/1000),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0');};
  // a ticking countdown element; it stops by itself once it leaves the page
  function countdown(cls){
    const e=el('div','lb-timer'+(cls?' '+cls:'')),lab=el('span','lt-lab'),t=el('span','lt-t');e.append(lab,t);
    const tick=()=>{
      const ms=msLeft(),fin=ms<FINAL_MS;
      e.classList.toggle('final',fin);lab.textContent=fin?'Final minutes! Board ends in':'Today’s board ends in';t.textContent=clock(ms);
    };
    tick();const iv=setInterval(()=>{if(!e.isConnected&&e.dataset.live){clearInterval(iv);return;}if(e.isConnected)e.dataset.live=1;tick();},1000);
    return e;
  }
  async function api(path,body){
    if(mock){await wait(250);return mockApi(path,body);}
    const headers={'Content-Type':'application/json'};
    if(player)headers.Authorization='Bearer '+player.token;
    const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),6000);
    try{
      const r=await fetch(API_URL+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:ctl.signal});
      const j=await r.json();
      if(r.status===401&&player&&path!=='/v1/register'){player=null;storeSet(PKEY,'null');} // the server forgot us (data deleted): start fresh
      return j;
    }finally{clearTimeout(tm);}
  }
  async function ensurePlayer(){
    if(player)return player;
    const p=await api('/v1/register',{});
    if(!p.token)throw new Error('no player');
    player={id:p.id,token:p.token,name:p.name,named:false};savePlayer();return player;
  }
  function spark(){
    if(!on())return;
    const d=dayNow();if(q.day!==d){q.day=d;q.today=0;}
    q.n++;q.today++;saveQ();
    clearTimeout(timer);timer=setTimeout(push,5000);
  }
  async function push(){
    clearTimeout(timer);
    if(!on()||!q.n||!navigator.onLine)return;
    const n=Math.min(q.n,600);
    try{
      await ensurePlayer();
      const r=await api('/v1/sparks',{n});
      if(r.ok||r.reason==='bad'||r.reason==='daily cap'){q.n=Math.max(0,q.n-n);saveQ();if(q.n)timer=setTimeout(push,1500);}
      else timer=setTimeout(push,15000); // too fast (or the server is unhappy): try again a little later
    }catch(e){timer=setTimeout(push,30000);} // offline: keep the sparks and retry
  }
  const today=()=>q.day===dayNow()?q.today:0;
  // every board fetch: also asks who hearted us since the last one, and remembers the server's clock for next time
  async function fetchBoard(){
    const b=await api('/v1/board'+(q.since?'?since='+q.since:''));
    if(b&&b.now){q.since=b.now;saveQ();}
    if(b&&b.got&&b.got.length){gotQueue.push(...b.got);gotExtra+=Math.max(0,(b.gotN||0)-b.got.length);}
    return b;
  }
  // who hearted us since the last look; .extra = how many more there were than the names we have
  const takeGot=()=>{const g=gotQueue.splice(0);g.extra=gotExtra;gotExtra=0;return g;};

  /* prizes: asked for once per launch (and whenever the board opens); a red dot on the trophy while one waits */
  async function checkPrizes(){
    if(!on()||!player||!navigator.onLine)return null;
    try{results=await api('/v1/results');}catch(e){return null;}
    checkedDay=dayNow();
    return results;
  }
  /* prizes come first: the gift screen shows at the next moment between things (the home screen, a zone clear, the
     pause menu closing), never in the middle of a zone. After a new day it asks the server again (up to 2.5 s).
     There's no Later: a gift is opened when it shows. Several days' prizes come one after another. Only one that
     couldn't be claimed (no connection) waits, until the next launch or the board (red dot on the home button) */
  let checkedDay='';const prizeSeen=new Set();
  async function prizeGate(then){
    then=then||(()=>{});
    if(!on()||!player||!navigator.onLine)return then();
    if(checkedDay!==dayNow())await Promise.race([checkPrizes(),wait(2500)]);
    const all=results?[...(results.pending||[]),...(results.weekPending||[])]:[],key=x=>x.week?'w'+x.week:x.day;
    const p=all.find(x=>!prizeSeen.has(key(x)));
    if(!p||document.querySelector('.gift-screen'))return then();
    prizeSeen.add(key(p));prizeCard(p,()=>prizeGate(then)); // the next day's prize, if any, straight after
  }
  /* a podium prize (like Meowdoku's): that day's top 3 on their pedestals, a gift to tap open (GIFT_TAPS taps), the
     prize popping out, then Collect or watch an ad to double it. The prize is claimed (and added) as the gift bursts;
     if that fails it stays waiting for next time (no Later button: prizes left unclaimed 7 days are lost). The gift is a placeholder drawn in code (drawGift) until Shayne's
     art arrives */
  const GIFT_TAPS=3;
  function prizeCard(p,then){
    // p.week: a weekly boss prize (the week's Monday; scores are golf totals), else a daily sparks prize
    const wk=!!p.week,pr=(wk?WEEK_PRIZES:BOARD_PRIZES)[p.place],d=new Date((p.week||p.day)+'T12:00:00Z').toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
    const wrap=el('div','gift-screen'),title=el('h2','cl-title'),sub=el('p','cl-sub');
    title.textContent=wk?(p.place===0?'Boss champion!':`${PLACE[p.place]} on the boss board!`):p.place===0?'Number one!':`You came ${PLACE[p.place]}!`;
    sub.textContent=wk?`Week of ${d}  ·  ${golf(p.total)}`:`${d}  ·  ${p.w.toLocaleString()} sparks`;
    wrap.append(title,sub);
    if(p.top&&p.top.length){const pod=podium(p.top,true,wk?r=>golf(r.total):null);pod.classList.add('cl-podium');wrap.appendChild(pod);}
    const stage=el('div','gift-stage'),cv=document.createElement('canvas');cv.width=cv.height=40;cv.className='gift';
    const hint=el('p','gift-hint');hint.textContent='Tap to open!';
    const out=el('div','gift-out'),acts=el('div','gift-acts');
    stage.append(cv,out);wrap.append(stage,hint,acts);
    document.body.appendChild(wrap);requestAnimationFrame(()=>wrap.classList.add('show'));
    let taps=0,busy=false;drawGift(cv,0);
    const close=()=>{wrap.classList.remove('show');setTimeout(()=>wrap.remove(),260);then&&then();};
    const reveal=mult=>{
      out.innerHTML='';
      const items=[['acorn',pr.acorns*mult],...ITEM_IDS.map(k=>[k,(pr.inv[k]||0)*mult])].filter(x=>x[1]);
      items.forEach(([k,n],i)=>{
        const it=el('div','gift-item'),c=el('span');c.textContent=k==='acorn'?`+${n}`:`×${n}`;
        it.append(iconImg(ICON[k]),c);it.style.animationDelay=(0.15+i*0.18)+'s';out.appendChild(it);
        setTimeout(()=>Snd.play('coin',1+i*0.12),150+i*180);
      });
    };
    const doubled=()=>{
      wrap.style.display='';M.acorns+=pr.acorns;for(const k in pr.inv)M.inv[k]+=pr.inv[k];saveMeta();updHud();
      Snd.play('fanfare');burstConfetti();hint.textContent='Doubled!';reveal(2);
      acts.innerHTML='';const c=smallBtn('Collect',close,true);acts.appendChild(c);
    };
    const opened=()=>{
      cv.classList.add('gone');stage.classList.add('burst');hint.textContent='Your prize!';reveal(1);
      acts.innerHTML='';
      const c=smallBtn('Collect',close),dbl=smallBtn(adFree()?'Double it!':'▶ Double it',()=>{
        wrap.style.display='none';
        watchAd(`the prize again (${pr.label})`,doubled,()=>{wrap.style.display='';});
      },true);
      acts.append(dbl,c);
    };
    wrap.onclick=async e=>{ // anywhere on the screen counts as a tap on the gift
      if(busy||taps>=GIFT_TAPS||e.target.closest('button'))return;
      taps++;Snd.play('thump',1+taps*0.15);drawGift(cv,taps);
      cv.classList.remove('shake');void cv.offsetWidth;cv.classList.add('shake');
      if(taps<GIFT_TAPS){hint.textContent=taps===1?'Again!':'One more!';return;}
      // last tap: claim it, then burst
      busy=true;hint.textContent='…';
      let r=null;try{r=await api('/v1/claim',wk?{week:p.week}:{day:p.day});}catch(e){}
      busy=false;
      if(!r||!r.ok){
        taps=0;drawGift(cv,0);hint.textContent='Couldn’t open it. Check your connection and try again later.';
        acts.innerHTML='';acts.appendChild(smallBtn('OK',close,true));return;
      }
      M.acorns+=pr.acorns;for(const k in pr.inv)M.inv[k]+=pr.inv[k];saveMeta();updHud();
      if(wk){results.weekPending=(results.weekPending||[]).filter(x=>x!==p);sub.textContent='Your weekly boss prize!';}
      else{
        results.pending=results.pending.filter(x=>x!==p);results.podiums=(results.podiums||0)+1;
        const n=results.podiums;sub.textContent=n>1?`Podium finish #${n}!`:'Your first podium finish!';
      }
      Snd.play('boom');Snd.play('fanfare');burstConfetti();opened();
    };
  }
  // the placeholder gift: a 40x40 pixel present, its lid lifting and light leaking out with each tap
  function drawGift(c,stage){
    const g=c.getContext('2d');g.clearRect(0,0,40,40);
    const lift=[0,1,3,5][Math.min(stage,3)];
    if(stage>=2){g.fillStyle='rgba(255,236,150,.85)';g.fillRect(8,15-lift,24,lift+2);}
    if(stage>=1){g.fillStyle='rgba(255,236,150,.6)';for(const [x,y] of [[5,9],[34,7],[3,20],[36,22]].slice(0,stage*2))g.fillRect(x,y-lift,2,2);}
    g.fillStyle='#5a3d8a';g.fillRect(8,17,24,20);g.fillStyle='#7a56b8';g.fillRect(9,18,22,18);
    g.fillStyle='#7ee8f0';g.fillRect(18,17,4,20);
    g.fillStyle='#5a3d8a';g.fillRect(6,11-lift,28,7);g.fillStyle='#9a74d8';g.fillRect(7,12-lift,26,5);
    g.fillStyle='#7ee8f0';g.fillRect(18,11-lift,4,7);
    g.fillStyle='#7ee8f0';g.fillRect(13,7-lift,6,4);g.fillRect(21,7-lift,6,4);g.fillStyle='#3fb8c4';g.fillRect(19,8-lift,2,3);
  }

  /* the board itself */
  const fmtLeft=ms=>{const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?`${h}h ${m}m`:`${m}m`;};
  function row(r,place){
    const e=el('div','lb-row'+(r.me?' me':'')+(place<3?' p'+(place+1):'')),pl=el('span','pl'),nm=el('span','nm'),sc=el('span','sc');
    pl.textContent=place+1;nm.textContent=r.name+(r.me?' (you)':'');sc.textContent=r.w.toLocaleString();e.append(pl,nm,sc);
    e.appendChild(heartBtn(r));
    if(!r.me&&r.id){
      const rp=el('button','rp');rp.textContent='⚑';rp.title='Report this name';rp.setAttribute('aria-label','Report '+r.name);
      rp.onclick=()=>confirmReport(r);e.appendChild(rp);
    }else e.appendChild(el('span'));
    return e;
  }
  /* the top 3 on pedestals (like Meowdoku's): 2nd, 1st, 3rd from the left, 1st tallest, each standing as the
     character they picked (AVATARS, the same list as the server's; Change character on the board). Players who
     haven't picked one get a character chosen from their player id, so it stays the same every day */
  const AVATARS=['lgb','windego','skelerbell','blobfish','thumper','slyclops','shifter','lurker'];  // no bosses: they're too big
  const AVATAR_NAMES={lgb:'Little Ghost Boy',windego:'Windego',skelerbell:'Skelerbell',blobfish:'Blobfish',thumper:'Thumper',
    slyclops:'Slyclops',shifter:'Shifter',lurker:'Lurker'};
  function avatarOf(r){
    if(r.avatar&&AVATARS.includes(r.avatar))return r.avatar;
    // the default comes from the 7 monsters only (as before picking existed), so nobody's default changes
    const pool=AVATARS.slice(1);
    let h=0;for(const ch of String(r.id||(r.me&&player&&player.id)||r.name))h=(h*31+ch.charCodeAt(0))>>>0;return pool[h%pool.length];
  }
  // a 28x30 picture of a character's first frame, cropped around the figure (feet on the bottom edge)
  function avatarCanvas(key,cls){
    const c=document.createElement('canvas');c.width=28;c.height=30;c.className=cls||'pd-av';
    const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    if(key==='lgb'){const im=IMG.lgb_big;if(im)g.drawImage(im,17,19,28,30,0,0,28,30);}
    else{const im=IMG[key];if(im)g.drawImage(im,10,3,28,30,0,0,28,30);}
    return c;
  }
  const avatar=r=>avatarCanvas(avatarOf(r));
  function avatarStep(){
    const body=el('div','lb'),note=el('p','lb-note'),grid=el('div','av-grid'),mine=avatarOf({me:true,avatar:player.avatar});
    note.textContent='Pick who stands for you on the daily board. Everyone sees it.';
    for(const k of AVATARS){
      const b=el('button','av-pick'+(k===mine?' on':''));b.setAttribute('aria-label',AVATAR_NAMES[k]);b.title=AVATAR_NAMES[k];
      const lab=el('span');lab.textContent=AVATAR_NAMES[k];b.append(avatarCanvas(k,'av-pic'),lab);
      b.onclick=async()=>{
        let r=null;try{r=await api('/v1/avatar',{avatar:k});}catch(e){}
        if(!r||!r.ok){flash('Couldn’t save that. Try again in a moment.');return;}
        player.avatar=k;savePlayer();Snd.play('item');open(`You’re ${AVATAR_NAMES[k]} now!`);
      };
      grid.appendChild(b);
    }
    body.append(note,grid);
    openOverlay({title:'Your character',body,buttons:[{label:'Back',primary:true,fn:()=>open()}]});
  }
  // static: for the climb screen (counts instead of heart buttons, no report flags)
  // fmt(r): the score to show (the boss boards' golf scores); without it, sparks and hearts
  function podium(top,stat,fmt){
    const box=el('div','podium');
    for(const place of [1,0,2]){
      const r=top[place],col=el('div','pd p'+(place+1)+(r&&r.me?' me':''));
      if(r){
        const nm=el('div','pd-nm'),sc=el('div','pd-sc');
        nm.textContent=r.me?'You':r.name;sc.textContent=fmt?fmt(r):r.w.toLocaleString();
        const foot=el('div','pd-foot');
        if(fmt){}
        else if(stat){const hb=el('span','hb'),n=el('span');n.textContent=r.hearts||0;hb.append(iconImg(r.hearts?ICON.heart:ICON.heartEmpty),n);foot.appendChild(hb);}
        else foot.appendChild(heartBtn(r));
        if(!stat&&!r.me&&r.id){const rp=el('button','rp');rp.textContent='⚑';rp.title='Report this name';rp.setAttribute('aria-label','Report '+r.name);rp.onclick=()=>confirmReport(r);foot.appendChild(rp);}
        col.append(avatar(r));
        const block=el('div','pd-block'),medal=el('div','pd-medal');medal.textContent=place+1;
        block.append(medal,nm,sc,foot);col.appendChild(block);
      }else{const block=el('div','pd-block'),medal=el('div','pd-medal');medal.textContent=place+1;block.appendChild(medal);col.append(el('div','pd-av'),block);}
      box.appendChild(col);
    }
    return box;
  }
  // a row's hearts: a button for other players (filled once you've given yours today), just the count on your own
  function heartBtn(r){
    const b=el(r.me||!r.id?'span':'button','hb'+(r.liked?' on':'')),im=iconImg(r.liked||r.me?ICON.heart:ICON.heartEmpty),n=el('span');
    n.textContent=r.hearts||0;b.append(im,n);
    if(r.me||!r.id){b.title='Hearts today';return b;}
    b.title=r.liked?'You gave a heart today':'Give a heart';b.setAttribute('aria-label',`Give ${r.name} a heart (${r.hearts||0} today)`);
    b.onclick=async()=>{
      if(r.liked)return;
      r.liked=true;b.classList.add('on');im.src=ICON.heart;n.textContent=(r.hearts||0)+1;Snd.play('heart');
      b.animate&&b.animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:260});
      let res=null;try{res=await api('/v1/heart',{id:r.id});}catch(e){}
      if(res&&res.ok){r.hearts=res.hearts;n.textContent=res.hearts;return;}
      r.liked=false;b.classList.remove('on');im.src=ICON.heartEmpty;n.textContent=r.hearts||0;
      flash(res&&res.reason==='daily cap'?'That’s all your hearts for today':'Couldn’t send the heart. Try again in a moment.');
    };
    return b;
  }
  function confirmReport(r){
    openOverlay({title:'Report this name?',text:`“${r.name}” will be hidden from the board until it’s checked. Report names that are rude, mean, or someone’s real name.`,
      buttons:[{label:'Report',primary:true,fn:async()=>{try{await api('/v1/report',{id:r.id});}catch(e){}open('Thanks! That name is hidden until it’s checked.');}},
        {label:'Cancel',fn:()=>open()}]});
  }
  function offline(){
    openOverlay({title:'Daily board',text:'The daily board needs the internet. Your sparks still count: they’re saved and sent once you’re back online.',
      buttons:[{label:'Close',primary:true,fn:done}]});
  }
  async function open(msg,from){
    if(!on())return;
    if(from){back=from;overHome=from===showTitle;}
    if(!navigator.onLine)return offline();
    openOverlay({title:'Daily board',text:'Loading…',buttons:[{label:'Close',fn:done}]});
    try{await ensurePlayer();if(q.n)await push();}catch(e){return offline();}
    if(!player.named)return nameStep(true);
    let b;try{b=await fetchBoard();}catch(e){return offline();}
    if(!b||!b.top)return offline();
    if(b.me){q.pday=dayNow();q.place=b.me.place;saveQ();}
    await checkPrizes();
    if(results&&results.pending&&results.pending.length){prizeSeen.add(results.pending[0].day);return prizeCard(results.pending[0],()=>open());}
    if(b.me&&b.me.name!==player.name&&!b.me.name.startsWith('Ghost ')){player.name=b.me.name;savePlayer();}
    if(b.me&&b.me.avatar&&b.me.avatar!==player.avatar){player.avatar=b.me.avatar;savePlayer();}
    const body=el('div','lb');
    if(msg){const m=el('p','shop-msg');m.textContent=msg;body.appendChild(m);}
    const sub=el('p','lb-sub');
    sub.textContent=b.me.place>=0?`You’re #${b.me.place+1} with ${b.me.w.toLocaleString()} sparks today.`:'Collect sparks to get on today’s board.';
    body.append(countdown(),sub);
    if(b.top.length)body.appendChild(podium(b.top.slice(0,3)));
    const list=el('div','lb-list');
    if(!b.top.length){const g=el('div','lb-gap');g.textContent='Nobody yet today. You could be first!';list.appendChild(g);}
    b.top.forEach((r,i)=>{if(i>=3)list.appendChild(row(r,i));});
    if(b.me.place>=b.top.length){const g=el('div','lb-gap');g.textContent='⋯';list.appendChild(g);list.appendChild(row({name:b.me.name,w:b.me.w,me:true,hearts:b.me.hearts},b.me.place));}
    if(list.children.length)body.appendChild(list);
    setTimeout(()=>heartParade(takeGot()),400);
    const pz=el('p','lb-note');
    pz.textContent=`Tap a heart to cheer someone on (one each a day). Top 3 each day win a prize: ${BOARD_PRIZES.map((p,i)=>PLACE[i]+' '+p.label).join('; ')}. Prizes are given on days at least ${b.minPlayers} people play.`;
    body.appendChild(pz);
    const acts=el('div','acts');acts.style.display='flex';acts.style.gap='6px';
    const cn=smallBtn(nameUnlocked()?'Change name':'🔒 Change name',()=>nameUnlocked()?nameStep(false):nameLocked());
    acts.append(smallBtn(nameUnlocked()?'Change character':'🔒 Change character',()=>nameUnlocked()?avatarStep():nameLocked('character')),cn,smallBtn('Delete my board data',confirmDelete));
    body.appendChild(acts);
    openOverlay({title:'Daily board',body,buttons:[{label:'Close',primary:true,fn:done}]});
  }
  // choosing a name: typed (checked on the server) or a random one
  function nameStep(first){
    const body=el('div','lb'),note=el('p','lb-note'),wrap=el('div','lb-name'),inp=el('input'),err=el('p','lb-err');
    note.textContent='Other players will see this name. Pick a nickname, not your real name.';
    inp.maxLength=16;inp.value=player&&player.named?player.name:'';inp.placeholder=player?player.name:'Your name';inp.autocomplete='off';inp.spellcheck=false;
    inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')save();});
    const dice=smallBtn('Random',async()=>{try{const r=await api('/v1/random-name');inp.value=r.name;err.textContent='';}catch(e){}});
    dice.style.flex='0 0 auto';wrap.append(inp,dice);body.append(note,wrap,err);
    async function save(){
      const name=inp.value.trim().replace(/\s+/g,' ')||(player&&player.name)||'';
      let r;try{r=await api('/v1/profile',{name});}catch(e){err.textContent='Couldn’t reach the board. Try again in a moment.';return;}
      if(r.error){err.textContent=r.error;return;}
      player.name=r.name||name;player.named=true;savePlayer();open(first?`Welcome to the daily board, ${player.name}!`:'Name saved.');
    }
    const ok=smallBtn('Save name',save,true);ok.style.width='100%';body.appendChild(ok);
    openOverlay({title:first?'Join the daily board':'Change your name',body,buttons:[{label:first?'Not now':'Back',fn:first?done:()=>open()}]});
    setTimeout(()=>inp.focus({preventScroll:true}),60);
  }
  // name and character changes both open up with the 7-day daily-reward streak (nameUnlocked)
  function nameLocked(what){
    const d=streakNow();
    openOverlay({title:what==='character'?'Pick your character':'Change your name',
      text:`You can ${what==='character'?'pick your character':'change your name'} after a 7-day streak: collect the daily reward 7 days in a row. ${d?`You’re on day ${d} of 7.`:'Start your streak today!'}`,
      buttons:[{label:'Back',primary:true,fn:()=>open()}]});
  }
  function confirmDelete(){
    openOverlay({title:'Delete your board data?',text:'This removes your name and sparks from the daily board, including any prizes you haven’t collected. Your game, spirits and skills stay.',
      buttons:[{label:'Delete',primary:true,fn:async()=>{
        try{await api('/v1/delete',{});}catch(e){}
        player=null;storeSet(PKEY,'null');q.n=0;saveQ();results=null;
        openOverlay({title:'Deleted',text:'Your board data is gone. Open the daily board again anytime to rejoin.',buttons:[{label:'OK',primary:true,fn:done}]});
      }},{label:'Cancel',fn:()=>open()}]});
  }
  function init(){
    if(!on())return;
    addEventListener('online',push);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)push();});
    push();
    // a prize waiting from an earlier day: on the home screen it shows right away; in a zone, at the next clear
    setTimeout(async()=>{
      await checkPrizes();
      // on the home screen: a red dot on its Daily board button
      const hb=document.querySelector('.hub-board');if(prizeWaiting()&&hb&&!hb.querySelector('.dot'))hb.appendChild(el('span','dot'));
    },2500);
  }
  /* after a clear: post this zone's sparks, then see where we stand and how far we climbed since the last look
     (q.place/q.pday remember the last place seen today, from here or from opening the board) */
  async function rankCheck(){
    if(!on()||!navigator.onLine)return null;
    try{
      if(q.n)await push();
      if(!player)return null;
      const b=await fetchBoard();if(!b||!b.me||!b.top)return null;
      const d=dayNow(),prev=q.pday===d?q.place:-1,now=b.me.place;
      q.pday=d;q.place=now;saveQ();
      if(now<0)return null;
      const passed=prev<0?[]:b.top.slice(now+1,prev+1).filter(r=>!r.me).map(r=>r.name);
      return {prev,now,players:b.players||0,passed,top:b.top,me:b.me};
    }catch(e){return null;}
  }
  /* the pretend board: 14 made-up players; your sparks count 4x so a small zone climbs a few places; the others
     creep up a little each time you clear; after each clear one to three of them send you a heart */
  let MB=null;
  function mockApi(path,body){
    if(!MB){
      const names=['Moonbeam','Misty Wisp','Pumpkin Pal','Brave Sprout','Lantern Kid','Sleepy Owl','Jelly Bean','Comet','Fuzzy Moth',
        'Pebble','Starry Night','Mossy Toad','Tiny Boo','Captain Puff'];
      MB={rows:names.map((n,i)=>({id:'p'+i,name:n,w:620-i*42+rnd(20),hearts:rnd(6),liked:false})),me:{id:'me',name:player.name,w:0,hearts:0},got:[],t:Date.now()};
    }
    const all=()=>[...MB.rows,MB.me].filter(r=>r.w>0).sort((a,b)=>b.w-a.w);
    if(path==='/v1/sparks'){
      MB.me.w+=body.n*4;MB.rows.forEach(r=>{r.w+=rnd(12);});
      // sometimes a crowd of hearts, to show the combined card
      const n=1+rnd(rnd(2)?3:9),pool=shuffle(MB.rows.slice());MB.got.push(...pool.slice(0,n).map(r=>r.name));MB.me.hearts+=n;
      return {ok:true,w:MB.me.w};
    }
    if(path.startsWith('/v1/board')){
      const list=all(),place=list.indexOf(MB.me),got=MB.got.splice(0);
      return {day:'test',top:list.slice(0,20).map(r=>({id:r.id,w:r.w,name:r===MB.me?MB.me.name:r.name,me:r===MB.me,hearts:r.hearts,liked:!!r.liked,avatar:r.avatar||null})),
        me:{place,w:MB.me.w,name:MB.me.name,hearts:MB.me.hearts,avatar:MB.me.avatar||null},players:list.length,resetsInMs:5*36e5,minPlayers:5,now:Date.now(),got};
    }
    if(path==='/v1/avatar'){MB.me.avatar=body.avatar;return {ok:true,avatar:body.avatar};}
    if(path==='/v1/heart'){const r=MB.rows.find(x=>x.id===body.id);if(!r||r.liked)return {ok:false,reason:'bad'};r.liked=true;r.hearts++;return {ok:true,hearts:r.hearts};}
    // ?try=board&prize=1 (2, 3): a prize waiting from yesterday at that place, to try the gift
    if(path==='/v1/results'){
      const pz=+new URLSearchParams(location.search).get('prize');
      if(!(pz>=1&&pz<=3)||MB.claimed)return {pending:[],podiums:MB.claimed?4:3};
      const top=MB.rows.slice(0,3).map(r=>({id:r.id,w:r.w,name:r.name,hearts:r.hearts,avatar:r.avatar||null}));
      const w=top[pz-1].w+5;top.splice(pz-1,0,{id:'me',me:true,w,name:MB.me.name,hearts:MB.me.hearts+4,avatar:MB.me.avatar||null});
      return {pending:[{day:new Date(Date.now()-864e5).toISOString().slice(0,10),place:pz-1,w,top:top.slice(0,3)}],podiums:3};
    }
    if(path==='/v1/claim'){MB.claimed=true;return {ok:true};}
    // ?daily=boss&try=board: a pretend boss board (today and the week)
    if(path==='/v1/boss'){
      const day=dayNow(),par=BOSS_PAR[dayBoss(day)];
      if(body){if(!MB.boss||body.turns<MB.boss.turns)MB.boss={turns:body.turns,lives:body.lives};}
      const rows=MB.rows.slice(0,12).map((r,i)=>({id:r.id,name:r.name,avatar:r.avatar||null,turns:par-6+i*2+(i%3),lives:3-(i%3)}));
      if(MB.boss)rows.push({id:'me',me:true,name:MB.me.name,avatar:MB.me.avatar||null,...MB.boss});
      rows.sort((a,b)=>a.turns-b.turns||b.lives-a.lives);
      const wk=MB.rows.slice(0,12).map((r,i)=>({id:r.id,name:r.name,avatar:r.avatar||null,total:-9+i*3,days:5}));
      wk.push({id:'me',me:true,name:MB.me.name,avatar:MB.me.avatar||null,total:MB.boss?MB.boss.turns-par+30:null,days:MB.boss?1:0});
      const wks=wk.filter(r=>r.total!=null).sort((a,b)=>a.total-b.total),place=rows.findIndex(r=>r.me),wplace=wks.findIndex(r=>r.me);
      if(body)return {ok:true,best:MB.boss,place};
      return {day,boss:dayBoss(day),par,players:rows.length,top:rows,me:{place,...(MB.boss||{})},
        week:{start:day,players:wks.length,top:wks,me:{place:wplace,total:wplace>=0?wks[wplace].total:null}}};
    }
    if(path==='/v1/random-name')return {name:'Misty Wisp'};
    return {ok:true};
  }
  const prizeWaiting=()=>!!(results&&results.pending&&results.pending.length);

  /* ----- the daily boss challenge's server side (the fight itself is 19-boss-daily.js) ----- */
  async function bossScore(body){
    if(!on())return null;
    try{await ensurePlayer();return await api('/v1/boss',body);}catch(e){return null;}
  }
  // the boss board: today's ranking (fewest turns) and this week's golf totals, each with the podium and a countdown
  async function bossBoard(back,tab){
    tab=tab||'day';const goBack=()=>(back||afterOverlay)();
    let b=null;
    if(on())try{await ensurePlayer();b=await api('/v1/boss');}catch(e){}
    if(!b||!b.top){openOverlay({title:'Boss board',text:on()?'Couldn’t load the boss board. Check your connection and try again.':'The boss board needs a connection.',buttons:[{label:'Back',primary:true,fn:goBack}]});return;}
    const body=el('div','lb'),tabs=el('div','lb-tabs');
    for(const [k,label] of [['day','Today'],['week','This week']]){const t=smallBtn(label,()=>bossBoard(back,k));if(k===tab)t.classList.add('on');tabs.appendChild(t);}
    body.appendChild(tabs);
    const day=tab==='day',par=b.par,rows=day?b.top:b.week.top,me=day?b.me:b.week.me;
    const fmt=day?r=>`${r.turns} (${golf(r.turns-par)})`:r=>golf(r.total);
    const cd=countdown();
    if(!day){ // the week ends Sunday night: whole days left plus today's countdown
      const wd=(new Date(b.day+'T12:00:00Z').getUTCDay()+6)%7,left=6-wd,lab=cd.querySelector('.lt-lab');
      const tick=()=>{if(left>0){cd.classList.remove('final');lab.textContent='This week ends in';cd.querySelector('.lt-t').textContent=`${left}d ${clock(msLeft())}`;}else lab.textContent=lab.textContent.replace('Today’s board','The week');};
      tick();const iv=setInterval(()=>{if(!cd.isConnected){clearInterval(iv);return;}tick();},1000);
    }
    const sub=el('p','lb-note');
    sub.textContent=day
      ?(me.place>=0?`You’re #${me.place+1} with ${me.turns} turns (${golf(me.turns-par)}). Par is ${par}.`:`Beat today’s boss to get on the board. Par is ${par}.`)
      :(me.place>=0?`You’re #${me.place+1} this week at ${golf(me.total)}.`:'Beat a daily boss to get on this week’s board.')+' Each missed day counts +10.';
    body.append(cd,sub);
    if(rows.length){body.appendChild(podium(rows.slice(0,3),true,fmt));}
    const list=el('div','lb-list');
    rows.slice(3).forEach((r,i)=>{
      const e=el('div','lb-row'+(r.me?' me':'')),pl=el('span','pl'),nm=el('span','nm'),sc=el('span','sc');
      pl.textContent=i+4;nm.textContent=r.me?'You':r.name;sc.textContent=fmt(r);e.append(pl,nm,sc);list.appendChild(e);
    });
    if(me.place>=rows.length){const e=el('div','lb-row me'),pl=el('span','pl'),nm=el('span','nm'),sc=el('span','sc');pl.textContent=me.place+1;nm.textContent='You';sc.textContent=fmt(me);e.append(pl,nm,sc);list.appendChild(e);}
    if(list.children.length)body.appendChild(list);
    const note=el('p','lb-note');
    note.textContent=`Everyone fights the same boss each day. Fewest turns wins; ties go to more lives left. The week adds up your days against par, and the top 3 win ${WEEK_PRIZES[0].label} (1st), ${WEEK_PRIZES[1].acorns} (2nd) or ${WEEK_PRIZES[2].acorns} spirits (3rd), with 5 of every skill.`;
    body.appendChild(note);
    openOverlay({title:'Boss board',body,buttons:[{label:'Back',primary:true,fn:goBack}]});
  }
  return {spark,push,open,today,init,on,rankCheck,takeGot,prizeWaiting,podium,prizeGate,countdown,msLeft,FINAL_MS,clock,dayNow,bossScore,bossBoard,golf};
})();

/* hearts from other players float across the top of the screen, right to left, one card each (like Meowdoku's).
   At most PARADE_CAP cards: with more hearts than that, the first ones get their own cards and the rest are rolled
   into one ("Comet, Pebble and Moonbeam sent you hearts, along with 5 others!"). Two lanes; each card waits until
   the one ahead in its lane has fully come in, so they never overlap; each picks one of HEART_LINES and its own
   speed. The cards go away when the screen they came with (the climb screen, the board) closes: clearParade */
const HEART_LINES=[n=>[n,' sent you a heart'],n=>[n,' thinks you’re great!'],n=>['You really impressed ',n,'!'],
  n=>[n,' is cheering you on!'],n=>[n,' loves your moves!'],n=>['A big hug from ',n,'!'],n=>[n,' says nice going!']];
const PARADE_CAP=5;
let heartLineI=rnd(HEART_LINES.length),paradeTimers=[];
function heartParade(names){
  if(!names||!names.length)return;
  let layer=$('parade');
  if(!layer){layer=el('div');layer.id='parade';layer.setAttribute('aria-live','polite');document.body.appendChild(layer);}
  const total=names.length+(names.extra||0),cards=[];
  if(total<=PARADE_CAP)names.forEach(n=>cards.push([n]));
  else{
    names.slice(0,PARADE_CAP-1).forEach(n=>cards.push([n]));
    const rest=names.slice(PARADE_CAP-1,PARADE_CAP+2),others=total-(PARADE_CAP-1)-rest.length;
    cards.push({rest,others});
  }
  const free=[0,0];
  cards.forEach((card,i)=>{
    const c=el('div','parade-card'),im=iconImg(ICON.heart),t=el('span'),bold=n=>{const b=el('b');b.textContent=n;return b;};
    if(Array.isArray(card)){
      // never the same line twice in a row
      heartLineI=(heartLineI+1+rnd(HEART_LINES.length-1))%HEART_LINES.length;
      for(const part of HEART_LINES[heartLineI](card[0]))t.appendChild(part===card[0]?bold(part):document.createTextNode(part));
    }else{ // the rest, in one card: "A, B and C sent you hearts, along with 5 others!"
      const {rest,others}=card;
      rest.forEach((n,k)=>{if(k)t.appendChild(document.createTextNode(k===rest.length-1?' and ':', '));t.appendChild(bold(n));});
      t.appendChild(document.createTextNode(others?` sent you hearts, along with ${others} ${others===1?'other':'others'}!`:' sent you hearts too!'));
      c.classList.add('many');
    }
    c.append(im,t);
    // two lanes; on the climb screen they float higher, above its title
    const lane=i%2,high=!!$('climb');c.style.top=(high?(lane?11:4):(lane?27:19))+'%';c.style.visibility='hidden';layer.appendChild(c);
    const v=0.085+Math.random()*0.045; // px per ms: about 85-130 px a second, a little different each time
    const w=c.offsetWidth,run=innerWidth+w+20,start=Math.max(free[lane],i*600);
    free[lane]=start+(w+40)/v;
    paradeTimers.push(setTimeout(()=>{
      c.style.visibility='';if(i===0)Snd.play('heart');
      if(!c.animate){setTimeout(()=>c.remove(),5000);return;}
      c.animate([{transform:'translateX(0)'},{transform:`translateX(${-run}px)`}],{duration:run/v,easing:'linear'}).finished.then(()=>c.remove(),()=>{});
    },start));
  });
}
// the screen the cards came with is closing: cards still waiting never come, the ones on screen fade out
function clearParade(){
  paradeTimers.forEach(clearTimeout);paradeTimers=[];
  const layer=$('parade');if(!layer)return;
  for(const c of [...layer.children]){c.classList.add('gone');setTimeout(()=>c.remove(),220);}
}
/* after a clear that moved you up the daily board (like Meowdoku's): the board around your new place, your row
   sliding up from where you were past the players you passed (who slide down a row), the hearts you got floating
   in on top, then Tap to continue */
const CLIMB_ROW=46;
function showClimb(rk,then){
  const wrap=el('div');wrap.id='climb';
  const top=rk.top||[],me=rk.me||{},now=rk.now,prev=rk.prev,moved=prev<0?0:prev-now;
  const title=el('h2','cl-title');title.textContent=now===0?'Number one!':moved>=5?'Big climb!':'You moved up!';
  const sub=el('p','cl-sub');sub.textContent=prev<0?`New on today’s board at #${now+1}`:`▲ ${moved} ${moved===1?'place':'places'}  ·  #${now+1} today`;
  // the top 3 on the podium (you rise onto it if you climbed into it), then the list from #4: a window of up to 5
  // around your new place (4 on short screens; your row taken from me when you're below the top 20)
  const rows=top.slice();if(now>=rows.length)rows[now]={me:true,name:me.name,w:me.w,hearts:me.hearts,avatar:me.avatar};
  const pod=rows.length?Board.podium(rows.slice(0,3),true):null;
  if(pod)pod.classList.add('cl-podium');
  const N=innerHeight<700?4:5,lo=Math.max(3,Math.min(now-1,rows.length-N)),hi=Math.min(rows.length,lo+N);
  const list=el('div','cl-list');list.style.height=Math.max(0,hi-lo)*CLIMB_ROW+'px';
  const mine=[],passed=[];
  for(let p=lo;p<hi;p++){
    const r=rows[p];if(!r)continue;
    const e=el('div','cl-row'+(r.me?' me':'')+(p<3?' p'+(p+1):''));e.style.top=(p-lo)*CLIMB_ROW+'px';
    const pl=el('span','pl'),nm=el('span','nm'),sc=el('span','sc'),hb=el('span','hb');
    pl.textContent=p+1;nm.textContent=r.me?`${r.name} (you)`:r.name;sc.textContent=(r.w||0).toLocaleString();
    hb.append(iconImg(r.hearts?ICON.heart:ICON.heartEmpty),document.createTextNode(' '+(r.hearts||0)));
    e.append(pl,nm,sc,hb);list.appendChild(e);
    if(r.me)mine.push(e);else if(prev>=0&&p>now&&p<=prev)passed.push(e);
  }
  const tap=el('span','cl-tap');tap.textContent='Tap to continue';
  wrap.append(title,sub);if(Board.msLeft()<Board.FINAL_MS)wrap.appendChild(Board.countdown('cl-timer'));if(pod)wrap.appendChild(pod);if(hi>lo)wrap.appendChild(list);wrap.appendChild(tap);document.body.appendChild(wrap);
  requestAnimationFrame(()=>wrap.classList.add('show'));
  Snd.play('reward');
  // your row starts where you were (or just below the window), the passed rows one row higher
  const from=prev<0?(hi-lo)*CLIMB_ROW:Math.min(prev-now,hi-now-lo+1)*CLIMB_ROW;
  const dur=Math.min(1600,500+moved*110);
  // onto the podium: your pedestal rises up from below
  const myPd=pod&&now<3&&pod.querySelector('.pd.me');
  if(myPd&&myPd.animate){
    myPd.animate([{transform:'translateY(70px)',opacity:0},{transform:'translateY(-8px)',opacity:1,offset:0.75},{transform:'translateY(0)'}],{duration:dur,delay:450,easing:'ease-out',fill:'backwards'});
    passed.forEach(e=>e.animate([{transform:`translateY(${-CLIMB_ROW}px)`,opacity:0},{transform:'translateY(0)',opacity:1}],{duration:700,delay:450+dur*0.35,easing:'ease-out',fill:'backwards'}));
    setTimeout(()=>{Snd.play('spark');myPd.classList.add('pop');},450+dur);
  }
  if(mine[0]&&mine[0].animate){
    mine[0].animate([{transform:`translateY(${from}px)`,opacity:prev<0?0:1},{transform:'translateY(0)',opacity:1}],{duration:dur,delay:450,easing:'cubic-bezier(.25,.8,.3,1)',fill:'backwards'});
    passed.forEach(e=>e.animate([{transform:`translateY(${-CLIMB_ROW}px)`},{transform:'translateY(0)'}],{duration:Math.min(dur,700),delay:450+dur*0.35,easing:'ease-out',fill:'backwards'}));
    setTimeout(()=>{Snd.play('spark');mine[0].classList.add('pop');},450+dur);
  }
  setTimeout(()=>heartParade(takeGotGlobal()),450+dur+250);
  let gone=false;
  const go=()=>{if(gone||performance.now()-t0<900)return;gone=true;clearParade();wrap.classList.remove('show');setTimeout(()=>{wrap.remove();then();},250);};
  const t0=performance.now();wrap.addEventListener('click',go);
  const key=e=>{if(e.key===' '||e.key==='Enter'){removeEventListener('keydown',key,true);e.preventDefault();go();}};addEventListener('keydown',key,true);
}
const takeGotGlobal=()=>Board.takeGot();
