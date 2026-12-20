const original={caps:'caps',minutes:'caps',topscnedxi:'topscnedxi',topscere:'topscere',topscec:'topscec',bosch:'bosch',season:'season',career:'GB1'}
const sourceUrl=id=>catalog[id]?.url||(id==='bosch'?'https://www.transfermarkt.nl/fc-den-bosch/topTorschuetzen/verein/404':id==='season'?'https://fantasy.premierleague.com/api/bootstrap-static/':'https://www.voetbalstats.nl/'+id+'.php')
async function read(url){const r=await fetch(url,{signal:AbortSignal.timeout(8500)});if(!r.ok)throw Error('HTTP '+r.status);return r.text()}
async function fresh(id){
if(id.startsWith('live')){let rows=extractWF(await read(baseWF+'/competition/'+leagues[id.slice(4)]+'/statistics-goals/'));if(rows.length<100)throw Error('Geen doelpuntenlijst');return rows}
if(id==='NL1'||id==='EC')return dutch(await read('https://www.voetbalstats.nl/'+(id==='EC'?'alfaec':'alfaere')+'.php'),id==='EC')
if(id.startsWith('now'))return seasonFM(id.slice(3),current[id.slice(3)])
const url=sourceUrl(id)
if(id==='GB1')return premier()
if(catalog[id]||id==='bosch'){
let rows=[],last=1
for(let i=1;i<=last;i++){
const html=await read(url+(i===1?'':'/page/'+i))
if(i===1)last=Number(html.match(/icon-last-page[^]+?pagina (\d+)/)?.[1]||1)
const page=id==='bosch'?parse(html,true):unpack(html,catalog[id].league)
if(!page.length||page[0][0]===rows[0]?.[0])throw Error('Onvolledige pagina')
rows.push(...page)
if(id==='bosch'&&!html.includes('/404/page/'+(i+1)+'"'))break}
if(rows.length<(id==='bosch'?389:50)||new Set(rows.map(r=>r[0])).size<rows.length*.9)throw Error('Controle mislukt')
return rows}
if(id==='season'){let d=JSON.parse(await read(url));if(!d.events[0].deadline_time.startsWith('2026')||d.elements.length<500)throw Error('Seizoen');return d.elements.map(x=>[x.first_name+' '+x.second_name,x.goals_scored,x.web_name])}
const rows=parse(await read(url));if(rows.length<({caps:800,topscnedxi:300,topscere:4500,topscec:900})[id])throw Error('Te weinig spelers');return rows}
const jobs=new Map()
async function update(id,env){
if(!jobs.has(id))jobs.set(id,(async()=>{let data={rows:await fresh(id),at:Date.now()};await storeCache.put('full5/'+id,JSON.stringify(data));return data})().finally(()=>jobs.delete(id)))
return jobs.get(id)}
export default {async fetch(req,env){
let path=new URL(req.url).pathname
if(path==='/')return new Response(PAGE,{headers:{'content-type':'text/html;charset=utf-8','Cache-Control':'no-store'}})
let id=path.split('/')[2]
if(path!=='/stats/'+id||!(id==='EC'||(id.startsWith('live')&&Object.hasOwn(leagues,id.slice(4)))||(id.startsWith('now')&&Object.hasOwn(current,id.slice(3)))||Object.hasOwn(catalog,id)||Object.values(original).includes(id)))return new Response('Onbekend',{status:404})
let old
try{old=await (await storeCache.get('full5/'+id))?.json()
if(old&&Date.now()-old.at<3600000)return Response.json(old)
return Response.json(await update(id,env),{headers:{'Cache-Control':'no-store'}})
}catch{return Response.json(old?{...old,stale:true}:{stale:true},{status:old?200:503})}
}}
const storeCache={async put(k,s){try{await caches.default.put(new Request('https://cache.voetbaldarts.invalid/'+k),new Response(s,{headers:{'Cache-Control':'public,max-age=604800'}}))}catch{}},async get(k){try{return await caches.default.match(new Request('https://cache.voetbaldarts.invalid/'+k))}catch{return null}}}

