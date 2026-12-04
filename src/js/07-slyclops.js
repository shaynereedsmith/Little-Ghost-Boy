/* ---------- the Slyclops (type 'slyclops') ----------
   Chases you like a Windego. But when anything is about to knock him out (a Skelerbell's charge, a Thumper's slam,
   a Boo blast, a Fleshworm's head, or a Slash: he can't be slashed at all), he vanishes instead: gone for
   SLY_GONE turns, then he reappears in the same spot (waiting a turn if someone's standing there) and is dazed
   for one turn (e.daze): he stands still and can be knocked out like anyone. Then he chases again.
   During the orb he turns white and can be eaten like the others (no dodging while scared).
   Every attack goes through knockOut(), which checks his dodge first. */
const SLY_GONE=3;
const canDodge=o=>o.type==='slyclops'&&!o.scared&&!o.daze&&!o.rest;
function slyDodge(o){
  const x=o.x,y=o.y;
  o.rest=SLY_GONE;o.dodged=true;o.aim=null;o.dir=[0,0];
  const t0=performance.now();for(const [d,size] of [[0,14],[90,24]])effects.push({kind:'ring',x:x*T+8,y:y*T+8,t0:t0+d,hooks:{},fired:new Set(),col:'#d9ccff',size});
  Snd.play('vanish');popups.push({x,y,text:'Poof!',t0:performance.now()});
  tipQueue.push('slyclops_dodge');
}
// knock a monster out (sent home, back in 3 turns), unless it's a Slyclops who dodges. Returns true if knocked out
function knockOut(o){
  if(canDodge(o)){slyDodge(o);return false;}
  sendHome(o);return true;
}
