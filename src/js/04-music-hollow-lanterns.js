/* ---------- music track: "Hollow Lanterns" (the default) ----------
   modal jazz chords in D Dorian, a chip arpeggio in 7/8, and a spooky drone underneath */
const Lanterns=(()=>{
/* ---------- the song ---------- */
const BPM=96, S16=60/BPM/4;
const C={
  Dm9:{bass:38,pad:[53,57,60,64],arp:[62,65,69,72,76]},
  Bb7s11:{bass:34,pad:[50,53,57,64],arp:[58,62,65,69,76]},
  Gm9:{bass:43,pad:[58,62,65,69],arp:[55,58,62,65,69]},
  A7sb9:{bass:33,pad:[50,55,58,64],arp:[57,62,64,67,70]},
  Eb7s11:{bass:39,pad:[55,58,62,69],arp:[63,67,70,74,81]},
  Dm11:{bass:38,pad:[60,65,67,69],arp:[62,67,69,72,77]},
  C9E:{bass:40,pad:[55,59,62,64],arp:[60,64,67,71,74]},
  Fsh:{bass:42,pad:[57,60,64,69],arp:[66,69,72,76,79]}
};
const SECTIONS=[
  {name:'Intro',label:'Intro',meter:14,chords:['Dm9','Dm9','Bb7s11','Bb7s11'],parts:{pad:2,bell:1,drone:2}},
  {name:'Theme in 7/8',label:'Theme',meter:14,chords:['Dm9','Dm9','Bb7s11','Bb7s11','Gm9','Gm9','A7sb9','A7sb9'],parts:{pad:1,arp:1,bass:1,hats:1,drone:1}},
  {name:'Theme with bells',label:'Bells',meter:14,chords:['Dm9','Dm9','Bb7s11','Bb7s11','Gm9','Gm9','A7sb9','A7sb9'],parts:{pad:1,arp:1,bass:1,hats:1,rim:1,bell:2,drone:1}},
  {name:'Melody in 4/4',label:'Melody',meter:16,chords:['Bb7s11','Eb7s11','Dm11','Dm11','C9E','C9E','Gm9','A7sb9'],parts:{pad:1,arp:2,bass:2,hats:2,rim:1,lead:1,drone:1}},
  {name:'The hollow',label:'Hollow',meter:16,chords:['Eb7s11','Dm9','Eb7s11','A7sb9'],parts:{pad:2,drone:2,ghost:1,box:1}}
];
// a fixed seed, so the melodies come out the same every loop
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const DORIAN=[62,64,65,67,69,71,72,74,76,77,79,81];
function makeMelody(bars,meter,density){
  const out=[];let idx=4;
  for(let b=0;b<bars;b++){
    const slots=meter===14?[0,4,8,10]:[0,3,6,8,11,14];
    for(const s of slots){
      if(rnd()>density)continue;
      idx=Math.max(0,Math.min(DORIAN.length-1,idx+[-2,-1,1,2,3,-3][Math.floor(rnd()*6)]));
      out.push({bar:b,step:s,note:DORIAN[idx],len:[2,3,4,6][Math.floor(rnd()*4)]});
    }
  }
  return out;
}
const BELL=makeMelody(8,14,0.45), BELL_INTRO=makeMelody(4,14,0.3), LEAD_MID=makeMelody(8,16,0.55), BOX=makeMelody(4,16,0.6);
// the melody's opening and closing bars are written out so each note fits its chord;
// the middle four bars keep the generated line
const N=(bar,step,note,len)=>({bar,step,note,len});
const LEAD=[
  // Bbmaj7#11: climb through the raised 11th (E) up to the major 7th
  N(0,0,74,3),N(0,3,76,3),N(0,6,77,2),N(0,8,81,6),N(0,14,79,2),
  // Ebmaj7#11: rise again to its raised 11th (A), then step down into the middle section
  N(1,0,77,3),N(1,3,79,3),N(1,6,81,4),N(1,10,79,2),N(1,12,74,4),
  ...LEAD_MID.filter(n=>n.bar>=2&&n.bar<=5),
  // Gm9: a falling line that opens back up
  N(6,0,74,3),N(6,3,72,3),N(6,6,70,2),N(6,8,69,3),N(6,11,77,5),
  // A7sus(b9): descend, hang on the flat 9 (Bb), then sigh down a half step to A
  N(7,0,76,3),N(7,3,74,3),N(7,6,70,6),N(7,12,69,4)
];
// flatten into a bar list
const BARS=[];
SECTIONS.forEach((s,si)=>s.chords.forEach((c,ci)=>BARS.push({si,ci,chord:C[c],meter:s.meter,parts:s.parts})));
const TOTAL16=BARS.reduce((a,b)=>a+b.meter,0);


let ac,master,verb,echoL,echoR,noise,pulse,bar=0,step=0;
const mtof=n=>440*Math.pow(2,(n-69)/12);
function setup(a,out,v){
  ac=a;verb=v;master=a.createGain();master.gain.value=2.1;master.connect(out);
  const mk=(pan)=>{const d=ac.createDelay(2),f=ac.createGain(),lp=ac.createBiquadFilter(),p=ac.createStereoPanner();
    d.delayTime.value=S16*3;f.gain.value=0.38;lp.type='lowpass';lp.frequency.value=2400;p.pan.value=pan;
    d.connect(lp);lp.connect(f);lp.connect(p);p.connect(master);p.connect(verb);return {d,f};};
  echoL=mk(-0.7);echoR=mk(0.7);echoL.f.connect(echoR.d);echoR.f.connect(echoL.d);
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const NH=32,re=new Float32Array(NH),im=new Float32Array(NH);
  for(let k=1;k<NH;k++){re[k]=(2/(k*Math.PI))*Math.sin(k*Math.PI*0.25);}
  pulse=ac.createPeriodicWave(re,im);
}
function env(g,t,a,peak,dec,sus,rel){
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001,peak*sus),t+a+dec);
  g.gain.setValueAtTime(Math.max(0.0001,peak*sus),rel);g.gain.exponentialRampToValueAtTime(0.0001,rel+0.25);
}
function send(node,dry,wet,echo){
  const d=ac.createGain();d.gain.value=dry;node.connect(d);d.connect(master);
  if(wet){const w=ac.createGain();w.gain.value=wet;node.connect(w);w.connect(verb);}
  if(echo){const e=ac.createGain();e.gain.value=echo;node.connect(e);e.connect(echoL.d);}
}
function arp(t,n,vol,len){
  const o=ac.createOscillator();o.setPeriodicWave(pulse);o.frequency.value=mtof(n);
  const g=ac.createGain();env(g,t,0.004,vol,0.09,0.25,t+len);
  const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=3200;
  o.connect(f);f.connect(g);send(g,0.8,0.18,0.45);o.start(t);o.stop(t+len+0.3);
}
function lead(t,n,len){
  const o=ac.createOscillator();o.setPeriodicWave(pulse);o.frequency.value=mtof(n);
  const v=ac.createOscillator(),vg=ac.createGain();v.frequency.value=5.5;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(14,t+len);v.connect(vg);vg.connect(o.detune);
  const g=ac.createGain();env(g,t,0.02,0.07,0.15,0.7,t+len);
  const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=2200;
  o.connect(f);f.connect(g);send(g,0.8,0.35,0.3);[o,v].forEach(x=>{x.start(t);x.stop(t+len+0.4);});
}
function bell(t,n,vol){
  // two-operator FM: a glassy strike that rings out
  const c=ac.createOscillator(),m=ac.createOscillator(),mg=ac.createGain(),g=ac.createGain();
  c.frequency.value=mtof(n);m.frequency.value=mtof(n)*3.5;
  mg.gain.setValueAtTime(mtof(n)*2.2,t);mg.gain.exponentialRampToValueAtTime(1,t+1.4);
  m.connect(mg);mg.connect(c.frequency);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+2.4);
  c.connect(g);send(g,0.7,0.55,0.25);[c,m].forEach(x=>{x.start(t);x.stop(t+2.5);});
}
function musicBox(t,n){
  // slightly out of tune on purpose
  const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=mtof(n+12)*(1+(rnd()-.5)*0.012);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.085,t+0.003);g.gain.exponentialRampToValueAtTime(0.0001,t+1.2);
  o.connect(g);send(g,0.6,0.7,0.35);o.start(t);o.stop(t+1.3);
}
function bass(t,n,len,vol){
  const o=ac.createOscillator();o.type='triangle';o.frequency.value=mtof(n);
  const s=ac.createOscillator();s.type='sine';s.frequency.value=mtof(n)/2;
  const g=ac.createGain();env(g,t,0.01,vol,0.2,0.6,t+len);
  o.connect(g);const sg=ac.createGain();sg.gain.value=0.6;s.connect(sg);sg.connect(g);send(g,0.9,0.05,0);
  [o,s].forEach(x=>{x.start(t);x.stop(t+len+0.3);});
}
function pad(t,notes,dur,vol){
  notes.forEach((n,i)=>[-7,7].forEach(det=>{
    const o=ac.createOscillator();o.type=i%2?'triangle':'sawtooth';o.frequency.value=mtof(n);o.detune.value=det;
    const f=ac.createBiquadFilter();f.type='lowpass';f.Q.value=0.7;
    f.frequency.setValueAtTime(400,t);f.frequency.linearRampToValueAtTime(1300,t+dur*0.5);f.frequency.linearRampToValueAtTime(500,t+dur);
    const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*0.3);
    g.gain.setValueAtTime(vol,t+dur*0.8);g.gain.linearRampToValueAtTime(0.0001,t+dur+0.6);
    o.connect(f);f.connect(g);send(g,0.5,0.8,0);o.start(t);o.stop(t+dur+0.7);
  }));
}
function drone(t,dur,vol){
  [26,33,26.06].forEach(n=>{
    const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=mtof(n);
    const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=260;
    const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*0.4);g.gain.linearRampToValueAtTime(0.0001,t+dur+0.4);
    o.connect(f);f.connect(g);send(g,0.7,0.4,0);o.start(t);o.stop(t+dur+0.5);
  });
}
function ghost(t,from,to,dur){
  // a thin voice sliding between two notes, a tritone apart
  const o=ac.createOscillator();o.type='sine';o.frequency.setValueAtTime(mtof(from),t);o.frequency.exponentialRampToValueAtTime(mtof(to),t+dur*0.7);
  const v=ac.createOscillator(),vg=ac.createGain();v.frequency.value=4;vg.gain.value=18;v.connect(vg);vg.connect(o.detune);
  const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.075,t+dur*0.4);g.gain.linearRampToValueAtTime(0.0001,t+dur);
  o.connect(g);send(g,0.5,0.9,0.3);[o,v].forEach(x=>{x.start(t);x.stop(t+dur+0.1);});
}
function hat(t,vol){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=7000;
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);s.connect(f);f.connect(g);send(g,0.8,0.1,0);s.start(t,Math.random()*0.5);s.stop(t+0.06);}
function brush(t){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=3000;f.Q.value=0.6;
  const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.05,t+0.04);g.gain.exponentialRampToValueAtTime(0.0001,t+0.22);s.connect(f);f.connect(g);send(g,0.8,0.2,0);s.start(t,Math.random()*0.5);s.stop(t+0.25);}
