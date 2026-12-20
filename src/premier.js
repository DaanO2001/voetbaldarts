async function premier(){
const rows=new Map()
async function series(stat){
async function part(page){const url='https://footballapi.pulselive.com/football/stats/ranked/players/'+stat+'?comps=1&page='+page+'&pageSize=1000&compCodeForActivePlayer=EN_PR'
const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Feed');return (await r.json()).stats}
const first=await part(0),out=first.content
for(let page=1;page<first.pageInfo.numPages;page++)out.push(...(await part(page)).content)
if(out.length!==first.pageInfo.numEntries||out.length<2000)throw Error('Onvolledig')
return out}
const [apps,goals,minutes]=await Promise.all(['appearances','goals','mins_played'].map(series))
for(let p of apps)rows.set(p.owner.id,[p.owner.name.display,p.value,null,0,0])
for(let p of goals)if(rows.has(p.owner.id))rows.get(p.owner.id)[4]=p.value
for(let p of minutes)if(rows.has(p.owner.id))rows.get(p.owner.id)[2]=p.value
return [...rows.values()]}
