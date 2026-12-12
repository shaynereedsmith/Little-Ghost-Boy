/* the artist's sprite sheets: 48x48 frames, body sits in the middle 16x16 */
const SHEETS={chaser:'windego',dasher:'skelerbell',hopper:'blobfish',shifter:'shifter',thumper:'thumper',slyclops:'slyclops',lurker:'lurker'};
// monsters whose sprite stands about two tiles tall (the tip spotlight and the "?" marker allow for it)
const TALL=new Set(['chaser','lurker']);
// frames per direction in a sheet (down, side, up), when not 3: the Slyclops floats, so it just rocks between 2
const SHEET_FPD={slyclops:2};
const THUMPER_MAD=9; // the Thumper's 10th frame: angry, shown while it winds up to slam
const HERO_SWING={down:[3,4,5,6,7],side:[8,9,10,11,12],up:[13,14,15,16,17]};
const SWING_MS=[80,100,100,120,120];
const FX={
  hit:{img:'hit',fw:32,fh:32,n:8,ms:55,ax:16,ay:16,shakeAt:0},
  rebirth:{img:'rebirth',fw:32,fh:32,n:20,ms:55,ax:16,ay:16,shakeAt:15},
  bolt:{img:'bolt',fw:64,fh:192,n:9,ms:65,ax:32,ay:198},
  // the Boo blast, also the Thumper's slam: 80x80 = the 5x5 tiles it reaches; frame times from the Aseprite file
  blast:{img:'booblast',fw:80,fh:80,n:6,ms:[50,50,50,50,100,100],ax:40,ay:40}
};

/* tileset: 9x4 grid of 16px tiles (zero-based col,row) */
/* zone skins. Woods tiles the trees (the walls); Cliffs tiles the ground you walk on,
   with the gaps between paths showing the background from the same slots woods uses for its floor */
