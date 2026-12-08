/* ---------- sound: synthesized effects and music ---------- */
const Snd=(()=>{
  let ac=null,comp,sfxBus,musBus,pumpBus,leadIn,verb,noiseBuf,timer=null,started=false;
  const last={};
  const R=a=>1+(Math.random()-.5)*a;
  const mtof=n=>440*Math.pow(2,(n-69)/12);
  function makeVerb(){
    const c=ac.createConvolver(),len=ac.sampleRate*2.4,b=ac.createBuffer(2,len,ac.sampleRate);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);}
    c.buffer=b;const g=ac.createGain();g.gain.value=0.5;c.connect(g);g.connect(comp);return c;
  }
  function init(){
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
    ac=new AC();
    comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;comp.connect(ac.destination);
    sfxBus=ac.createGain();sfxBus.gain.value=M.sfx===false?0:0.6;sfxBus.connect(comp);
    musBus=ac.createGain();musBus.gain.value=0.3;musBus.connect(comp);
    pumpBus=ac.createGain();pumpBus.connect(musBus);
    noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    verb=makeVerb();
    // dotted-eighth echo for the lead
    const dl=ac.createDelay(1),fb=ac.createGain(),lp=ac.createBiquadFilter();
    dl.delayTime.value=STEP*3;fb.gain.value=0.42;lp.type='lowpass';lp.frequency.value=2600;
    leadIn=ac.createGain();leadIn.connect(musBus);leadIn.connect(dl);
    dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(musBus);lp.connect(verb);
    return true;
  }
  let silentEl=null,primed=false;
  function silentURL(){
    // half a second of silent WAV, built on the fly
    const n=4000,b=new Uint8Array(44+n),v=new DataView(b.buffer);
    const w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i);};
    w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);
    v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);
    w(36,'data');v.setUint32(40,n,true);b.fill(128,44);
    let s='';for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
    return 'data:audio/wav;base64,'+btoa(s);
  }
  function unlock(){
    if(!ac&&!init())return;
    // iPhones mute Web Audio when the ring/silent switch is on silent; asking for
    // media playback (and keeping a silent media track running) lets the game be heard
    try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}
    try{
      if(!silentEl){silentEl=new Audio(silentURL());silentEl.loop=true;silentEl.setAttribute('playsinline','');}
      if(silentEl.paused){const pr=silentEl.play();if(pr&&pr.catch)pr.catch(()=>{});}
    }catch(e){}
    if(ac.state!=='running'){const pr=ac.resume();if(pr&&pr.catch)pr.catch(()=>{});}
    if(!primed){
      try{const s=ac.createBufferSource();s.buffer=ac.createBuffer(1,1,22050);s.connect(ac.destination);s.start(0);primed=true;}catch(e){}
    }
    if(!started&&M.music!==false&&!document.hidden)startMusic();
  }
  // ---- building blocks; t is an absolute AudioContext time ----
  function env(g,t,a,peak,dur){
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(peak,0.0002),t+a);
    g.gain.exponentialRampToValueAtTime(0.0001,t+Math.max(dur,a+0.01));
  }
  function tone(o){
    const t=o.at!=null?o.at:ac.currentTime+(o.t||0),dur=o.dur||0.15;
    const osc=ac.createOscillator();osc.type=o.type||'sine';osc.frequency.setValueAtTime(o.f,t);
    if(o.f2)osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.f2),t+(o.slide||dur));
    if(o.detune)osc.detune.value=o.detune;
    const g=ac.createGain();env(g,t,o.attack||0.004,o.vol||0.2,dur);
    let n=osc;
    if(o.lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;f.Q.value=o.q||0.8;osc.connect(f);n=f;}
    n.connect(g);g.connect(o.dest||sfxBus);
    if(o.wet){const w=ac.createGain();w.gain.value=o.wet;g.connect(w);w.connect(verb);}
    osc.start(t);osc.stop(t+dur+0.05);
  }
  function noise(o){
    const t=o.at!=null?o.at:ac.currentTime+(o.t||0),dur=o.dur||0.1;
    const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;
    const f=ac.createBiquadFilter();f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);
    if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+dur);f.Q.value=o.q||1;
    const g=ac.createGain();env(g,t,o.attack||0.002,o.vol||0.2,dur);
    s.connect(f);f.connect(g);g.connect(o.dest||sfxBus);
    if(o.wet){const w=ac.createGain();w.gain.value=o.wet;g.connect(w);w.connect(verb);}
    s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);
  }
  // ---- effects: every call is nudged in pitch and level so repeats don't sound identical ----
  let streak=0,lastSpark=0;
  const FX={
    step(r,v){tone({f:230*r,f2:150*r,dur:0.07,vol:0.1*v});noise({ft:'lowpass',f:500*r,dur:0.03,vol:0.04*v});},
    wait(r,v){tone({type:'triangle',f:330*r,dur:0.06,vol:0.06*v});},
    bump(r,v){tone({f:120*r,f2:55,dur:0.13,vol:0.28*v});noise({ft:'lowpass',f:350,dur:0.05,vol:0.08*v});},
    spark(r,v){
      const now=ac.currentTime;streak=now-lastSpark<0.9?Math.min(streak+1,10):0;lastSpark=now;
      const semis=[0,2,4,7,9,12,14,16,19,21,24][streak];
      const f=784*Math.pow(2,semis/12)*R(0.025);
      tone({type:'triangle',f,dur:0.09,vol:0.1*v});tone({f:f*2,dur:0.06,vol:0.03*v});
    },
    item(r,v){tone({type:'triangle',f:660*r,dur:0.14,vol:0.16*v,wet:0.3});tone({type:'triangle',f:990*r,t:0.07,dur:0.2,vol:0.16*v,wet:0.3});},
    orb(r,v){[523,659,784,1047].forEach((f,i)=>tone({type:'triangle',f:f*r,t:i*0.06,dur:0.32,vol:0.13*v,wet:0.5}));},
    clear(r,v){[523,659,784,1047,1319].forEach((f,i)=>tone({type:'square',lp:2600,f:f*r,t:i*0.09,dur:i===4?0.6:0.18,vol:0.1*v,wet:0.4}));},
    eat(r,v){tone({type:'square',lp:2000,f:300*r,f2:900*r,dur:0.12,vol:0.1*v});tone({type:'triangle',f:1320*r,t:0.09,dur:0.16,vol:0.1*v});},
    caught(r,v){tone({type:'sawtooth',lp:1400,f:440*r,f2:110,dur:0.55,vol:0.16*v,wet:0.3});tone({type:'square',lp:900,f:220*r,f2:55,dur:0.5,vol:0.07*v});},
    hit(r,v){noise({f:1800*r,f2:300,q:0.8,dur:0.26,vol:0.32*v});tone({f:170*r,f2:40,dur:0.22,vol:0.38*v});},
    swell(r,v){tone({f:220*r,f2:880*r,slide:1,dur:1.05,attack:0.75,vol:0.07*v,wet:0.6});noise({ft:'highpass',f:500,f2:4000,dur:1,attack:0.8,vol:0.04*v,wet:0.5});},
    burst(r,v){tone({type:'triangle',f:1200*r,f2:300,dur:0.25,vol:0.17*v,wet:0.5});noise({ft:'highpass',f:3000*r,dur:0.2,vol:0.12*v});tone({f:95*r,f2:40,dur:0.3,vol:0.32*v});},
    zap(r,v){tone({type:'sawtooth',lp:3200,f:2400*r,f2:140,dur:0.22,vol:0.11*v,wet:0.2});noise({f:4200*r,q:2,dur:0.12,vol:0.1*v});},
    slash(r,v){noise({f:600*r,f2:5200*r,q:2.2,dur:0.18,vol:0.32*v});},
    arm(r,v){tone({type:'square',lp:2400,f:600*r,dur:0.04,vol:0.06*v});tone({type:'square',lp:2400,f:900*r,t:0.045,dur:0.05,vol:0.06*v});},
    vanish(r,v){tone({f:900*r,f2:200,dur:0.5,vol:0.11*v,wet:0.6});noise({ft:'highpass',f:6000,f2:1500,dur:0.4,vol:0.04*v,wet:0.4});},
    boom(r,v){tone({f:125*r,f2:35,dur:0.6,vol:0.45*v});noise({ft:'lowpass',f:900*r,f2:100,dur:0.5,vol:0.28*v,wet:0.3});tone({type:'triangle',f:330*r,f2:210,t:0.03,dur:0.4,vol:0.08*v});},
    hop(r,v){tone({type:'square',lp:1500,f:200*r,f2:620*r,dur:0.12,vol:0.09*v});tone({type:'square',lp:1500,f:620*r,f2:240,t:0.12,dur:0.16,vol:0.08*v});},
    dash(r,v){noise({f:300*r,f2:3200*r,q:3,dur:0.26,vol:0.28*v});tone({type:'sawtooth',lp:600,f:120*r,f2:60,dur:0.22,vol:0.08*v});},
    alert(r,v){tone({type:'square',lp:3000,f:1046*r,dur:0.06,vol:0.07*v});tone({type:'square',lp:3000,f:1046*r,t:0.09,dur:0.07,vol:0.07*v});},
    click(r,v){tone({type:'triangle',f:1200*r,dur:0.03,vol:0.07*v});noise({ft:'highpass',f:5000,dur:0.015,vol:0.03*v});},
    open(r,v){tone({f:420*r,f2:720*r,dur:0.12,vol:0.06*v});},
    coin(r,v){tone({type:'square',lp:3000,f:988*r,dur:0.08,vol:0.08*v});tone({type:'square',lp:3000,f:1319*r,t:0.07,dur:0.25,vol:0.08*v,wet:0.3});},
    reward(r,v){[784,988,1175,1568].forEach((f,i)=>tone({type:'triangle',f:f*r,t:i*0.07,dur:0.25,vol:0.11*v,wet:0.4}));},
    heart(r,v){[659,880,1319].forEach((f,i)=>tone({f:f*r,t:i*0.08,dur:0.3,vol:0.13*v,wet:0.4}));},
    fanfare(r,v){
      [523,659,784,1047,784,1047].forEach((f,i)=>tone({type:'square',lp:2800,f:f*r,t:i*0.085,dur:0.16,vol:0.09*v,wet:0.3}));
      [1047,1319,1568,2093].forEach(f=>tone({type:'triangle',f:f*r,t:0.55,dur:1.2,attack:0.02,vol:0.07*v,wet:0.6}));
      tone({type:'sawtooth',lp:1200,f:262*r,t:0.55,dur:1.2,vol:0.06*v,wet:0.4});
      noise({ft:'highpass',f:5000,t:0.55,dur:1,vol:0.12*v,wet:0.5});
      tone({f:110,f2:45,t:0.55,dur:0.4,vol:0.35*v});
      for(let i=0;i<10;i++)tone({f:2093*Math.pow(2,rnd(8)/12)*r,t:0.62+i*0.07,dur:0.12,vol:0.03*v,wet:0.6});
    },
    whoosh(r,v){noise({f:300*r,f2:2600*r,q:1.5,dur:0.5,attack:0.3,vol:0.17*v,wet:0.3});},
    zone(r,v){[392,523,659,784].forEach((f,i)=>tone({type:'triangle',f:f*r,t:i*0.06,dur:0.8,attack:0.01,vol:0.08*v,wet:0.6}));tone({f:98,f2:49,dur:0.5,vol:0.3*v});},
    tip(r,v){tone({type:'triangle',f:880*r,dur:0.08,vol:0.05*v});tone({type:'triangle',f:1175*r,t:0.07,dur:0.14,vol:0.05*v,wet:0.3});},
    windup(r,v){tone({type:'sawtooth',lp:900,f:70*r,f2:140*r,dur:0.5,attack:0.3,vol:0.12*v});noise({f:500*r,f2:1400,q:4,dur:0.45,attack:0.3,vol:0.08*v});},
    gust(r,v){noise({ft:'bandpass',f:260*r,f2:900*r,q:0.8,dur:2.4,attack:1.1,vol:0.09*v,wet:0.3});noise({ft:'highpass',f:2500,f2:5000,dur:2,attack:1,vol:0.02*v});},
    hear(r,v){tone({f:520*r,f2:780*r,dur:0.16,vol:0.08*v,wet:0.3});tone({type:'triangle',f:390*r,t:0.12,dur:0.12,vol:0.05*v});},
    thump(r,v){tone({f:90*r,f2:32,dur:0.55,vol:0.55*v});noise({ft:'lowpass',f:700*r,f2:80,dur:0.45,vol:0.32*v,wet:0.3});tone({type:'square',lp:500,f:60*r,f2:40,dur:0.3,vol:0.1*v});},
    shift(r,v){noise({ft:'lowpass',f:1400*r,f2:180,dur:0.35,vol:0.3*v,wet:0.2});tone({type:'square',lp:700,f:180*r,f2:90*r,dur:0.18,vol:0.08*v});tone({type:'triangle',f:330*r,t:0.16,dur:0.12,vol:0.05*v,wet:0.3});},
    tick(r,v){tone({f:1500*r,dur:0.02,vol:0.04*v});},
    count(r,v){tone({type:'square',lp:3400,f:880*r,dur:0.035,vol:0.05*v});},
    land(r,v){tone({type:'square',lp:3000,f:1175*r,dur:0.05,vol:0.06*v});tone({type:'triangle',f:1760*r,t:0.04,dur:0.12,vol:0.05*v,wet:0.3});},
    cheer(r,v){[784,988,1175,1568,1976].forEach((f,i)=>tone({type:'square',lp:3200,f:f*r,t:i*0.05,dur:0.12,vol:0.07*v,wet:0.4}));tone({type:'triangle',f:2349*r,t:0.27,dur:0.5,vol:0.06*v,wet:0.6});}
  };
  // pitch: an optional multiplier, so a run of the same sound can climb (the reward counter)
  function play(name,pitch){
    if(!ac||M.sfx===false||ac.state!=='running'||!FX[name])return;
    const now=performance.now();if(last[name]&&now-last[name]<35)return;last[name]=now;
    FX[name](pitch?pitch*R(0.03):R(0.12),R(0.3));
  }

  // ---- music: four-on-the-floor house with a spacey lead, 122 bpm ----
  const BPM=122,STEP=60/BPM/4;
  const CHORDS=[
    {root:45,pad:[57,60,64,67,71]}, // Am9
    {root:41,pad:[53,57,60,64]},    // Fmaj7
    {root:38,pad:[50,53,57,60,64]}, // Dm9
    {root:40,pad:[52,55,59,62]}     // Em7
  ];
  const PENT=[69,72,74,76,79,81,84,86,88];
  let nextT=0,step=0,phrases=null,sleeping=false; // sleeping: the nap is showing, so the lullaby plays
  function newPhrase(){
    const p=[],slots=[0,2,3,6,8,10,11,14];let idx=2+rnd(3);
    for(let b=0;b<2;b++)for(const s of slots){
      if(Math.random()<0.5){
        idx=Math.max(0,Math.min(PENT.length-1,idx+[-2,-1,0,1,2][rnd(5)]));
        p.push({at:b*16+s,n:PENT[idx],len:[1,2,3,4,6][rnd(5)]});
      }
    }
    return p;
  }
  function kick(t){
    tone({at:t,f:150,f2:46,slide:0.11,dur:0.32,vol:0.9,dest:musBus});
    noise({at:t,ft:'highpass',f:3000,dur:0.012,vol:0.08,dest:musBus});
    pumpBus.gain.cancelScheduledValues(t);pumpBus.gain.setValueAtTime(0.3,t);pumpBus.gain.linearRampToValueAtTime(1,t+STEP*3.2);
  }
  function hat(t,vol){noise({at:t,ft:'highpass',f:7500*R(0.1),dur:0.045,vol:vol*R(0.3),dest:musBus});}
  function clap(t){
    for(let i=0;i<3;i++)noise({at:t+i*0.011,f:1500,q:0.7,dur:0.03,vol:0.16,dest:musBus});
    noise({at:t+0.033,f:1400,q:0.6,dur:0.16,vol:0.18,dest:musBus,wet:0.4});
  }
  function bass(t,n,len){
    const f=mtof(n);
    tone({at:t,type:'sawtooth',lp:420,q:3,f,dur:STEP*len*0.9,attack:0.01,vol:0.3,dest:pumpBus});
    tone({at:t,f:f/2,dur:STEP*len*0.9,attack:0.01,vol:0.25,dest:pumpBus});
  }
  function pad(t,notes,bars){
    const dur=STEP*16*bars;
    notes.forEach(n=>[-9,9].forEach(det=>{
      const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=mtof(n);o.detune.value=det;
      const f=ac.createBiquadFilter();f.type='lowpass';f.Q.value=1;
      f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(1500,t+dur*0.5);f.frequency.linearRampToValueAtTime(600,t+dur);
      const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.022,t+0.5);
      g.gain.setValueAtTime(0.022,t+dur-0.3);g.gain.linearRampToValueAtTime(0.0001,t+dur+0.4);
      o.connect(f);f.connect(g);g.connect(pumpBus);
      const w=ac.createGain();w.gain.value=0.7;g.connect(w);w.connect(verb);
      o.start(t);o.stop(t+dur+0.5);
    }));
  }
  function lead(t,n,len){
    const f=mtof(n),dur=STEP*len+0.15;
    const o=ac.createOscillator();o.type='triangle';o.frequency.value=f;
    const o2=ac.createOscillator();o2.type='sine';o2.frequency.value=f*2;
    const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.value=9;lfo.connect(lg);lg.connect(o.detune);lg.connect(o2.detune);
    const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.11,t+0.02);
    g.gain.exponentialRampToValueAtTime(0.06,t+0.12);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    const g2=ac.createGain();g2.gain.value=0.25;
    o.connect(g);o2.connect(g2);g2.connect(g);g.connect(leadIn);
    const w=ac.createGain();w.gain.value=0.5;g.connect(w);w.connect(verb);
    [o,o2,lfo].forEach(x=>{x.start(t);x.stop(t+dur+0.05);});
  }
  function playStep(s,t){
    const bar=Math.floor(s/16)%32,st=s%16,chord=CHORDS[Math.floor(s/16)%4];
    const breakdown=bar>=24&&bar<28,build=bar>=28;
    if(st===0&&bar%16===0)phrases=[newPhrase(),newPhrase()];
    if(st===0)pad(t,chord.pad,1);
    if(!breakdown&&st%4===0)kick(t);
    if(bar>=4&&!breakdown){
      if(st%4===2)hat(t,0.11);
      else if(bar>=8&&st%2===1)hat(t,0.035);
    }
    if(bar>=8&&!breakdown&&(st===4||st===12))clap(t);
    if(build&&st%2===0&&bar===31)noise({at:t,f:1500,q:0.7,dur:0.05,vol:0.06+st*0.006,dest:musBus});
    if(build&&st===0&&bar===28)noise({at:t,ft:'highpass',f:400,f2:9000,dur:STEP*64,attack:STEP*60,vol:0.07,dest:musBus});
    if(bar>=4&&!breakdown){
      if(st===2||st===6||st===10)bass(t,chord.root,1.5);
      if(st===14)bass(t,chord.root+(Math.random()<0.4?12:7),1.5);
    }
    if((bar>=8&&bar<24)||breakdown){
      const blk=Math.floor((bar%16)/2),ph=phrases[[0,0,1,0][blk%4]],rel=(bar%2)*16+st;
      for(const nt of ph)if(nt.at===rel)lead(t,nt.n,nt.len);
    }
  }
  function sched(){
    if(!ac||ac.state!=='running')return;
    if(nextT<ac.currentTime)nextT=ac.currentTime+0.05;
    while(nextT<ac.currentTime+0.15){
      if(sleeping)nextT+=Lullaby.play(nextT);
      else if(S&&S.boss)nextT+=BossTheme.play(nextT); // the boss arena has its own theme
      else if((M.track||'lanterns')==='lanterns')nextT+=Lanterns.play(nextT);
      else{playStep(step,nextT);nextT+=STEP;step++;}
    }
  }
  function startMusic(){
    if(started||!ac)return;
    started=true;step=0;nextT=ac.currentTime+0.1;phrases=null;
    if(!Lanterns.ready)Lanterns.setup(ac,musBus,verb);
    Lanterns.reset();
    if(!Lullaby.ready)Lullaby.setup(ac,musBus,verb);
    Lullaby.reset();
    if(!BossTheme.ready)BossTheme.setup(ac,musBus,verb);
    BossTheme.reset();
    musBus.gain.cancelScheduledValues(ac.currentTime);
    if(sleeping){musBus.gain.setValueAtTime(0.0001,ac.currentTime);musBus.gain.setTargetAtTime(0.3,ac.currentTime,0.8);} // the lullaby drifts in
    else musBus.gain.setValueAtTime(0.3,ac.currentTime);
    timer=setInterval(sched,25);
  }
  function stopMusic(){
    if(!started)return;started=false;clearInterval(timer);
    musBus.gain.setTargetAtTime(0,ac.currentTime,0.05);
  }
  function setMusic(on){M.music=on;saveMeta();if(!ac)return;on?startMusic():stopMusic();}
  // the pause menu's Music button steps through: Hollow Lanterns, the house track, off
  const TRACKS={lanterns:'Hollow Lanterns',house:'Night House'};
  function trackName(){return M.music===false?'off':TRACKS[M.track||'lanterns'];}
  function cycleMusic(){
    const cur=M.music===false?'off':(M.track||'lanterns');
    const next={lanterns:'house',house:'off',off:'lanterns'}[cur];
    if(ac&&started)stopMusic();
    if(next==='off'){M.music=false;saveMeta();return;}
    M.music=true;M.track=next;saveMeta();
    if(ac)setTimeout(startMusic,120);
  }
  // nap time: fade the current track out and the lullaby in (and back when the nap ends); music off stays off
  let sleepT=null;
  function sleep(on){
    on=!!on;if(on===sleeping)return;sleeping=on;
    if(!ac||M.music===false)return;
    clearTimeout(sleepT);
    if(started){musBus.gain.cancelScheduledValues(ac.currentTime);musBus.gain.setTargetAtTime(0.0001,ac.currentTime,0.25);}
    sleepT=setTimeout(()=>{if(started){started=false;clearInterval(timer);}startMusic();},started?900:0);
  }
  function setSfx(on){M.sfx=on;saveMeta();if(sfxBus)sfxBus.gain.value=on?0.6:0;}
  function hidden(h){
    if(!ac)return;
    if(h){ac.suspend();if(silentEl)silentEl.pause();}
    else ac.resume();
  }
  ['pointerdown','pointerup','touchend','click','keydown'].forEach(ev=>addEventListener(ev,unlock,{capture:true,passive:true}));
  function duck(sec){
    if(!ac||!started)return;const t=ac.currentTime;
    musBus.gain.cancelScheduledValues(t);musBus.gain.setTargetAtTime(0.07,t,0.05);musBus.gain.setTargetAtTime(0.3,t+sec,0.4);
  }
  return {play,setMusic,setSfx,hidden,duck,cycleMusic,trackName,sleep};
})();