function rim(t){const o=ac.createOscillator();o.type='square';o.frequency.value=1650;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;
  const g=ac.createGain();g.gain.setValueAtTime(0.06,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.04);o.connect(f);f.connect(g);send(g,0.8,0.3,0.2);o.start(t);o.stop(t+0.05);}
function kick(t,vol){const o=ac.createOscillator();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(42,t+0.12);
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);o.connect(g);send(g,0.9,0.05,0);o.start(t);o.stop(t+0.32);}

function playStep(b,s,t){
  const B=BARS[b],P=B.parts,ch=B.chord,odd=B.meter===14,sec=SECTIONS[B.si],barIn=B.ci;
  if(s===0){
    if(P.pad)pad(t,ch.pad,B.meter*S16,P.pad===2?0.022:0.016);
    if(P.drone&&barIn%2===0)drone(t,B.meter*S16*2,P.drone===2?0.075:0.025);
  }
  // 7/8 groups as 2+2+3 (sixteenth steps 0, 4, 8); 4/4 in plain fours
  const groupStart=odd?[0,4,8]:[0,4,8,12];
  if(P.arp){
    if(odd){const g=s<4?0:s<8?1:2,within=s-groupStart[g];arp(t,ch.arp[(within+g)%ch.arp.length],within===0?0.09:0.055,S16*1.2);}
    else if(P.arp===2&&s%2===0){const seq=[0,2,4,1,3,4,2,1];arp(t,ch.arp[seq[(s/2)%8]],s%4===0?0.08:0.05,S16*2);}
  }
  if(P.bass){
    if(odd){if(s===0)bass(t,ch.bass,S16*3.5,0.22);if(s===4)bass(t,ch.bass+12,S16*1.5,0.13);if(s===8)bass(t,ch.bass+7,S16*5,0.18);}
    else{if(s===0)bass(t,ch.bass,S16*5,0.22);if(s===6)bass(t,ch.bass+7,S16*2,0.14);if(s===10)bass(t,ch.bass+12,S16*2,0.12);if(s===12&&barIn%2)bass(t,ch.bass+10,S16*3,0.14);}
  }
  if(P.hats){
    if(s%2===0)hat(t,groupStart.includes(s)?0.06:0.03);
    if(odd&&s===0)kick(t,0.35);
    if(!odd&&(s===0||s===8))kick(t,0.3);
    if(!odd&&P.hats===2&&s%4===2)brush(t);
  }
  if(P.rim&&((odd&&s===8)||(!odd&&s===12)))rim(t);
  if(P.bell){
    const list=P.bell===2?BELL:BELL_INTRO;
    for(const n of list)if(n.bar===barIn%(P.bell===2?8:4)&&n.step===s)bell(t,n.note,P.bell===2?0.07:0.1);
  }
  if(P.lead)for(const n of LEAD)if(n.bar===barIn&&n.step===s)lead(t,n.note,n.len*S16);
  if(P.box)for(const n of BOX)if(n.bar===barIn&&n.step===s)musicBox(t,n.note);
  if(P.ghost&&s===0&&barIn%2===0)ghost(t+S16*2,74,68,B.meter*S16*1.6);
}

function reset(){bar=0;step=0;}
function play(t){
  playStep(bar,step,t);
  step++;if(step>=BARS[bar].meter){step=0;bar=(bar+1)%BARS.length;}
  return S16;
}
return {setup,reset,play,get ready(){return !!ac;}};
})();