const SKINS={
  woods:{name:'Deep Woods',sheet:'tiles',ground:false,rarity:'common',
    spark:{core:'#ffd86e',arm:'#fff4cc'},
    slash:{desc:'Clear the tree next to you, or knock out a monster. Tap it, then move toward a tree or a monster.',prompt:'Move toward a tree or a monster to slash it',edge:'The forest edge is too thick to cut'}},
  frosty:{name:'Frosty',sheet:'frosty',ground:false,rarity:'common',snow:true,winter:true,
    // the plain main ground tile half the time; the other five share the rest evenly (col,row zero-based, weight)
    groundTiles:[[6,0,5],[6,1,1],[7,0,1],[7,1,1],[8,1,1],[8,0,1]],
    spark:{core:'#ff4f86',arm:'#ffb3c8'}, // rose sparks: the opposite of the green ground, and easy to tell apart from snowflakes
    slash:{desc:'Clear the snowbank next to you, or knock out a monster. Tap it, then move toward the snow or a monster.',prompt:'Move toward a snowbank or a monster',edge:'The snow at the edge is too deep to clear'}},
  noclip:{name:'Noclip Zero',sheet:'noclip',ground:false,rarity:'common',tees:true, // corner-turn pieces in the decoration block
    // the plain carpet about half the time, the two variations to its right about a fifth each, and the stain under
    // the plain carpet now and then (col,row zero-based, weight)
    groundTiles:[[6,0,4],[7,0,2],[8,0,2],[6,1,1]],
    spark:{core:'#3fe8ff',arm:'#c4f8ff'}, // cool cyan sparks, like a flicker of fluorescent light, against the tan carpet and yellow walls
    slash:{desc:'Break through the wall next to you, or knock out a monster. Tap it, then move toward a wall or a monster.',prompt:'Move toward a wall or a monster',edge:'The outer walls go on forever'}},
  poolroom:{name:'Poolroom',sheet:'poolroom',ground:false,rarity:'common',tees:true, // laid out like Noclip Zero
    groundTiles:[[6,0,1]], // one floor tile: white tiles
    // crystal-blue water over every floor tile: the water tile drawn see-through on top of the floor
    // and a ripple (art/effects/ripple.aseprite: 32x32 frames, timings from the file) wherever anyone steps (17-weather.js)
    pool:{tile:[7,0],alpha:0.55,ripple:'ripple',rippleMs:[50,50,50,50,50,100]},
    spark:{core:'#ffb13b',arm:'#ffe7b0'}, // warm orange sparks: easy to see on white tiles and blue water
    slash:{desc:'Break through the wall next to you, or knock out a monster. Tap it, then move toward a wall or a monster.',prompt:'Move toward a wall or a monster',edge:'The outer walls go on forever'}},
  stomper:{name:'Stomper Field',sheet:'stomper',ground:false,rarity:'common',tees:true, // laid out like Noclip Zero
    // plain ground most of the time, small pebbles now and then, the big crater (6,1) and the shiny blue stone (8,0)
    // rarely (col,row zero-based, weight)
    groundTiles:[[6,0,12],[7,0,2],[7,1,2],[8,1,2],[6,1,1],[8,0,1]],
    spark:{core:'#ffd23f',arm:'#fff0b8'}, // bright yellow sparks against the grass walls and grey ground
    slash:{desc:'Break through the wall next to you, or knock out a monster. Tap it, then move toward a wall or a monster.',prompt:'Move toward a wall or a monster',edge:'The outer walls go on forever'}},
  shore:{name:'Crashing Shore',sheet:'volcanic',duo:true,rarity:'common',
    // the sea: a dark base with the wave art's translucent water over it, so open water and the
    // bottom of every wave tile come out the exact same color
    sea:{base:'#1b4f7a',water:'rgba(0,204,255,0.5)'},
    // the wave plays in every gap tile right under ground; 10 frames, then a short calm before the next one
    waves:{img:'wave',frames:10,ms:100,rest:600},
    spark:{core:'#ffd23f',arm:'#fff0b8'},
    slash:{desc:'Build ground across the water next to you, or knock out a monster. Tap it, then move toward the water or a monster.',prompt:'Move toward the water or a monster',edge:'The open sea is too far to build across'}},
  cliffs:{name:'Craggy Cliffs',sheet:'cliffs',rows:true,rarity:'common',void:'#16122a',clouds:true,
    spark:{core:'#ff4f7b',arm:'#ff9fb6'},
    // far to near, with drift speed in pixels per second; the sky drifts too, just barely
    cloudArt:{sky:['sky',0.6],layers:[['clouds3',1.5],['clouds2',3.5],['clouds1',6.5]]},
    slash:{desc:'Build ground across the gap next to you, or knock out a monster. Tap it, then move toward a gap or a monster.',prompt:'Move toward a gap or a monster',edge:'That drop is too far to build across'}}
};
/* every zone picks its area at random, weighted by rarity, and never the same area twice in a row.
   rarity is set on each area below: common, uncommon, rare or legendary */
const RARITY={common:10,uncommon:5,rare:2,legendary:1};
function pickSkin(prev){
  // for testing: ?area=noclip (any area key) forces that area every zone
  const forced=new URLSearchParams(location.search).get('area');
  if(forced&&SKINS[forced])return forced;
  let pool=Object.keys(SKINS).filter(k=>k!==prev);
  if(!pool.length)pool=Object.keys(SKINS);
  // a brand new area shows up as soon as possible, before the usual random mix
  M.areasSeen=M.areasSeen||['woods','cliffs'];
  const fresh=pool.filter(k=>!M.areasSeen.includes(k));
  if(fresh.length){M.areasSeen.push(fresh[0]);saveMeta();return fresh[0];}
  const w=pool.map(k=>RARITY[SKINS[k].rarity||'common']),tot=w.reduce((a,b)=>a+b,0);
  let r=Math.random()*tot;
  for(let i=0;i<pool.length;i++){r-=w[i];if(r<0)return pool[i];}
  return pool[0];
}
function skinOf(s){return SKINS[s&&s.skin]||SKINS.woods;}
let SKIN=SKINS.woods;
const GROUND=[[6,1,10],[7,1,3],[8,1,3],[6,0,1],[7,0,1],[8,0,1]];
/* autotile catalog for the Deep Woods sheet, from the artist's "autotile" reference layer.
   key = N E S W then diagonals NE SE SW NW (1 = tree). A diagonal only counts when both of
   its neighboring sides are trees, otherwise it's written as 0. */
