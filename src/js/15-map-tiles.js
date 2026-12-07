/* ---------- drawing ---------- */
function fit(){
  if(S)SKIN=skinOf(S);
  if(!S||!IMG.tiles)return;
  const r=stage.getBoundingClientRect(),dpr=Math.min(3,window.devicePixelRatio||1);
  // the board fills the space it has: drawn at the next whole scale up, then shown at the exact size that fits
  // (pixelated, so an art pixel is at most one device pixel off: invisible on a phone screen). Rounding down to a
  // whole scale used to leave a lot of empty space around the maze.
  const fitD=Math.max(1,Math.min((r.width-6)*dpr/(S.W*T),(r.height-11)*dpr/(S.H*T))); // device px per art px
  scale=Math.ceil(fitD-0.001);
  cvs.width=S.W*T*scale;cvs.height=S.H*T*scale;
  const cssW=Math.floor(S.W*T*fitD/dpr),cssH=Math.floor(S.H*T*fitD/dpr);
  cvs.style.width=cssW+'px';cvs.style.height=cssH+'px';
  tileCss=cssW/S.W;
  buildBg();
}
function tileSig(x,y){
  const w=SKIN.ground?(x,y)=>x>=0&&y>=0&&x<S.W&&y<S.H&&S.g[y][x]===0:(x,y)=>x<0||y<0||x>=S.W||y>=S.H||S.g[y][x]===1;
  const c=[w(x,y-1),w(x+1,y),w(x,y+1),w(x-1,y)].map(Number);
  const d=[w(x+1,y-1)&&c[0]&&c[1],w(x+1,y+1)&&c[2]&&c[1],w(x-1,y+1)&&c[2]&&c[3],w(x-1,y-1)&&c[0]&&c[3]].map(Number);
  // a forest tile whose only open neighbor is a diagonal one-tile clearing frames it with the
  // 5-3/6-3/5-4/6-4 pieces (per the demo); any other single open diagonal is a regular inner corner
  let clearing=null;
  if(!SKIN.ground&&c.every(Boolean)&&d.filter(v=>!v).length===1){
    const i=d.indexOf(0),[dx,dy]=[[1,-1],[1,1],[-1,1],[-1,-1]][i],hx=x+dx,hy=y+dy;
    if(w(hx,hy-1)&&w(hx+1,hy)&&w(hx,hy+1)&&w(hx-1,hy))clearing=[[4,3],[4,2],[5,2],[5,3]][i];
  }
  return {c,d,key:c.join('')+d.join(''),clearing};
}
/* Row sheets (Cliffs): one row per shape, the shape's art and its random variants going right.
   Ground cells use row 0; every gap cell is keyed by which neighbors are ground, plus, under ground,
   whether that ground runs on past each side (so a cliff face knows where to end). */
