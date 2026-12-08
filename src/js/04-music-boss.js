/* ---------- music track: "Crooked Hour" (boss battles) ----------
   An original boss theme in E minor at 152 bpm that keeps changing time signature. The idea: frantic, glitchy
   chip passages played against a deep, slow melody in the middle.
     Intro   2 bars of 7/4: a heartbeat kick, the bass drone and a rising hiss, with blips that sound broken
     Rush    8 bars, 11/8 and 7/8 in turn (3+3+3+2 / 2+2+3): the hook over a running arpeggio, played twice
             (the second time an octave up, with a harmony line)
     Glitch  4 bars of 5/4 (3+3+4): stuttering 32nd notes, notes that fall an octave like an error, fast runs
     Depths  8 bars of 6/4 in half time: a sub bass, a soft pad and a low, slow singing line; glassy bells later
     Climb   3/4, 3/4, 5/8, 5/8, then two bars of 4/4 with a snare roll and a riser, and a 7/8 fill back to Rush
   About 80 s, then it loops from Rush (the intro plays once). Same shape as Lanterns: setup(ac, out, verb) once,
   reset(), then play(t) schedules one sixteenth and returns its length. Snd plays it while S.boss is set. */
const BossTheme=(()=>{
const BPM=152,S16=60/BPM/4;
const C={
  Em:  {bass:40,arp:[64,67,71,74,78],pad:[52,55,59,62]},  // Em9: E G B D F#
  C:   {bass:36,arp:[60,64,67,71,78],pad:[52,55,59,66]},  // Cmaj7#11: C E G B F#
  Am:  {bass:33,arp:[57,60,64,67,71],pad:[48,52,55,59]},  // Am9
  F:   {bass:41,arp:[65,69,72,76,79],pad:[53,57,60,64]},  // Fmaj7, the borrowed flat-two: the menace chord
  B7:  {bass:35,arp:[63,66,69,71,72],pad:[51,54,57,60]},  // B7b9: D# F# A C
  G:   {bass:43,arp:[62,67,71,74,78],pad:[55,59,62,66]},  // Gmaj7
  Fs7: {bass:42,arp:[61,64,66,70,73],pad:[54,58,61,64]},  // F#7
  GB:  {bass:35,arp:[62,67,71,74],pad:[50,55,59,62]},     // G over B
  EmB: {bass:35,arp:[59,64,67,71],pad:[52,55,59,62]},     // Em over B
  D6:  {bass:38,arp:[62,66,69,71,73],pad:[50,54,57,59]},  // D6 with the C# (the bright surprise)
  Bsus:{bass:35,arp:[59,64,66,69],pad:[47,52,54,57]}      // Bsus4
};
// bar = [section, sixteenths, chord, group starts]
const G11=[0,6,12,18],G7=[0,4,8],G5=[0,6,12],G6=[0,12],G3=[0,4,8],G58=[0,6],G4=[0,4,8,12],G74=[0,8,16,22];
const RUSH=[['rush',22,'Em',G11],['rush',14,'Em',G7],['rush',22,'C',G11],['rush',14,'C',G7],
            ['rush',22,'Am',G11],['rush',14,'F',G7],['rush',22,'B7',G11],['rush',14,'B7',G7]];
const FORM=[
  ['intro',28,'Em',G74],['intro',28,'Em',G74],
  ...RUSH,...RUSH.map(b=>['rush2',...b.slice(1)]),
  ['glitch',20,'G',G5],['glitch',20,'Fs7',G5],['glitch',20,'Em',G5],['glitch',20,'Fs7',G5],
  ['deep',24,'C',G6],['deep',24,'GB',G6],['deep',24,'Am',G6],['deep',24,'EmB',G6],
  ['deep2',24,'C',G6],['deep2',24,'D6',G6],['deep2',24,'Bsus',G6],['deep2',24,'B7',G6],
  ['climb',12,'Em',G3],['climb',12,'C',G3],['climb',10,'Am',G58],['climb',10,'B7',G58],
  ['roll',16,'B7',G4],['roll',16,'B7',G4],['fill',14,'B7',G7]
];
const LOOP_FROM=2;
// the Rush hook: [step, note, length] per Rush bar ('d' = the note falls away at the end)
const HOOK=[
  [[0,64,3],[3,67,3],[6,71,4],[10,69,2],[12,67,3],[15,66,3],[18,64,4]],
  [[0,62,2],[2,64,2],[4,67,4],[8,66,6]],
  [[0,64,3],[3,67,3],[6,72,4],[10,71,2],[12,67,3],[15,71,3],[18,74,4]],
  [[0,72,2],[2,71,2],[4,66,4],[8,67,6]],
  [[0,69,3],[3,72,3],[6,76,6],[12,74,3],[15,72,3],[18,71,4]],
  [[0,69,2],[2,72,2],[4,77,4],[8,76,6]],
  [[0,75,3],[3,71,3],[6,69,3],[9,66,3],[12,63,6],[18,66,4]],
  [[0,71,10,'d'],[10,75,2],[12,78,2]]
];
// a harmony line under the hook the second time (a third or sixth below, roughly)
const HARM=[
  [[0,59,6],[6,67,6],[12,64,6],[18,59,4]],[[0,59,4],[4,64,4],[8,62,6]],
  [[0,60,6],[6,67,6],[12,64,6],[18,71,4]],[[0,67,4],[4,62,4],[8,64,6]],
  [[0,64,6],[6,72,6],[12,69,6],[18,67,4]],[[0,65,4],[4,72,4],[8,69,6]],
  [[0,71,6],[6,66,6],[12,59,6],[18,63,4]],[[0,66,10],[10,71,4]]
];
// the deep, slow line in Depths (played an octave down, then shadowed by bells in the second half)
const DEEP=[
  [[0,64,12],[12,66,6],[18,67,6]],[[0,71,18],[18,69,6]],[[0,67,8],[8,64,4],[12,60,12]],[[0,59,24]],
  [[0,64,12],[12,66,6],[18,71,6]],[[0,74,12],[12,73,6],[18,69,6]],[[0,71,16],[16,69,4],[20,66,4]],[[0,63,12],[12,66,12]]
];

let ac,master,verb,echoL,echoR,noise,pulse,bar=0,step=0;
const mtof=n=>440*Math.pow(2,(n-69)/12);
function setup(a,out,v){
  ac=a;verb=v;master=a.createGain();master.gain.value=0.62;master.connect(out); // a little louder than Lanterns
  const mk=pan=>{const d=ac.createDelay(2),f=ac.createGain(),lp=ac.createBiquadFilter(),p=ac.createStereoPanner();
    d.delayTime.value=S16*3;f.gain.value=0.3;lp.type='lowpass';lp.frequency.value=2600;p.pan.value=pan;
    d.connect(lp);lp.connect(f);lp.connect(p);p.connect(master);p.connect(verb);return {d,f};};
  echoL=mk(-0.6);echoR=mk(0.6);echoL.f.connect(echoR.d);echoR.f.connect(echoL.d);
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const NH=32,re=new Float32Array(NH),im=new Float32Array(NH);
  for(let k=1;k<NH;k++)re[k]=(2/(k*Math.PI))*Math.sin(k*Math.PI*0.25); // a 25% pulse, the chip sound
  pulse=ac.createPeriodicWave(re,im);
}
function out(node,dry,wet,ech,pan){
  let n=node;
  if(pan){const p=ac.createStereoPanner();p.pan.value=pan;node.connect(p);n=p;}
  const g=ac.createGain();g.gain.value=dry;n.connect(g);g.connect(master);
  if(wet){const w=ac.createGain();w.gain.value=wet;n.connect(w);w.connect(verb);}
  if(ech){const e=ac.createGain();e.gain.value=ech;n.connect(e);e.connect(echoL.d);}
}
function osc(type,f){const o=ac.createOscillator();if(type==='pulse')o.setPeriodicWave(pulse);else o.type=type;o.frequency.value=f;return o;}
function adsr(g,t,a,peak,len,rel){
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);
  g.gain.setValueAtTime(peak,t+Math.max(a,len-0.02));g.gain.exponentialRampToValueAtTime(0.0001,t+len+rel);
}
// the lead: a pulse with a slightly detuned twin, vibrato on long notes, and the "error" fall
function lead(t,n,len,vol,fall){
  const f=mtof(n),o=osc('pulse',f),o2=osc('square',f*2.003),g=ac.createGain(),g2=ac.createGain();
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(5200,t);lp.frequency.exponentialRampToValueAtTime(2200,t+len);
  if(len>0.3){const v=ac.createOscillator(),vg=ac.createGain();v.frequency.value=5.5;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(18,t+len);v.connect(vg);vg.connect(o.detune);vg.connect(o2.detune);v.start(t);v.stop(t+len+0.2);}
  if(fall){[o,o2].forEach(x=>{x.frequency.setValueAtTime(x.frequency.value,t+len*0.55);x.frequency.exponentialRampToValueAtTime(x.frequency.value/4,t+len+0.12);});}
  adsr(g,t,0.006,vol,len,0.07);g2.gain.value=0.18;
  o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);out(g,0.8,0.25,0.3);
  [o,o2].forEach(x=>{x.start(t);x.stop(t+len+0.2);});
}
function blip(t,n,vol,pan){ // the arpeggio pluck
  const o=osc('pulse',mtof(n)),g=ac.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+S16*1.4);
  o.connect(g);out(g,0.7,0.12,0.22,pan);o.start(t);o.stop(t+S16*1.5);
}
function stutter(t,n,vol){ // four 32nd-note retriggers, fading, the last one falling
  for(let i=0;i<4;i++){
    const tt=t+i*S16/2,o=osc('square',mtof(n)),g=ac.createGain();
    if(i===3)o.frequency.exponentialRampToValueAtTime(mtof(n-12),tt+S16);
    g.gain.setValueAtTime(vol*(1-i*0.2),tt);g.gain.exponentialRampToValueAtTime(0.0001,tt+S16*0.45+(i===3?S16:0));
    o.connect(g);out(g,0.6,0.1,0.25,i%2?0.5:-0.5);o.start(tt);o.stop(tt+S16*1.6);
  }
}
function bass(t,n,len,vol,kind){
  const f=mtof(n),g=ac.createGain();
  if(kind==='sub'){ // the deep sine, a little glide up into the note
    const o=osc('sine',f*0.97);o.frequency.exponentialRampToValueAtTime(f,t+0.08);
    const o2=osc('triangle',f*2);const g2=ac.createGain();g2.gain.value=0.15;
    adsr(g,t,0.06,vol,len,0.25);o.connect(g);o2.connect(g2);g2.connect(g);out(g,1,0.04,0);
    [o,o2].forEach(x=>{x.start(t);x.stop(t+len+0.3);});return;
  }
  const o=osc('square',f),s=osc('sine',f),lp=ac.createBiquadFilter(),gs=ac.createGain();
  lp.type='lowpass';lp.Q.value=6;lp.frequency.setValueAtTime(1400,t);lp.frequency.exponentialRampToValueAtTime(220,t+Math.min(len,0.18));
  adsr(g,t,0.004,vol,len,0.04);gs.gain.value=1.4;
  o.connect(lp);lp.connect(g);s.connect(gs);gs.connect(g);out(g,1,0,0);
  [o,s].forEach(x=>{x.start(t);x.stop(t+len+0.06);});
}
function deep(t,n,len,vol){ // the low singing voice in Depths: soft and round, swelling in
  const f=mtof(n),o=osc('triangle',f),o2=osc('pulse',f*1.002),lp=ac.createBiquadFilter(),g=ac.createGain(),g2=ac.createGain();
  lp.type='lowpass';lp.frequency.value=700;g2.gain.value=0.35;
  const v=ac.createOscillator(),vg=ac.createGain();v.frequency.value=4.6;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(14,t+0.6);v.connect(vg);vg.connect(o.detune);vg.connect(o2.detune);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.18);g.gain.setValueAtTime(vol,t+len*0.85);g.gain.exponentialRampToValueAtTime(0.0001,t+len+0.5);
  o.connect(g);o2.connect(lp);lp.connect(g2);g2.connect(g);out(g,0.9,0.5,0.15);
  [o,o2,v].forEach(x=>{x.start(t);x.stop(t+len+0.6);});
}
function bell(t,n,vol){
  const f=mtof(n),o=osc('sine',f),o2=osc('sine',f*3.5),g=ac.createGain(),g2=ac.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+2.2);
  g2.gain.setValueAtTime(vol*0.4,t);g2.gain.exponentialRampToValueAtTime(0.0001,t+0.4);
  o.connect(g);o2.connect(g2);g2.connect(g);out(g,0.5,0.8,0.4,0.3);[o,o2].forEach(x=>{x.start(t);x.stop(t+2.3);});
}
function pad(t,notes,dur,vol){
  notes.forEach((n,i)=>{
    const o=osc('sawtooth',mtof(n));o.detune.value=(i-1.5)*7;
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=650;
    const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*0.35);
    g.gain.setValueAtTime(vol,t+dur*0.8);g.gain.linearRampToValueAtTime(0.0001,t+dur+0.6);
    o.connect(lp);lp.connect(g);out(g,0.6,0.6,0,(i%2?0.4:-0.4));o.start(t);o.stop(t+dur+0.7);
  });
}
function kick(t,vol){
  const o=osc('sine',150),g=ac.createGain();o.frequency.exponentialRampToValueAtTime(42,t+0.12);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);o.connect(g);out(g,1,0,0);o.start(t);o.stop(t+0.32);
}
function hiss(t,len,vol,type,freq,q,pan){
  const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q||0.7;
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+len);
  s.connect(f);f.connect(g);out(g,0.8,0.15,0,pan);s.start(t,Math.random()*0.8);s.stop(t+len+0.02);
}
function snare(t,vol){
  hiss(t,0.16,vol,'bandpass',1900,0.8);
  const o=osc('triangle',220),g=ac.createGain();o.frequency.exponentialRampToValueAtTime(140,t+0.06);
  g.gain.setValueAtTime(vol*0.8,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.08);o.connect(g);out(g,0.8,0.1,0);o.start(t);o.stop(t+0.1);
}
const hat=(t,vol,open)=>hiss(t,open?0.12:0.03,vol,'highpass',8000,0.5,(Math.random()-.5)*0.6);
const rim=(t,vol)=>hiss(t,0.04,vol,'bandpass',3400,4);
function riser(t,len){ // a filtered noise sweep up into the loop point
  const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=3;
  f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(7000,t+len);
  const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.09,t+len);g.gain.linearRampToValueAtTime(0.0001,t+len+0.05);
  s.connect(f);f.connect(g);out(g,0.8,0.3,0);s.start(t);s.stop(t+len+0.1);
}