const TILE_CAT=[
  // the 16 basic pieces (thick: every diagonal between two tree sides is also tree)
  ['0000',[0,3]],['0010',[0,0]],['0110',[1,0]],['0111',[2,0]],['0011',[3,0]],
  ['1010',[0,1]],['1110',[1,1]],['1011',[3,1]],['1000',[0,2]],['1100',[1,2]],
  ['1101',[2,2]],['1001',[3,2]],['0100',[1,3]],['0101',[2,3]],['0001',[3,3]],
  // solid forest, randomized
  ['1111',[2,1],4,'1111'],['1111',[6,2],3,'1111'],['1111',[6,3],3,'1111'],
  // inner corners: one diagonal open (diagonal order NE SE SW NW)
  ['1111',[4,0],1,'1011'],['1111',[5,0],1,'1101'],['1111',[4,1],1,'0111'],['1111',[5,1],1,'1110'],
  // thin corners
  ['0110',[0,4],1,'0000'],['0011',[1,4],1,'0000'],['1100',[0,5],1,'0000'],['1001',[1,5],1,'0000'],
  // thin T junctions
  ['0111',[2,4],1,'0000'],['1011',[3,4],1,'0000'],['1110',[3,5],1,'0000'],['1101',[2,5],1,'0000'],
  // thin crossroads
  ['1111',[4,4],1,'0000'],
  // a thin wall running into a solid mass (the map edge, or a single sealed-off gap)
  ['1111',[5,4],1,'0110'],['1111',[5,5],1,'1001'],['1111',[6,4],1,'0011'],['1111',[6,5],1,'1100']
].map(([card,pos,w,diag])=>{
  const c=card.split('').map(Number);
  let d=diag?diag.split('').map(Number):[1,1,1,1];
  d=[d[0]&c[0]&c[1],d[1]&c[2]&c[1],d[2]&c[2]&c[3],d[3]&c[0]&c[3]];
  return {key:card+d.join(''),c,d,pos,w:w||1};
});
/* the 8 "corner turn with a straight wall opposite" pieces (a Shifter or Fleshworm makes these). A sheet with
   tees:true draws them in the block that's otherwise for decorations (cols 4-7, rows 2-3: big tree, tall tree, solid
   variants), so on those sheets that block means these and no decorations. Card order N E S W, corners NE SE SW NW */
const TEE_TILES=[['1110','1000',[4,2]],['1011','0001',[5,2]],['0111','0010',[6,2]],['0111','0100',[7,2]],
  ['1110','0100',[4,3]],['1011','0010',[5,3]],['1101','0001',[6,3]],['1101','1000',[7,3]]]
  .map(([c,d,pos])=>({key:c+d,c:c.split('').map(Number),d:d.split('').map(Number),pos,w:1}));