const ROW_KEYS=["GROUND", "01010000-cc", "01010000-ec", "01010000-ce", "01110110-cc", "01110110-ec", "01110110-ce", "01000000-xc", "01000000-xe", "00010000-cx", "00010000-ex", "00100000-xx", "00110000-cx", "01100000-xc", "01110000-cc", "00000000-xx", "10100000", "10000000", "10010000", "11000000", "10110000", "11010000", "11100000", "11110000", "10110011", "11011001", "11101100", "11110011", "11111100", "11111001", "11110110", "11111011", "11111101", "11110111", "11111110"];
const ROW_VARIANTS={};
function scanRowSheet(name){
  const img=IMG[name],c=el('canvas');c.width=img.width;c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);const px=x.getImageData(0,0,c.width,c.height).data;
  const rows=[];
  for(let r=0;r<ROW_KEYS.length;r++){
    // column 2 (index 1) is the bare-bones main tile; once a row has drawn variations to its right,
    // those replace it in the random pool. A row with no variations uses the main tile, even an empty one.
    const v=[];
    for(let col=2;col*T<c.width;col++){
      let any=false;
      for(let yy=0;yy<T&&!any;yy++)for(let xx=0;xx<T;xx++)if(px[((r*T+yy)*c.width+col*T+xx)*4+3]){any=true;break;}
      if(any)v.push(col);
    }
    rows.push(v.length?v:[1]);
  }
  ROW_VARIANTS[name]=rows;
}
function gapKey(x,y){
  const v=(x,y)=>x<0||y<0||x>=S.W||y>=S.H||S.g[y][x]===1;
  const c=[v(x,y-1),v(x+1,y),v(x,y+1),v(x-1,y)],raw=[v(x+1,y-1),v(x+1,y+1),v(x-1,y+1),v(x-1,y-1)];
  const d=[raw[0]&&c[0]&&c[1],raw[1]&&c[2]&&c[1],raw[2]&&c[2]&&c[3],raw[3]&&c[0]&&c[3]];
  let k=c.concat(d).map(b=>b?1:0).join('');
  if(!c[0])k+='-'+(!c[3]?'x':raw[3]?'e':'c')+(!c[1]?'x':raw[0]?'e':'c');
  return k;
}
function rowFor(key,rows){
  // the exact shape if it has art; otherwise the closest shape that does (same kind: face or not)
  let r=ROW_KEYS.indexOf(key);
  if(r>0&&rows[r].length)return r;
  let best=-1,bs=-1;
  for(let i=1;i<ROW_KEYS.length;i++){
    if(!rows[i].length)continue;const k2=ROW_KEYS[i];
    if(k2.includes('-')!==key.includes('-'))continue;
    let sc=0;for(let j=0;j<Math.min(k2.length,key.length);j++)if(k2[j]===key[j])sc+=j<4?3:1;
    if(sc>bs){bs=sc;best=i;}
  }
  return best;
}
/* parallax sky for floating zones: a banded sky and three layers of pixel clouds drifting
   at different speeds behind the ledges (far = slow and dim, near = faster and brighter) */
