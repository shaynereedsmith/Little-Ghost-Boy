
(function(){
const ASSETS={"noclip": "asset:img/noclip.png", "spirit": "asset:img/spirit.png", "lgb_big": "asset:img/lgb_big.png", "fleshworm": "asset:img/fleshworm.png", "thumper": "asset:img/thumper.png", "booblast": "asset:img/booblast.png", "shifter": "asset:img/shifter.png", "blobfish": "asset:img/blobfish.png", "dashdust": "asset:img/dashdust.png", "landdust": "asset:img/landdust.png", "volcanic": "asset:img/volcanic.png", "wave": "asset:img/wave.png", "frosty": "asset:img/frosty.png", "sky": "asset:img/sky.png", "clouds1": "asset:img/clouds1.png", "clouds2": "asset:img/clouds2.png", "clouds3": "asset:img/clouds3.png", "cliffs": "asset:img/cliffs.png", "lgb": "asset:img/lgb.png", "windego": "asset:img/windego.png", "skelerbell": "asset:img/skelerbell.png", "tiles": "asset:img/tiles.png", "hit": "asset:img/hit.png", "rebirth": "asset:img/rebirth.png", "bolt": "asset:img/bolt.png"};
const BUILD='__BUILD__';
const SAVE_KEY='lgb-save-v1', META_KEY='lgb-meta-v1';
const HEART_MS=30*60*1000, MAX_HEARTS=5;
const T=16;
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
const ROSTER=['chaser','dasher','hopper','wanderer','ambusher','lurker','hopper','dasher'];
const COL={chaser:'#ff5d6c',wanderer:'#ff9b3d',ambusher:'#c17bff',lurker:'#9be34a',dasher:'#39d0c8',hopper:'#ff6fb5',thumper:'#c9a46a',shifter:'#4fc1c4',worm:'#e88aa6'};
const INFO={
  chaser:['Windego','follows you by the shortest path, every turn.'],
  dasher:['Skelerbell','stays frozen until you’re in a straight, open line with it. When it spots you it turns red and shakes for a turn, then charges down the whole path. Two Skelerbells that crash into each other both shatter.'],
  hopper:['Blobfish','charges up for three turns, then leaps up to three tiles toward you, right over other monsters, gaps and walls. Watch its pips.'],
  thumper:['Thumper','is blind, but hears anything that moves within two steps of it, monsters included. When it hears something it winds up for a turn, then slams the ground, knocking out everything within two steps. Hold still with Wait and it can’t hear you.'],
  shifter:['Shifter','doesn’t chase you. It walks to a spot of its choosing and rebuilds the maze there: in one move it opens a wall or gap and closes off a path, then heads for its next spot. If it closes a spark’s tile, the spark moves to the new opening. It changes course if its way gets blocked, and it still catches you if you get in its way. The tiles it’s about to change are marked.'],
  worm:['Fleshworm','doesn’t chase you. It crawls forward every turn, follows the tunnels, and digs a new path when it hits a dead end. Its body is a moving wall, but its head eats anything in its way, monsters included, and it grows longer with every monster it eats. The red tile shows where it’s going next. A Slash, a Boo blast, a Skelerbell’s charge or a Thumper’s slam knocks it out.'],
  wanderer:['Wanderer','drifts around until you get close, then gives chase.'],
  ambusher:['Ambusher','tries to get ahead of you and cut you off.'],
  lurker:['Lurker','slow, moving only every other turn, but it never gives up.']
};
const ITEMS={
  punch:{name:'Slash',get desc(){return SKIN.slash.desc;},price:40},
  vanish:{name:'Vanish',desc:'Monsters lose track of you and pass right through you for 4 turns.',price:60},
  blast:{name:'Boo blast',desc:'Sends every monster within 2 tiles back to where it started.',price:80}
};
// the comparison server (server/ in this repo). Empty: the game never goes online and the clear screen skips
// the "better than X% of players" line
const API_URL='https://little-ghost-boy-api.shaynereedsmith-9f5.workers.dev';
const SKILL_AD=3; // skills earned per ad watched
const ITEM_IDS=['punch','vanish','blast'];
const PACKS=[{n:100,price:'$0.99'},{n:550,price:'$4.99'},{n:1200,price:'$9.99'}];
const PAL={spark:'#ffcf6e',sparkHi:'#fff2c8',orb:'#9fe0ff',scared:'#6f8cff',danger:'rgba(255,93,108,0.24)',dangerHi:'rgba(255,93,108,0.42)'};