const inDecoBlock=t=>t.pos[0]>=4&&t.pos[0]<=7&&t.pos[1]>=2&&t.pos[1]<=3;
function tileCatalog(){return SKIN&&SKIN.tees?TILE_CAT.filter(t=>!inDecoBlock(t)).concat(TEE_TILES):TILE_CAT;}
const TILE_BY_KEY={};
for(const t of TILE_CAT)(TILE_BY_KEY[t.key]=TILE_BY_KEY[t.key]||[]).push([t.pos[0],t.pos[1],t.w]);
// quadrants: NE uses N,E; SE uses S,E; SW uses S,W; NW uses N,W
const QUADS=[[1,0,0,1],[1,1,2,1],[0,1,2,3],[0,0,0,3]]; // [qx,qy,cardA,cardB]
function quadSource(qi,a,b,d,sig,has){
  // find a drawn tile whose corner (qi) looks the same, preferring ones that match the rest too
  let best=null,bs=-1;
  for(const t of tileCatalog()){
    const [,,ia,ib]=QUADS[qi];
    if(t.c[ia]!==a||t.c[ib]!==b||t.d[qi]!==d)continue;
    if(has&&!has(t.pos[0],t.pos[1]))continue;
    let sc=0;for(let k=0;k<4;k++)if(t.c[k]===sig.c[k])sc+=2;for(let k=0;k<4;k++)if(t.d[k]===sig.d[k])sc++;
    if(sc>bs){bs=sc;best=t.pos;}
  }
  return best;
}

/* placeholder art for monsters without sprites yet */
const MON=["1......1","11....11","11111111","1ww11ww1","1ww11ww1","11111111","1mtmtmt1"];
const HOP=[".ww..ww.","1ww11ww1","11111111","11111111","1mmmmmm1","11111111",".111111."];
// the Thumper is blind: big ears, eyes shut tight, a heavy jaw
const THU=["11....11","11....11","11111111","1mm11mm1","11111111","1tttttt1","11111111"];
// the Shifter: a stocky digger with big white claws
const SHI=["..1111..",".111111.","1ww11ww1","1ww11ww1","11111111","t1mmmm1t","t111111t"];
const MSPR={
  base:{rows:MON,feet:["1.1..1.1",".1.11.1."],eyeRow:3},
  thumper:{rows:THU,feet:["11.11.11","1.1111.1"],eyeRow:3,blind:true},
  shifter:{rows:SHI,feet:["11.11.11",".11..11."],eyeRow:2},
  hopper:{rows:HOP,feet:["11....11",".11..11."],eyeRow:0},
  slyclops:{rows:MON,feet:["1.1..1.1",".1.11.1."],eyeRow:3,cyclops:true}
};
const ICON_ROWS={
  punch:["......bb",".....bwb","....bwb.",".h.bwb..","..hwb...","..hh....",".h..h...","h......."],
  blast:["...y....",".y.y.y..","..yyy...","yyyoyyy.","..yyy...",".y.y.y..","...y....","........"],
  acorn:["...kk...",".cccccc.","cccccccc",".nnnnnn.",".nnnnnn.","..nnnn..","...nn...","........"],
  heart:[".hh.hh..","hhhhhhh.","hhhhhhh.",".hhhhh..","..hhh...","...h....","........","........"], // the board's social hearts
  // a life (what used to be a health heart): a round spirit orb with a shine. A placeholder until Shayne draws one
  life:["..oooo..",".owwooo.","owwooooo","owoooooo","oooooooo","oooooodo",".oooodd.","..oddd.."],
  trophy:["yyyyyyy.","yoyyyyy.","yoyyyyy.",".yyyyy..","..yyy...","...y....","..yyy...",".kkkkk.."]
};
ICON_ROWS.vanish=["..1111..",".111111.","11111111","11111111","11111111","11111111","11111111","11.11.11"]
  .map((r,y)=>[...r].map((c,x)=>c==='1'&&((x+y)%2===0||y===0||x===0||x===7)?'v':'.').join(''));
const ICON_MAP={b:'#bff3e4',w:'#ffffff',h:'#2e7d4a',y:'#ffcf6e',o:'#ffffff',k:'#5a3a1a',c:'#8a5a2b',n:'#d9973f',v:'#bfe6ff'};

const $=id=>document.getElementById(id);
const rnd=n=>Math.floor(Math.random()*n);
/* the game's own luck (where pickups appear, how monsters wander, Mush's bomb spots): seeded for the daily boss so
   everyone gets the same fight that day (seedLuck in 19-boss-daily.js); otherwise plain Math.random. Looks (fx,
   confetti, music) keep using rnd/Math.random, so they never change the fight */