let clouds=null;
const calmMotion=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function makeClouds(w,h,seed){
  if(SKIN.cloudArt){
    // the sky's bottom row color fills any space the art doesn't reach on tall mazes
    const sky=IMG[SKIN.cloudArt.sky[0]],c=el('canvas');c.width=1;c.height=1;
    const x=c.getContext('2d');x.drawImage(sky,0,sky.height-1,1,1,0,0,1,1);
    const p=x.getImageData(0,0,1,1).data;
    return {art:true,fill:`rgb(${p[0]},${p[1]},${p[2]})`};
  }
  let st=(seed|0)||1;const rng=()=>{st=Math.imul(st^(st>>>15),2246822519)+1013904223|0;return ((st>>>0)%100000)/100000;};
  const sky=el('canvas');sky.width=w;sky.height=h;
  const sx=sky.getContext('2d'),bands=['#1d2552','#212a5c','#253066','#293670','#2d3b79'];
  for(let i=0;i<bands.length;i++){sx.fillStyle=bands[i];sx.fillRect(0,Math.floor(i*h/bands.length),w,Math.ceil(h/bands.length)+1);}
  const LAYERS=[
    {cols:['#2a356f','#323f84','#3b4a96'],count:w*h/1400,r:[3,6],speed:1.5},
    {cols:['#3a4d90','#4860ad','#5a75c2'],count:w*h/2200,r:[4,8],speed:3.5},
    {cols:['#5670b6','#7290d2','#9cb6ea'],count:w*h/3600,r:[5,10],speed:7}
  ];
  const layers=LAYERS.map(L=>{
    const W=Math.max(256,w),c=el('canvas');c.width=W;c.height=h;const x=c.getContext('2d');
    const disc=(cx,cy,r,col)=>{x.fillStyle=col;for(let dy=-r;dy<=r;dy++){const hw=Math.floor(Math.sqrt(r*r-dy*dy));
      for(const ox of [-W,0,W])x.fillRect(Math.round(cx-hw+ox),Math.round(cy+dy),hw*2+1,1);}};
    for(let i=0;i<L.count;i++){
      const cx=rng()*W,cy=rng()*h,n=3+Math.floor(rng()*3),puffs=[];
      for(let j=0;j<n;j++)puffs.push([cx+(j-(n-1)/2)*(L.r[1]*0.9)+rng()*3,cy-rng()*L.r[1]*0.5,L.r[0]+Math.floor(rng()*(L.r[1]-L.r[0]+1))]);
      for(const [px,py,r] of puffs)disc(px,py+2,r,L.cols[0]);
      for(const [px,py,r] of puffs)disc(px,py,r,L.cols[1]);
      for(const [px,py,r] of puffs)disc(px-1,py-Math.ceil(r/3),Math.max(1,Math.floor(r*0.55)),L.cols[2]);
    }
    return {c,W,speed:L.speed};
  });
  return {sky,layers};
}
function drawClouds(now){
  const t0=calmMotion?0:now/1000;
  if(clouds.art){
    // sky sits at the top, cloud banks sit along the bottom, each layer drifting at its own speed
    const W=S.W*T,H=S.H*T,A=SKIN.cloudArt;
    ctx.fillStyle=clouds.fill;ctx.fillRect(0,0,W,H);
    const strip=(img,speed,y)=>{const off=Math.floor((t0*speed)%img.width);ctx.drawImage(img,-off,y);if(img.width-off<W)ctx.drawImage(img,img.width-off,y);};
    strip(IMG[A.sky[0]],A.sky[1],0);
    for(const [name,speed] of A.layers){const img=IMG[name];strip(img,speed,H-img.height);}
    return;
  }
  ctx.drawImage(clouds.sky,0,0);
  const t=calmMotion?0:now/1000;
  for(const L of clouds.layers){
    const off=Math.floor((t*L.speed)%L.W);
    ctx.drawImage(L.c,-off,0);ctx.drawImage(L.c,L.W-off,0);
  }
}
/* crashing waves: each wave tile plays the splash, then rests, with neighbors a beat apart
   so the surf rolls along the shore instead of pulsing all at once */
let waveCells=[];
function drawWaves(now){
  const w=SKIN.waves,img=IMG[w.img],cycle=w.frames*w.ms+w.rest;
  for(const [x,y] of waveCells){
    const t=calmMotion?0:(now+x*140+y*370)%cycle;
    const f=t<w.frames*w.ms?Math.floor(t/w.ms):0;
    ctx.drawImage(img,f*T,0,T,T,x*T,y*T,T,T);
  }
}
/* two-part row sheets (Volcanic Soil): ground tiles carry their own raised rim, and the gap cell
   right under ground holds the cliff face. Rows are ground shapes ("G" + which sides and corners are
   ground) and faces ("F" + what's on the left and right: g = ground beside it, c = face continues, e = ends) */
