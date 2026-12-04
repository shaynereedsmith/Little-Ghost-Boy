// The stats dashboard at /admin: enter the ADMIN_KEY once (remembered in this browser), then it reads /admin/zones.
export const ADMIN_PAGE=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Little Ghost Boy Stats</title>
<style>
:root{--surface:#ffffff;--page:#f4f2f8;--ink:#191919;--ink-2:#666666;--grid:#e4e2ea;--bar:#257de0;--bar-hi:#1b64be;--warn:#c2410c;--border:#dcd8e4}
@media (prefers-color-scheme:dark){:root{--surface:#191919;--page:#111014;--ink:#efefef;--ink-2:#9c9c9c;--grid:#2c2b31;--bar:#338ced;--bar-hi:#6aabf1;--warn:#f59e6b;--border:#2f2d36}}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--ink);font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:980px;margin:0 auto;padding:20px 16px 48px}
h1{font-size:22px;margin:0 0 4px}
.sub{color:var(--ink-2);margin:0 0 18px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:16px;margin:0 0 16px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:0 0 16px}
.tile{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 16px}
.tile b{display:block;font-size:28px;line-height:1.1;font-variant-numeric:tabular-nums}
.tile span{color:var(--ink-2);font-size:13px}
h2{font-size:16px;margin:0 0 2px}
.note{color:var(--ink-2);font-size:13px;margin:0 0 10px}
.scroll{overflow-x:auto}
svg{display:block}
svg text{fill:var(--ink-2);font-size:11px;font-variant-numeric:tabular-nums}
.gl{stroke:var(--grid);stroke-width:1}
.bar{fill:var(--bar)}
.bar:hover,.bar.on{fill:var(--bar-hi)}
.hit{fill:transparent;cursor:default}
#tip{position:fixed;pointer-events:none;background:var(--surface);color:var(--ink);border:1px solid var(--border);border-radius:8px;
  padding:6px 9px;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.15);display:none;white-space:nowrap}
#tip b{display:block}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:right;padding:6px 8px;border-bottom:1px solid var(--grid)}
th:first-child,td:first-child{text-align:left}
th{color:var(--ink-2);font-weight:600;font-size:13px}
.flag{color:var(--warn);font-weight:600}
form{display:flex;gap:8px;flex-wrap:wrap}
input{flex:1;min-width:200px;padding:9px 11px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit}
button{padding:9px 14px;border:0;border-radius:8px;background:var(--bar);color:#fff;font:inherit;font-weight:600;cursor:pointer}
button.ghost{background:transparent;color:var(--ink-2);border:1px solid var(--border)}
.row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
#err{color:var(--warn)}
</style></head><body><main>
<div class="row"><div><h1>Little Ghost Boy Stats</h1><p class="sub">The daily sparks board, and anonymous clears per zone from every player.</p></div>
<button class="ghost" id="out" hidden>Forget key</button></div>
<div class="card" id="login"><form id="f"><input id="k" type="password" placeholder="ADMIN_KEY" autocomplete="current-password"><button>Open</button></form><p id="err"></p></div>
<div id="dash" hidden>
  <div class="tiles" id="tiles"></div>
  <h2 style="margin:22px 0 8px">Daily sparks board</h2>
  <div class="tiles" id="btiles"></div>
  <div class="card"><h2>Today’s top 10</h2><div id="btop"></div></div>
  <div class="card"><h2>Reported names</h2><p class="note">A reported name shows as “Ghost 1A2B” on the board until you keep it or change it.</p><div id="flagged"></div></div>
  <div class="card"><h2>Newest names</h2><p class="note">The latest 100 players, to catch a bad name before anyone reports it.</p><div id="recent"></div></div>
  <h2 style="margin:22px 0 8px">Zones</h2>
  <div class="card"><h2>Clears per zone</h2><p class="note">How many clears each zone has had. A steep drop shows where players stop.</p><div class="scroll" id="c1"></div></div>
  <div class="card"><h2>Cleared without getting caught</h2><p class="note">% of clears with no catches. Low bars mark the hardest zones.</p><div class="scroll" id="c2"></div></div>
  <div class="card"><h2>Moves per spark</h2><p class="note">Median moves per spark collected. 1.0 would be a perfect path; higher means more backtracking and waiting.</p><div class="scroll" id="c3"></div></div>
  <div class="card"><h2>Every zone</h2><p class="note">Zones with at least 10 clears where under half are clean are marked. Zones with only a few clears jump around a lot.</p><div class="scroll"><table id="t"></table></div></div>
</div>
<div id="tip"></div>
</main><script>
const $=id=>document.getElementById(id),tip=$('tip');
const lab=z=>(Math.floor((z-1)/10)+1)+'-'+((z-1)%10+1);
let key='';try{key=localStorage.getItem('lgb-admin')||'';}catch(e){}
async function load(){
  $('err').textContent='';
  const r=await fetch('/admin/zones',{headers:{Authorization:'Admin '+key}});
  if(r.status===401){$('err').textContent='That key didn’t work.';$('login').hidden=false;$('dash').hidden=true;return;}
  const rows=await r.json();
  try{localStorage.setItem('lgb-admin',key);}catch(e){}
  $('login').hidden=true;$('dash').hidden=false;$('out').hidden=false;
  draw(rows);
  loadBoard();
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function call(path,body){
  const r=await fetch(path,{method:body?'POST':'GET',headers:{Authorization:'Admin '+key,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  return r.json();
}
function nameRow(p,flag){
  return '<div class="row" style="border-bottom:1px solid var(--grid);padding:7px 0" data-id="'+p.id+'"><span>'+esc(p.name)+(p.flagged?' <span class="flag">hidden</span>':'')+
    (flag?' <span class="note">'+p.reports+' report'+(p.reports===1?'':'s')+'</span>':'')+'</span><span style="display:flex;gap:6px">'+
    (flag?'<button data-act="keep">Keep</button>':'')+'<button class="ghost" data-act="random">Random name</button><button class="ghost" data-act="rename">Rename</button></span></div>';
}
async function loadBoard(){
  const b=await call('/admin/board');if(!b||b.error)return;
  $('btiles').innerHTML=[[b.playersToday,'played today'],[b.playersYesterday,'played yesterday'],[b.playersTotal,'players ever'],[b.flagged.length,'names to review']]
    .map(([v,l])=>'<div class="tile"><b>'+v+'</b><span>'+l+'</span></div>').join('');
  $('btop').innerHTML=b.top.length?'<table><tr><th>Place</th><th>Name</th><th>Sparks</th></tr>'+b.top.map((r,i)=>'<tr><td>'+(i+1)+'</td><td style="text-align:left">'+esc(r.name)+'</td><td>'+r.w.toLocaleString()+'</td></tr>').join('')+'</table>'
    :'<p class="note">Nobody has collected a spark today yet.</p>';
  $('flagged').innerHTML=b.flagged.length?b.flagged.map(p=>nameRow(p,true)).join(''):'<p class="note">Nothing to review.</p>';
  $('recent').innerHTML=b.recent.length?b.recent.map(p=>nameRow(p,false)).join(''):'<p class="note">No players yet.</p>';
}
document.addEventListener('click',async e=>{
  const btn=e.target.closest('button[data-act]');if(!btn)return;
  const id=btn.closest('[data-id]').dataset.id,act=btn.dataset.act;
  if(act==='keep')await call('/admin/name',{id,clear:true});
  if(act==='random')await call('/admin/name',{id});
  if(act==='rename'){const n=prompt('New name (3-16 letters, numbers and spaces):');if(!n)return;await call('/admin/name',{id,name:n});}
  loadBoard();
});
$('f').onsubmit=e=>{e.preventDefault();key=$('k').value.trim();if(key)load();};
$('out').onclick=()=>{try{localStorage.removeItem('lgb-admin');}catch(e){}location.reload();};
if(key)load();

function tiles(rows){
  const total=rows.reduce((a,r)=>a+r.clears,0),clean=rows.reduce((a,r)=>a+Math.round(r.clears*r.cleanPct/100),0);
  const furthest=rows.length?lab(rows[rows.length-1].zone):'–';
  $('tiles').innerHTML=[[total.toLocaleString(),'clears'],[rows.length,'zones played'],[total?Math.round(100*clean/total)+'%':'–','cleared without getting caught'],[furthest,'furthest zone cleared']]
    .map(([v,l])=>'<div class="tile"><b>'+v+'</b><span>'+l+'</span></div>').join('');
}
function chart(el,rows,val,fmt,max){
  if(!rows.length){$(el).innerHTML='<p class="note">No clears yet.</p>';return;}
  const n=rows.length,bw=Math.max(8,Math.min(28,Math.floor(900/n)-2)),gap=2,H=180,top=10,left=42,bottom=22;
  const W=left+n*(bw+gap)+4;
  const vmax=max||Math.max(1,...rows.map(val));
  const nice=v=>{const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;return (m<=1?1:m<=2?2:m<=5?5:10)*p;};
  const ymax=max||nice(vmax),y=v=>top+(H-top-bottom)*(1-v/ymax);
  let s='<svg width="'+W+'" height="'+H+'" role="img">';
  const ticks=ymax<=6&&Number.isInteger(ymax)?ymax:4;
  for(let i=0;i<=ticks;i++){const v=ymax*i/ticks,yy=y(v);s+='<line class="gl" x1="'+left+'" x2="'+W+'" y1="'+yy+'" y2="'+yy+'"/><text x="'+(left-6)+'" y="'+(yy+4)+'" text-anchor="end">'+fmt(v,true)+'</text>';}
  const every=Math.ceil(n/(W/40));
  rows.forEach((r,i)=>{
    const v=val(r),x=left+i*(bw+gap),yy=y(Math.max(0,v)),h=Math.max(0,y(0)-yy),rad=Math.min(4,bw/2,h);
    if(v!=null&&h>0)s+='<path class="bar" data-i="'+i+'" d="M'+x+','+(yy+h)+'V'+(yy+rad)+'q0,-'+rad+' '+rad+',-'+rad+'H'+(x+bw-rad)+'q'+rad+',0 '+rad+','+rad+'V'+(yy+h)+'Z"/>';
    s+='<rect class="hit" data-i="'+i+'" x="'+(x-gap/2)+'" y="'+top+'" width="'+(bw+gap)+'" height="'+(H-top-bottom)+'"/>';
    if(i%every===0)s+='<text x="'+(x+bw/2)+'" y="'+(H-6)+'" text-anchor="middle">'+lab(r.zone)+'</text>';
  });
  s+='</svg>';$(el).innerHTML=s;
  const svg=$(el).querySelector('svg');
  svg.addEventListener('mousemove',e=>{
    const t=e.target.closest('[data-i]');svg.querySelectorAll('.bar.on').forEach(b=>b.classList.remove('on'));
    if(!t){tip.style.display='none';return;}
    const i=+t.dataset.i,r=rows[i],b=svg.querySelector('.bar[data-i="'+i+'"]');if(b)b.classList.add('on');
    tip.innerHTML='<b>Zone '+lab(r.zone)+'</b>'+fmt(val(r))+' · '+r.clears+' clear'+(r.clears===1?'':'s');
    tip.style.display='block';tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,e.clientX+12)+'px';tip.style.top=(e.clientY-tip.offsetHeight-10)+'px';
  });
  svg.addEventListener('mouseleave',()=>{tip.style.display='none';svg.querySelectorAll('.bar.on').forEach(b=>b.classList.remove('on'));});
}
function draw(rows){
  tiles(rows);
  chart('c1',rows,r=>r.clears,(v,ax)=>ax?Math.round(v):v+' clears');
  chart('c2',rows,r=>r.cleanPct,(v,ax)=>Math.round(v)+'%'+(ax?'':' clean'),100);
  chart('c3',rows,r=>r.medianMovesPerSpark,(v,ax)=>ax?v.toFixed(0):v==null?'–':v.toFixed(1)+' moves per spark',Math.max(2,Math.ceil(Math.max(...rows.map(r=>r.medianMovesPerSpark||0)))));
  $('t').innerHTML='<tr><th>Zone</th><th>Clears</th><th>Clean</th><th>No skills</th><th>Moves per spark</th></tr>'+
    rows.map(r=>'<tr><td>'+lab(r.zone)+'</td><td>'+r.clears+'</td><td'+(r.cleanPct<50&&r.clears>=10?' class="flag"':'')+'>'+r.cleanPct+'%</td><td>'+r.noSkillPct+'%</td><td>'+(r.medianMovesPerSpark??'–')+'</td></tr>').join('');
}
</script></body></html>`;
