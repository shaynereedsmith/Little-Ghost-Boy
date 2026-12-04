/* ---------- the Slyclops (type 'slyclops') ----------
   Chases you like a Windego. But when anything is about to knock him out (a Skelerbell's charge, a Thumper's slam,
   a Boo blast, a Fleshworm's head, or a Slash), he vanishes instead (see-through where he stands): gone for
   SLY_GONE turns, then he reappears in the same spot (waiting a turn if someone's standing there) and is dazed
   for one turn (e.daze): he stands still and can be knocked out like anyone. Then he chases again.
   During the orb he turns white and can be eaten like the others (no dodging while scared).
   Every attack goes through knockOut(), which checks his dodge first. */
const SLY_GONE=3;
const canDodge=o=>o.type==='slyclops'&&!o.scared&&!o.daze&&!o.rest;
function slyDodge(o){
  // he just turns see-through where he stands (drawn faded in 16-render.js): no hit effect, hit sound or shake
  o.rest=SLY_GONE;o.dodged=true;o.aim=null;o.dir=[0,0];
  Snd.play('vanish');tipQueue.push('slyclops_dodge');
}
// knock a monster out (sent home, back in 3 turns), unless it's a Slyclops who dodges. Returns true if knocked out
function knockOut(o){
  if(canDodge(o)){slyDodge(o);return false;}
  sendHome(o);return true;
}