const DUO_KEYS=["G10100000", "G01010000", "G01100000", "G00110000", "G11000000", "G10010000", "G11100000", "G10110000", "G11010000", "G01110000", "G11110000", "Fcc", "Fce", "Fec", "Fgc", "Fcg", "Fgg", "Feg", "Fge", "G11011001", "G01110110", "G10110011", "G11101100", "G11101000", "G10110001", "G10110010", "G11100100", "G01110010", "G11010001", "G11011000", "G01110100", "G01100100", "G10010001", "G11001000", "G11111111", "G00110010", "G11110010", "G11110001", "G11110100", "G11111000", "G11111010", "G11110011", "G11111100", "G11110110", "G11111110", "G00100000", "G11111101", "G11111001", "G00010000", "G11110101", "G01000000", "G10000000", "G11111011", "G11110111", "G00000000"];
const DUO_ROWS={};
function scanDuo(name){
  const img=IMG[name],c=el('canvas');c.width=img.width;c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);const px=x.getImageData(0,0,c.width,c.height).data;
  const filled=(col,r)=>{for(let yy=0;yy<T;yy++)for(let xx=0;xx<T;xx++)if(px[((r*T+yy)*c.width+col*T+xx)*4+3])return true;return false;};
  DUO_ROWS[name]=DUO_KEYS.map((k,r)=>{
    if(r*T>=c.height)return null;
    const hero=filled(1,r),extra=[];for(let col=2;col*T<c.width;col++)if(filled(col,r))extra.push(col);
    if(!hero&&!extra.length)return null;
    // the main tile comes up half the time; the variations share the other half. Cliff faces that run on
    // both sides (Fcc) are used for every cliff face and are all interchangeable, so every one is equally likely
    if(!extra.length)return [[1,1]];
    if(DUO_KEYS[r]==='Fcc')return (hero?[1]:[]).concat(extra).map(col=>[col,1]);
    return (hero?[[1,extra.length]]:[]).concat(extra.map(col=>[col,1]));
  });
}
function duoRow(key,rows){
  let r=DUO_KEYS.indexOf(key);if(r>=0&&rows[r])return r;
  let best=-1,bs=-1;
  for(let i=0;i<DUO_KEYS.length;i++){
    if(!rows[i]||DUO_KEYS[i][0]!==key[0])continue;const k2=DUO_KEYS[i];
    let sc=0;for(let j=1;j<k2.length;j++)if(k2[j]===key[j])sc+=j<=4?3:1;
    if(sc>bs){bs=sc;best=i;}
  }
  return best;
}
function buildDuoBg(){
  bg=el('canvas');bg.width=S.W*T;bg.height=S.H*T;
  const b=bg.getContext('2d'),ts=IMG[SKIN.sheet],seed=S.seed||1;
  if(!DUO_ROWS[SKIN.sheet])scanDuo(SKIN.sheet);
  const rows=DUO_ROWS[SKIN.sheet];
  waveCells=[];
  if(SKIN.sea){
    // open water everywhere, under the ground tiles too so their rounded corners show water through them;
    // cells right under ground get the wave instead, which brings its own water
    b.fillStyle=SKIN.sea.base;b.fillRect(0,0,bg.width,bg.height);
    for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){
      if(S.g[y][x]!==1){b.fillStyle=SKIN.sea.water;b.fillRect(x*T,y*T,T,T);continue;}
      if(SKIN.waves&&y>0&&S.g[y-1][x]===0)waveCells.push([x,y]);
      else{b.fillStyle=SKIN.sea.water;b.fillRect(x*T,y*T,T,T);}
    }
  } else {b.fillStyle=SKIN.void||'#000';b.fillRect(0,0,bg.width,bg.height);}
  const g=(x,y)=>x>=0&&y>=0&&x<S.W&&y<S.H&&S.g[y][x]===0;
  for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){
    let key;
    if(g(x,y)){
      const c=[g(x,y-1),g(x+1,y),g(x,y+1),g(x-1,y)],r=[g(x+1,y-1),g(x+1,y+1),g(x-1,y+1),g(x-1,y-1)];
      const d=[r[0]&&c[0]&&c[1],r[1]&&c[2]&&c[1],r[2]&&c[2]&&c[3],r[3]&&c[0]&&c[3]];
      key='G'+c.concat(d).map(v=>v?1:0).join('');
    } else if(g(x,y-1)){
      // every cliff face comes from row 12 (Fcc): its tiles all fit any face, so they're picked at random
      key='Fcc';
    } else continue;
    const ri=duoRow(key,rows);if(ri<0)continue;
    const pickc=weighted(rows[ri].map(([col,w])=>[col,0,w]),hash(x+3,y+11,seed))[0];
    b.drawImage(ts,pickc*T,ri*T,T,T,x*T,y*T,T,T);
  }
}
function buildRowBg(){
  bg=el('canvas');bg.width=S.W*T;bg.height=S.H*T;
  const b=bg.getContext('2d'),ts=IMG[SKIN.sheet],seed=S.seed||1;
  if(!ROW_VARIANTS[SKIN.sheet])scanRowSheet(SKIN.sheet);
  const rows=ROW_VARIANTS[SKIN.sheet];
  waveCells=[];
  if(SKIN.clouds)clouds=makeClouds(bg.width,bg.height,seed);
  else if(SKIN.sea){
    b.fillStyle=SKIN.sea.base;b.fillRect(0,0,bg.width,bg.height);
    for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){
      if(S.g[y][x]!==1)continue;
      if(SKIN.waves&&y>0&&S.g[y-1][x]===0)waveCells.push([x,y]); // the wave brings its own water here
      else{b.fillStyle=SKIN.sea.water;b.fillRect(x*T,y*T,T,T);}
    }
  }
  else{b.fillStyle=SKIN.void||'#000';b.fillRect(0,0,bg.width,bg.height);}
  const put=(r,x,y,salt)=>{const v=rows[r];if(!v||!v.length)return;const col=v[Math.floor(hash(x+salt,y+salt*3,seed)*v.length)];b.drawImage(ts,col*T,r*T,T,T,x*T,y*T,T,T);};
  for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){
    if(S.g[y][x]===0){put(0,x,y,5);continue;}
    const r=rowFor(gapKey(x,y),rows);if(r>0)put(r,x,y,11);
  }
}
const FILLED={};
function filledCells(name){
  if(!FILLED[name]){
    const img=IMG[name],c=el('canvas');c.width=img.width;c.height=img.height;
    const x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height).data,set=new Set();
    for(let cy=0;cy*T<c.height;cy++)for(let cx=0;cx*T<c.width;cx++){
      let any=false;
      for(let yy=0;yy<T&&!any;yy++)for(let xx=0;xx<T;xx++)if(d[((cy*T+yy)*c.width+cx*T+xx)*4+3]){any=true;break;}
      if(any)set.add(cx+','+cy);
    }
    FILLED[name]=set;
  }
  const set=FILLED[name];return (c,r)=>set.has(c+','+r);
}
// Poolroom's pools: a few blobs of open floor, grown from seeded starting tiles (same zone, same pools)
let poolCache=null; // worked out once per zone, so the pools stay put when a slash or a Shifter changes the walls
function poolCells(){
  if(poolCache&&poolCache.s===S)return poolCache.set;
  const P=SKIN.pool,W=S.W,H=S.H,out=new Set();let r=(S.seed||1)*7919%2147483647||1;
  const rnd=()=>{r=(r*16807)%2147483647;return (r-1)/2147483646;};
  const open=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(S.g[y][x]===0)open.push(x+y*W);
  if(!open.length)return out;
  const n=P.blobs[0]+Math.floor(rnd()*(P.blobs[1]-P.blobs[0]+1));
  for(let i=0;i<n;i++){
    const size=P.size[0]+Math.floor(rnd()*(P.size[1]-P.size[0]+1)),start=open[Math.floor(rnd()*open.length)];
    const blob=[start];out.add(start);
    for(let tries=0;blob.length<size&&tries<size*12;tries++){
      const k=blob[Math.floor(rnd()*blob.length)],[dx,dy]=DIRS[Math.floor(rnd()*4)],x=k%W+dx,y=((k/W)|0)+dy,j=x+y*W;
      if(x>0&&y>0&&x<W-1&&y<H-1&&S.g[y][x]===0&&!out.has(j)){out.add(j);blob.push(j);}
    }
  }
  poolCache={s:S,set:out};
  return out;
}
function buildBg(){
  if(SKIN.duo)return buildDuoBg();
  if(SKIN.rows)return buildRowBg();
  bg=el('canvas');bg.width=S.W*T;bg.height=S.H*T;
  const b=bg.getContext('2d'),ts=IMG[SKIN.sheet],seed=S.seed||1;
  const tile=(c,r,x,y)=>b.drawImage(ts,c*T,r*T,T,T,x*T,y*T,T,T);
  // only use cells this area's sheet actually has art in (a new area may skip variants or decorations)
  const has=filledCells(SKIN.sheet),hasAll=list=>list.every(([c,r])=>has(c,r));
  const ground=(SKIN.groundTiles||GROUND).filter(g=>has(g[0],g[1]));
  // ground everywhere, so it shows through the gaps in the trees
  for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){const g=weighted(ground.length?ground:GROUND,hash(x,y,seed));tile(g[0],g[1],x,y);}
  if(SKIN.pool){ // Poolroom: see-through water over the floor in a few pools
    b.globalAlpha=SKIN.pool.alpha;
    for(const k of poolCells())tile(SKIN.pool.tile[0],SKIN.pool.tile[1],k%S.W,(k/S.W)|0);
    b.globalAlpha=1;
  }
  const tees=!!SKIN.tees,cat=tileCatalog(),byKey={};
  for(const t of cat)(byKey[t.key]=byKey[t.key]||[]).push([t.pos[0],t.pos[1],t.w]);
  const bigOK=!tees&&hasAll([[4,2],[5,2],[4,3],[5,3]]),tallOK=!tees&&hasAll([[7,2],[7,3]]);
  const sigs=[];
  for(let y=0;y<S.H;y++){sigs.push([]);for(let x=0;x<S.W;x++)sigs[y].push(S.g[y][x]===(SKIN.ground?0:1)?tileSig(x,y):null);}
  // big trees: only where a whole 2x2 (or 1x2) patch is solid forest
  const used=new Set(),deco=[];
  const solid=(x,y)=>x<S.W&&y<S.H&&sigs[y][x]&&sigs[y][x].key==='11111111'&&!used.has(x+','+y);
  for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){
    if(!solid(x,y))continue;
    const r=hash(x+101,y+57,seed);
    if(bigOK&&solid(x+1,y)&&solid(x,y+1)&&solid(x+1,y+1)&&r<0.5){
      [[0,0],[1,0],[0,1],[1,1]].forEach(([a,c])=>used.add((x+a)+','+(y+c)));deco.push([x,y,2]);
    } else if(tallOK&&solid(x,y+1)&&r<0.35){
      used.add(x+','+y);used.add(x+','+(y+1));deco.push([x,y,1]);
    }
  }
  for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){
    const sg=sigs[y][x];if(!sg||used.has(x+','+y))continue;
    if(!tees&&sg.clearing&&has(sg.clearing[0],sg.clearing[1])){tile(sg.clearing[0],sg.clearing[1],x,y);continue;}
    const opts=(byKey[sg.key]||[]).filter(t=>has(t[0],t[1]));
    if(!opts.length&&sg.key==='11111111'){tile(2,1,x,y);continue;}
    if(opts.length){const t=weighted(opts,hash(x+7,y+13,seed));tile(t[0],t[1],x,y);continue;}
    // no hand-drawn piece for this shape yet: stitch it from four matching quarters
    for(let qi=0;qi<4;qi++){
      const [qx,qy,ia,ib]=QUADS[qi],src=quadSource(qi,sg.c[ia],sg.c[ib],sg.d[qi],sg,has);
      if(src)b.drawImage(ts,src[0]*T+qx*8,src[1]*T+qy*8,8,8,x*T+qx*8,y*T+qy*8,8,8);
    }
  }
  for(const [x,y,size] of deco){
    if(size===2)b.drawImage(ts,4*T,2*T,2*T,2*T,x*T,y*T,2*T,2*T);
    else b.drawImage(ts,7*T,2*T,T,2*T,x*T,y*T,T,2*T);
  }
}