let grand=Math.random;const grnd=n=>Math.floor(grand()*n);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=grnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function storeGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function storeSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function el(tag,cls){const e=document.createElement(tag);if(cls)e.className=cls;return e;}
function iconURL(rows,map){
  let r='';rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(map[ch])r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${map[ch]}"/>`;}));
  return 'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${r}</svg>`);
}
const ICON={};
ICON.heart=iconURL(ICON_ROWS.heart,{h:'#ff5d7a'});
ICON.heartEmpty=iconURL(ICON_ROWS.heart,{h:'#b3a6cc'});
// Shayne's life, heart and treat icons (art/icons/life-heart-treat.png, sliced into assets/img/icon_*.png);
// the code-drawn rows above are kept only as a record of the first stand-ins
ICON.life='asset:img/icon_life.png';ICON.lifeEmpty='asset:img/icon_life_empty.png';
ICON.heart='asset:img/icon_heart.png';ICON.heartEmpty='asset:img/icon_heart_empty.png';
for(const k of ['punch','vanish','blast','acorn','trophy'])ICON[k]=iconURL(ICON_ROWS[k],ICON_MAP);
function iconImg(src){const i=new Image();i.src=src;i.alt='';if(src===ICON.acorn)i.dataset.spirit='';return i;}
/* the currency is a spirit now (spirit.aseprite: 32x32 frames of an idle loop). Its frames are cut to one square box
   that fits them all, and every spirit icon on the page (data-spirit) steps through them together, SPIRIT_MS each.
   (Code still says "acorn" in names like M.acorns and ICON.acorn: the save keeps M.acorns, so those stay.) */
const SPIRIT_MS=100;let SPIRIT_FRAMES=null;
function initSpirit(){
  const img=IMG.spirit;if(!img)return;
  const n=Math.round(img.width/32),t=document.createElement('canvas');t.width=img.width;t.height=32;
  const x=t.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,img.width,32).data;
  let x0=32,y0=32,x1=0,y1=0;
  for(let y=0;y<32;y++)for(let px=0;px<img.width;px++)if(d[(y*img.width+px)*4+3]){const fx=px%32;x0=Math.min(x0,fx);x1=Math.max(x1,fx);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const s=Math.max(x1-x0+1,y1-y0+1),cx=Math.round((x0+x1+1)/2-s/2),cy=Math.round((y0+y1+1)/2-s/2);
  SPIRIT_FRAMES=[];
  for(let f=0;f<n;f++){const c=document.createElement('canvas');c.width=c.height=s;c.getContext('2d').drawImage(img,f*32+cx,cy,s,s,0,0,s,s);SPIRIT_FRAMES.push(c.toDataURL());}
  const old=ICON.acorn;ICON.acorn=SPIRIT_FRAMES[0];
  document.querySelectorAll('img').forEach(i=>{if(i.src===old){i.src=ICON.acorn;i.dataset.spirit='';}});
  let f=0;setInterval(()=>{f=(f+1)%SPIRIT_FRAMES.length;document.querySelectorAll('img[data-spirit]').forEach(i=>i.src=SPIRIT_FRAMES[f]);},SPIRIT_MS);
}
function hash(x,y,s){
  let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s|0,982451653);
  h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
function weighted(list,r){let tot=0;list.forEach(l=>tot+=l[2]);let v=r*tot;for(const l of list){v-=l[2];if(v<0)return l;}return list[0];}

const cvs=$('board'),ctx=cvs.getContext('2d'),stage=$('stage');
const IMG={},TINT={};
let S=null,anim=null,pending=null,scale=2,tileCss=24,shake=0,bump=null,bg=null,overlayOpen=false,overlayTick=null,danger=[],statusMsg=null;
let cinematic=false,heroHidden=false,heroAnim=null;
const hiddenEnemies=new Set();
const popups=[],effects=[];