function playStep(bi,s,t){
  const [sec,len,ck,groups]=FORM[bi],ch=C[ck],gi=groups.indexOf(s),onGroup=gi>=0,lastG=groups[groups.length-1];
  const rel=bi-FORM.findIndex(b=>b[0]===sec); // bar number inside its section
  if(sec==='intro'){
    if(s===0)bass(t,ch.bass-12,len*S16,0.32,'sub');
    if(s===0||s===3||s===16||s===19)kick(t,s%16?0.35:0.55); // a heartbeat
    if(rel===1&&s===0)riser(t,len*S16);
    if(Math.random()<0.12)blip(t,ch.arp[Math.floor(Math.random()*ch.arp.length)]+12,0.05,(Math.random()-.5)*1.4);
    if(rel===1&&s===22)stutter(t,76,0.08);
    return;
  }
  if(sec==='rush'||sec==='rush2'){
    const up=sec==='rush2'?12:0,r=rel%8;
    // running arpeggio: up and down the chord, a new direction at each group
    const ar=ch.arp,i=s%(ar.length*2-2),k=i<ar.length?i:ar.length*2-2-i;
    blip(t,ar[k]+(sec==='rush2'?0:-12)+12,onGroup?0.06:0.04,s%2?0.5:-0.5);
    // bass: driving eighths, the octave on each group
    if(s%2===0)bass(t,ch.bass+(onGroup?0:12),S16*1.6,onGroup?0.3:0.2);
    // drums: kick on the first group and the one before last, snare on the others; hats in between
    if(onGroup){if(gi===0||gi===groups.length-2&&groups.length>3)kick(t,0.6);else snare(t,0.32);}
    if(gi===1&&groups.length===3)kick(t,0.5);
    if(!onGroup)hat(t,s%2?0.05:0.08);
    if(s===len-1&&r%2===1)snare(t,0.18); // a ghost note into the next bar
    for(const [st,n,l,fx] of HOOK[r])if(st===s)lead(t,n+up,l*S16,up?0.085:0.1,fx==='d');
    if(up)for(const [st,n,l] of HARM[r])if(st===s)lead(t,n,l*S16,0.05,false);
    if(s===0&&r===0)pad(t,ch.pad,(22+14)*S16,0.012);
    return;
  }
  if(sec==='glitch'){
    const ar=ch.arp;
    // fast runs, two octaves up and back down, broken by stutters at the group starts
    if(onGroup&&gi>0)stutter(t,ar[ar.length-1]+(rel%2?12:0),0.07);
    else{const i=s%8,k=i<4?i:8-i;blip(t,ar[k%ar.length]+12+(s>=12?12:0),0.055,s%2?0.6:-0.6);}
    if(s===16&&rel%2===1)lead(t,ar[2]+12,S16*4,0.08,true); // the error: a note that falls away
    if([0,3,6,10,12,15,18].includes(s))bass(t,ch.bass+(s%3===0?0:12),S16*1.2,0.28);
    if(s===0||s===12)kick(t,0.62);
    if(s===6||s===16)snare(t,0.34);
    if(s>=18&&rel===3)snare(t,0.15+0.08*(s-18)); // a ruff into Depths
    hat(t,s%2?0.04:0.07,s===10);
    if(s===0)pad(t,ch.pad,len*S16,0.011);
    return;
  }
  if(sec==='deep'||sec==='deep2'){
    // half time: a sub bass and a pad per bar, kick on one, a rimshot on the middle, a quiet shaker
    if(s===0){bass(t,ch.bass,len*S16*0.95,0.34,'sub');pad(t,ch.pad,len*S16,0.016);kick(t,0.5);}
    if(s===12)rim(t,0.14);
    if(s%4===2)hiss(t,0.05,0.025,'highpass',6000,0.5);
    if(sec==='deep2'&&s===18)kick(t,0.3);
    const line=DEEP[(sec==='deep'?0:4)+rel];
    for(const [st,n,l] of line)if(st===s){deep(t,n-12,l*S16,0.2);if(sec==='deep2')bell(t+S16*2,n+12,0.045);}
    // soft echoes of the chord in the second half
    if(sec==='deep2'&&(s===6||s===18))blip(t,ch.arp[(s/6)%ch.arp.length]+12,0.03,s===6?-0.7:0.7);
    return;
  }
  if(sec==='climb'){
    if(onGroup){bass(t,ch.bass,S16*3,0.32);kick(t,0.55);lead(t,ch.arp[gi+1]+12,S16*3,0.08,false);}
    else{hat(t,0.07);if(s%2===0)blip(t,ch.arp[s%ch.arp.length]+12,0.05,s%4?0.5:-0.5);}
    if(s===len-2)snare(t,0.3);
    return;
  }
  if(sec==='roll'){ // two bars of 4/4: a snare roll that gets denser and louder, the bass climbing
    const n=rel*16+s;
    if(n%(n<16?4:n<24?2:1)===0)snare(t,0.1+n*0.008);
    if(s%4===0){kick(t,0.5);bass(t,ch.bass+[0,3,7,10][s/4]+rel*12,S16*3,0.28);}
    blip(t,ch.arp[n%ch.arp.length]+12+(n>=16?12:0),0.03+n*0.001,n%2?0.6:-0.6);
    if(n===0)riser(t,32*S16);
    return;
  }
  if(sec==='fill'){ // 7/8: a tom-like fill falling down the chord, then straight back into Rush
    if(s%2===0){const o=osc('sine',mtof(ch.bass+24-s)),g=ac.createGain();o.frequency.exponentialRampToValueAtTime(mtof(ch.bass+12-s),t+0.12);
      g.gain.setValueAtTime(0.3,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.18);o.connect(g);out(g,1,0.1,0);o.start(t);o.stop(t+0.2);}
    snare(t,s%2?0.12:0.26);
    if(s===0)stutter(t,78,0.08);
    if(s===len-2)hat(t,0.12,true);
  }
}
function reset(){bar=0;step=0;}
function play(t){
  playStep(bar,step,t);
  step++;if(step>=FORM[bar][1]){step=0;bar++;if(bar>=FORM.length)bar=LOOP_FROM;}
  return S16;
}
return {setup,reset,play,get ready(){return !!ac;},LOOP_SEC:FORM.slice(LOOP_FROM).reduce((a,b)=>a+b[1],0)*S16};
})();
