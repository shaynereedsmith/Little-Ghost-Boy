/* ---------- music track: "Moth Lullaby" (nap time) ----------
   A slow lo-fi waltz in F for while Little Ghost Boy sleeps: a slightly wobbly music box, a soft pad,
   a round sine bass, hushed brushes and tape crackle. 16 bars of 3/4 at 66 bpm (about 44 s), then it loops.
   Same shape as Lanterns: setup(ac, out, verb) once, reset(), then play(t) schedules one sixteenth and
   returns its length. Snd switches to it while the nap is showing (Snd.sleep). */
const Lullaby=(()=>{
const BPM=66,S16=60/BPM/4,METER=12; // 3/4: three beats of four sixteenths
const C={
  F:  {bass:41,pad:[57,60,64,67]},   // Fmaj7(9): A C E G
  Dm: {bass:38,pad:[53,57,60,64]},   // Dm9: F A C E
  Bb: {bass:34,pad:[57,62,65,69]},   // Bbmaj7: A D F A
  Csus:{bass:36,pad:[53,58,62,67]},  // C9sus4: F Bb D G
  Am: {bass:33,pad:[55,60,64,67]},   // Am7: G C E G
  Bbm:{bass:34,pad:[56,61,65,67]}    // Bbm6: Ab Db F G (the borrowed minor chord: the sleepy sigh)
};
const CHORDS=['F','Dm','Bb','Csus','F','Am','Bb','Csus', 'F','Dm','Bb','Csus','F','Am','Bbm','F'];
const N=(bar,step,note,len)=>({bar,step,note,len});
// the tune, written out (steps are sixteenths, a bar is 12)
const TUNE=[
  N(0,0,69,8),N(0,8,72,4),
  N(1,0,76,6),N(1,6,74,2),N(1,8,72,4),
  N(2,0,74,8),N(2,8,69,4),
  N(3,0,67,8),N(3,8,70,4),
  N(4,0,69,4),N(4,4,72,4),N(4,8,77,4),
  N(5,0,76,8),N(5,8,74,4),
  N(6,0,72,6),N(6,6,74,2),N(6,8,72,4),
  N(7,0,67,12),
  N(8,0,69,8),N(8,8,72,4),
  N(9,0,76,6),N(9,6,74,2),N(9,8,72,4),
  N(10,0,74,8),N(10,8,69,4),
  N(11,0,67,4),N(11,4,69,4),N(11,8,70,4),
  N(12,0,72,4),N(12,4,77,4),N(12,8,81,4),
  N(13,0,79,8),N(13,8,76,4),
  N(14,0,73,6),N(14,6,72,2),N(14,8,70,4),
  N(15,0,69,12)
];
// a few high twinkles answering the tune the second time round
const TWINKLE=[N(9,10,84,2),N(10,10,81,2),N(13,10,84,2),N(15,6,77,2),N(15,9,81,3)];

let ac,master,lp,verb,echo,noise,wobble,bar=0,step=0,crackleOn=false;
const mtof=n=>440*Math.pow(2,(n-69)/12);
function setup(a,out,v){
  ac=a;verb=v;
  master=a.createGain();master.gain.value=2.4;
  lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;lp.Q.value=0.4; // warm, a little dusty
  master.connect(lp);lp.connect(out);
  // a slow echo, a dotted quarter
  const d=a.createDelay(2),f=a.createGain(),el=a.createBiquadFilter();
  d.delayTime.value=S16*6;f.gain.value=0.35;el.type='lowpass';el.frequency.value=1800;
  d.connect(el);el.connect(f);f.connect(d);el.connect(master);el.connect(verb);echo=d;
  noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  // tape wobble: one slow wavering shared by every tuned voice
  wobble=a.createGain();wobble.gain.value=9;
  const w1=a.createOscillator(),w2=a.createOscillator(),w2g=a.createGain();
  w1.frequency.value=0.45;w2.frequency.value=3.1;w2g.gain.value=0.25;
  w1.connect(wobble);w2.connect(w2g);w2g.connect(wobble);w1.start();w2.start();
  crackleOn=false;
}
function send(node,dry,wet,ech){
  const g=ac.createGain();g.gain.value=dry;node.connect(g);g.connect(master);
  if(wet){const w=ac.createGain();w.gain.value=wet;node.connect(w);w.connect(verb);}
  if(ech){const e=ac.createGain();e.gain.value=ech;node.connect(e);e.connect(echo);}
}
function tine(t,n,vol){
  // a music-box tine: a sine with a bright, quickly fading overtone, never quite in tune
  const f=mtof(n)*(1+(Math.random()-.5)*0.006);
  const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain();
  o.type='sine';o.frequency.value=f;o2.type='sine';o2.frequency.value=f*4.02;
  wobble.connect(o.detune);wobble.connect(o2.detune);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t+2.6);
  g2.gain.setValueAtTime(0.0001,t);g2.gain.linearRampToValueAtTime(vol*0.35,t+0.002);g2.gain.exponentialRampToValueAtTime(0.0001,t+0.25);
  o.connect(g);o2.connect(g2);g2.connect(g);send(g,0.75,0.55,0.32);
  [o,o2].forEach(x=>{x.start(t);x.stop(t+2.7);});
}
function pad(t,notes,dur){
  notes.forEach((n,i)=>{
    const o=ac.createOscillator();o.type=i%2?'sine':'triangle';o.frequency.value=mtof(n);o.detune.value=(i-1.5)*4;
    wobble.connect(o.detune);
    const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=900;
    const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.018,t+dur*0.45);
    g.gain.setValueAtTime(0.018,t+dur*0.8);g.gain.linearRampToValueAtTime(0.0001,t+dur+0.9);
    o.connect(f);f.connect(g);send(g,0.6,0.7,0);o.start(t);o.stop(t+dur+1);
  });
}
function bass(t,n,len,vol){
  const o=ac.createOscillator();o.type='sine';o.frequency.value=mtof(n);
  const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.03);g.gain.exponentialRampToValueAtTime(0.0001,t+len);
  o.connect(g);send(g,0.9,0.05,0);o.start(t);o.stop(t+len+0.05);
}
function brush(t,vol){
  const s=ac.createBufferSource();s.buffer=noise;
  const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=2400;f.Q.value=0.5;
  const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.05);g.gain.exponentialRampToValueAtTime(0.0001,t+0.32);
  s.connect(f);f.connect(g);send(g,0.8,0.2,0);s.start(t,Math.random()*1.5);s.stop(t+0.35);
}
function thump(t){
  // a soft, felt-covered heartbeat
  const o=ac.createOscillator();o.frequency.setValueAtTime(70,t);o.frequency.exponentialRampToValueAtTime(42,t+0.15);
  const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.16,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+0.35);
  o.connect(g);send(g,0.9,0,0);o.start(t);o.stop(t+0.4);
}
function crackleBed(t){
  // a quiet hiss under everything, started once and kept looping
  crackleOn=true;
  const s=ac.createBufferSource();s.buffer=noise;s.loop=true;
  const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=5200;f.Q.value=0.3;
  const g=ac.createGain();g.gain.value=0.006;s.connect(f);f.connect(g);g.connect(master);s.start(t);
}
function pop(t){
  const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=1500;
  const g=ac.createGain();g.gain.setValueAtTime(0.03+Math.random()*0.05,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.012);
  s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*1.5);s.stop(t+0.015);
}
function playStep(b,s,t){
  const ch=C[CHORDS[b]],second=b>=8;
  if(b===0&&s===0&&!crackleOn)crackleBed(t);
  if(Math.random()<0.07)pop(t+Math.random()*S16);
  if(s===0){pad(t,ch.pad,METER*S16);bass(t,ch.bass,METER*S16*0.9,0.2);}
  if(s===8&&b%2===1)bass(t,ch.bass+7,S16*4,0.1);
  // a lazy waltz pulse: heartbeat on one (after the intro bars), brushes on two and three
  if(s===0&&b>=2)thump(t);
  if((s===4||s===8)&&b>=2)brush(t,s===4?0.035:0.025);
  for(const n of TUNE)if(n.bar===b&&n.step===s)tine(t,n.note,second?0.11:0.1);
  if(second)for(const n of TWINKLE)if(n.bar===b&&n.step===s)tine(t,n.note,0.045);
  // the end of the loop: a low tine on the last chord to tuck it in
  if(b===15&&s===0)tine(t+S16*2,57,0.05);
}
function reset(){bar=0;step=0;}
function play(t){
  playStep(bar,step,t);
  step++;if(step>=METER){step=0;bar=(bar+1)%CHORDS.length;}
  return S16;
}
return {setup,reset,play,get ready(){return !!ac;},LOOP_SEC:CHORDS.length*METER*S16};
})();
