/* (The daily sparks board's endpoints are listed in board.js.)
   Little Ghost Boy API: anonymous "how you did compared to other players" numbers.
   No players, ids or names: each clear adds to running tallies per zone, and the reply compares this clear
   with the clears before it.

   POST /v1/clear  {z, moves, sparks, caught, skills}  -> {n, movesPct, cleanPct, noSkillPct}
        movesPct:   % of clears of this zone that took more moves per spark than this one (higher is better)
        cleanPct:   % of clears of this zone without getting caught
        noSkillPct: % of clears of this zone without using a skill
        Each is null until the zone has MIN_CLEARS clears.
        next:       {z, n, cleanPct, noSkillPct, medMPS (median moves per spark)} for the zone after this one, or null under MIN_CLEARS
   GET  /admin        the stats dashboard (asks for the ADMIN_KEY)
   GET  /admin/zones  (Authorization: Admin <ADMIN_KEY>)  -> per zone: clears, clean %, no-skill %, median moves per spark

   Tables (created on first use):
     zones(zone, plays, clean, noskill)        one row per zone
     moves(zone, bucket, n)                    clears per zone by moves per spark, in tenths (10 = 1.0 moves a spark)
   Each clear costs 1 request and 2 row writes. */
import {ADMIN_PAGE} from './admin-page.js';
import {board,BOARD_SCHEMA,BOARD_MIGRATIONS} from './board.js';
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization'};
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json',...CORS}});
const SCHEMA=[
  'CREATE TABLE IF NOT EXISTS zones (zone INTEGER PRIMARY KEY, plays INTEGER NOT NULL DEFAULT 0, clean INTEGER NOT NULL DEFAULT 0, noskill INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS moves (zone INTEGER NOT NULL, bucket INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (zone, bucket))',
  ...BOARD_SCHEMA
];
let ready=false;
async function setup(db){
  if(ready)return;
  await db.batch(SCHEMA.map(s=>db.prepare(s)));
  // columns added after launch: each runs once; afterwards it fails with "duplicate column", which is fine
  for(const m of BOARD_MIGRATIONS){try{await db.prepare(m).run();}catch(e){if(!/duplicate column/i.test(String(e&&e.message)))throw e;}}
  ready=true;
}
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const pct=(a,b)=>Math.round(100*a/b);

async function clear(req,env){
  let b;try{b=await req.json();}catch(e){return json({error:'bad json'},400);}
  const {z,moves,sparks,caught,skills}=b||{};
  // sanity checks: a clear needs about one move per spark at least, and nobody wanders forever
  if(!int(z,1,100000)||!int(sparks,5,1000)||!int(moves,sparks-1,sparks*30)||!int(skills,0,100)||!(caught===0||caught===1))
    return json({error:'bad clear'},400);
  const zone=Math.min(z,1000),bucket=Math.min(300,Math.round(10*moves/sparks)),db=env.DB;
  await setup(db);
  // read the tallies before this clear, then add it
  const [zr,mr,nr,nm]=await db.batch([
    db.prepare('SELECT plays, clean, noskill FROM zones WHERE zone=?').bind(zone),
    db.prepare('SELECT bucket, n FROM moves WHERE zone=?').bind(zone),
    db.prepare('SELECT plays, clean, noskill FROM zones WHERE zone=?').bind(zone+1),
    db.prepare('SELECT bucket, n FROM moves WHERE zone=? ORDER BY bucket').bind(zone+1)
  ]);
  await db.batch([
    db.prepare('INSERT INTO zones (zone, plays, clean, noskill) VALUES (?, 1, ?, ?) ON CONFLICT(zone) DO UPDATE SET plays=plays+1, clean=clean+excluded.clean, noskill=noskill+excluded.noskill')
      .bind(zone,caught?0:1,skills?0:1),
    db.prepare('INSERT INTO moves (zone, bucket, n) VALUES (?, ?, 1) ON CONFLICT(zone, bucket) DO UPDATE SET n=n+1').bind(zone,bucket)
  ]);
  const t=zr.results[0]||{plays:0,clean:0,noskill:0},min=+env.MIN_CLEARS||20;
  // the zone the player is about to enter, for the line on its "Entering" card (null until it has enough clears)
  let medMPS=null;{const tot=nm.results.reduce((a,r)=>a+r.n,0);let c=0;for(const r of nm.results){c+=r.n;if(c>=tot/2){medMPS=r.bucket/10;break;}}}
  const nt=nr.results[0],next=nt&&nt.plays>=min?{z:zone+1,n:nt.plays,cleanPct:pct(nt.clean,nt.plays),noSkillPct:pct(nt.noskill,nt.plays),medMPS}:null;
  if(t.plays<min)return json({n:t.plays,movesPct:null,cleanPct:null,noSkillPct:null,next});
  let worse=0,same=0,all=0;
  for(const r of mr.results){all+=r.n;if(r.bucket>bucket)worse+=r.n;else if(r.bucket===bucket)same+=r.n;}
  return json({n:t.plays,movesPct:all?pct(worse+same/2,all):null,cleanPct:pct(t.clean,t.plays),noSkillPct:pct(t.noskill,t.plays),next});
}

async function adminZones(req,env){
  if(!env.ADMIN_KEY||req.headers.get('Authorization')!=='Admin '+env.ADMIN_KEY)return json({error:'no'},401);
  const db=env.DB;await setup(db);
  const [zr,mr]=await db.batch([db.prepare('SELECT * FROM zones ORDER BY zone'),db.prepare('SELECT * FROM moves ORDER BY zone, bucket')]);
  const med={};const by={};
  for(const r of mr.results)(by[r.zone]=by[r.zone]||[]).push(r);
  for(const [z,rows] of Object.entries(by)){
    const tot=rows.reduce((a,r)=>a+r.n,0);let c=0;
    for(const r of rows){c+=r.n;if(c>=tot/2){med[z]=r.bucket/10;break;}}
  }
  return json(zr.results.map(r=>({zone:r.zone,clears:r.plays,cleanPct:pct(r.clean,r.plays),noSkillPct:pct(r.noskill,r.plays),medianMovesPerSpark:med[r.zone]??null})));
}

export default {
  async fetch(req,env){
    if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
    const {pathname}=new URL(req.url);
    try{
      if(pathname==='/v1/clear'&&req.method==='POST')return await clear(req,env);
      // the daily sparks board (board.js); it answers its own paths and returns null for the rest
      await setup(env.DB);const b=await board(req,env,pathname,json);if(b)return b;
      if(pathname==='/admin/zones'&&req.method==='GET')return await adminZones(req,env);
      if(pathname==='/admin'||pathname==='/admin/')return new Response(ADMIN_PAGE,{headers:{'Content-Type':'text/html; charset=utf-8'}});
      if(pathname==='/')return json({ok:true,name:'little-ghost-boy-api'});
      return json({error:'not found'},404);
    }catch(e){return json({error:'server'},500);}
  }
};
