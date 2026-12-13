const CORS={'Access-Control-Allow-Origin':'https://charlie30603.github.io','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
const seed={codes:[{c:'A4B8V3',n:'Charlie（版主）',note:'版主的邀請碼。用了歡迎回贈你的碼，讓交換繼續下去。',status:'available',t:0,copies:0,reports:0,owner:true}],events:['Charlie（版主）貼上了 A4B8V3'],done:0};
async function load(env){const raw=await env.BOARD.get('board');if(!raw){await env.BOARD.put('board',JSON.stringify(seed));return structuredClone(seed)}return JSON.parse(raw)}
async function save(env,b){b.events=b.events.slice(0,50);await env.BOARD.put('board',JSON.stringify(b))}
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...CORS}})}
function stats(b){return{available:b.codes.filter(x=>x.status==='available').length,done:b.done||0,thanks:b.codes.reduce((s,x)=>s+(x.t||0),0),invalid:b.codes.filter(x=>x.status==='invalid').length}}
export default{async fetch(req,env){
 if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
 const url=new URL(req.url);const path=url.pathname;
 const b=await load(env);
 if(req.method==='GET'&&(path==='/board'||path==='/'))return json({codes:b.codes,events:b.events.slice(0,12),stats:stats(b)});
 if(req.method==='POST'&&path==='/codes'){
   const body=await req.json().catch(()=>({}));
   const c=String(body.code||body.c||'').replace(/[\s-]/g,'').toUpperCase();
   if(!/^[A-Z0-9]{4,16}$/.test(c))return json({error:'邀請碼要是 4–16 碼英數'},400);
   if(b.codes.some(x=>x.c===c))return json({error:'這組碼已經在牆上了'},409);
   const n=String(body.nick||body.n||'').trim().slice(0,30)||'匿名交換者';
   const item={c,n,note:String(body.note||'').trim().slice(0,200),status:'available',t:0,copies:0,reports:0};
   b.codes.unshift(item);b.events.unshift(n+' 貼上了 '+c);await save(env,b);
   return json({ok:true,code:item,codes:b.codes,events:b.events.slice(0,12),stats:stats(b)},201);
 }
 const m=path.match(/^\/codes\/([A-Za-z0-9]+)\/(thank|copy|use|report|status)$/);
 if(req.method==='POST'&&m){
   const code=m[1].toUpperCase(),action=m[2];
   const x=b.codes.find(v=>v.c===code);
   if(!x)return json({error:'找不到這組碼'},404);
   if(action==='thank'){x.t=(x.t||0)+1;b.events.unshift('有人感謝了 '+code)}
   if(action==='copy'){x.copies=(x.copies||0)+1}
   if(action==='use'){if(x.status!=='used'){x.status='used';b.done=(b.done||0)+1;b.events.unshift('有人用了 '+code+'，完成交換')}}
   if(action==='report'){x.reports=(x.reports||0)+1;if(x.reports>=3&&x.status!=='invalid'){x.status='invalid';b.events.unshift(code+' 回報滿 3 次，已下架')}else b.events.unshift('有人回報 '+code+' 失效（'+x.reports+'/3）')}
   if(action==='status'){const body=await req.json().catch(()=>({}));x.status=body.status&&['available','used','invalid'].includes(body.status)?body.status:(x.status==='available'?'used':'available');b.events.unshift(code+' 狀態改為 '+x.status)}
   await save(env,b);
   return json({ok:true,code:x,codes:b.codes,events:b.events.slice(0,12),stats:stats(b)});
 }
 return json({error:'not found'},404);
}};
