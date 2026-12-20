const labels={career:['Competitie','Premier League','Carrièregoals','GB1'],season:['Competitie','Premier League','Goals 2026/27','season'],caps:['Land','Nederland','Interlands','caps'],minutes:['Land','Nederland','Speelminuten','caps'],topscnedxi:['Land','Nederland','Interlandgoals','topscnedxi'],bosch:['Club','FC Den Bosch','Goals','bosch'],topscere:['Competitie','Eredivisie','Goals','topscere'],topscec:['Competitie','Nederlandse clubs in Europa','Goals','topscec'],custom:['Eigen lijst','Zelf invoeren','Eigen statistiek','']}
const stats=['Wedstrijden','Goals','Assists','Gele kaarten','Tweede gele kaarten','Directe rode kaarten']
const unique=rows=>{let seen=new Map;return rows.map(([n,v,a])=>{n=n.trim().replace(/\s+/g,' ');let count=(seen.get(n)||0)+1;seen.set(n,count);return [n+(count>1?' ('+count+')':''),v,typeof a==='string'?a:'']})}
function totals(id,live){
let m=new Map(seed['base'+id].map(([pid,n,g])=>[pid,[n,g]]))
for(let [pid,n,g] of live){let old=m.get(pid);m.set(pid,[old?.[0]||n,(old?.[1]||0)+g])}
let a=[...m.values()].sort((a,b)=>b[1]-a[1]),seen=new Set(a.map(p=>norm(p[0])))
for(let row of [...seed['past'+id],...seed['now'+id]]){let n=norm(row[0]);if(row[4]===0&&n&&!seen.has(n)){a.push([row[0],0]);seen.add(n)}}
return a}
function project(k,rows){
if(k.startsWith('total'))return totals(k.slice(5),rows)
if(k==='topscere'||k==='topscec')return rows.map(r=>[r[0],r[4]])
if(k==='career')return rows.map(r=>[r[0],r[4]])
if(k==='bosch')return rows.map(r=>[r[0],r[2]])
if(k==='topscnedxi')return extendZeros(rows,categories.caps[1])
if(k==='minutes')return rows.map(r=>[r[0],r[2]])
if(k.includes(':'))return rows.filter(r=>r[+k.split(':')[1]]!=null).map(r=>[r[0],r[+k.split(':')[1]]])
return rows}
for(let [id,c] of Object.entries(catalog)){
if(!seed[id]||(c.league&&!['GB1','NL1'].includes(id)))continue
let choices=c.league?[[1,'Wedstrijden'],[2,'Speelminuten'],[4,'Goals']]:stats.map((s,i)=>[i+1,c.group==='Land'&&i===0?'Interlands':s])
for(let [col,title] of choices){
if((id==='3379'&&col<=2)||(id==='404'&&col===2)||(['NL1','GB1'].includes(id)&&col===4))continue
let k=id+':'+col;labels[k]=[c.group,c.name,title,id];categories[k]=[c.name+' · '+title,unique(project(k,seed[id])),title==='Speelminuten'?50000:col===1?500:col>=5?5:col>=3?35:100,'Transfermarkt',c.url]}}

categories.career[1]=unique(project('career',seed.GB1));players=categories.career[1]
for(let k of ['career','GB1:1','GB1:2']){categories[k][3]='Premier League';categories[k][4]='https://www.premierleague.com/en/stats/all-time'}
function extendZeros(target,all){const seen=new Set(target.map(p=>norm(p[0])));return [...target,...all.filter(p=>!seen.has(norm(p[0]))).map(p=>[p[0],0])]}
categories.topscnedxi[1]=extendZeros(categories.topscnedxi[1],categories.caps[1])
categories.bosch[1]=unique(seed['404'].map(r=>[r[0],r[2]]))
labels.bosch[3]='404'


for(let [id,name] of Object.entries({NL2:'Eerste Divisie',ES1:'LaLiga',IT1:'Serie A',L1:'Bundesliga',FR1:'Ligue 1',CL:'Champions League'})){
let total='total'+id
labels[total]=['Competitie',name,'Carrièregoals','live'+id]
categories[total]=[name+' · Carrièregoals',unique(totals(id,seed['live'+id])),100,'WorldFootball','']
for(let period of ['now','past']){
let group=period+id,when=period==='now'?'2026/27':(id==='NL2'?'2020/21–2025/26':'2012/13–2025/26')
for(let [col,title,goalHint] of [[1,'Wedstrijden',period==='now'?50:400],[2,'Speelminuten',period==='now'?5000:30000]]){
let k=group+':'+col;labels[k]=['Competitie',name,title+' · '+when,period==='now'?group:''];categories[k]=[name+' · '+title+' · '+when,unique(project(k,seed[group])),goalHint,period==='now'||id==='NL2'?'FotMob':'Wedstrijdarchief','']
}}
if(seed[id])for(let [col,title] of [[1,'Wedstrijden'],[2,'Speelminuten']]){let k=id+':'+col;labels[k]=['Competitie',name,title+' · top 150 doelpuntenmakers',id];categories[k]=[name+' · '+title+' · top 150 doelpuntenmakers',unique(project(k,seed[id])),col===2?50000:250,'Transfermarkt','']}
}
for(let [k,id] of [['topscere','NL1'],['topscec','EC']]){labels[k][3]=id;categories[k][1]=unique(project(k,seed[id]))}
for(let k of ['NL1:1','NL1:2'])categories[k][3]='Voetbalstats'
delete labels.season
labels.topscere[2]=labels.topscec[2]='Carrièregoals'
categories.topscere[0]='Eredivisie · Carrièregoals'
categories.topscec[0]='Nederlandse clubs in Europa · Carrièregoals'
const keys=Object.keys(labels)
const fill=(node,items,val)=>{node.replaceChildren();for(let [v,t] of items)node.add(new Option(t,v));if(items.some(a=>a[0]===val))node.value=val}
function filterNames(wanted){
const list=[...new Set(keys.filter(k=>labels[k][0]===kind.value&&norm(labels[k][1]).includes(norm(searchTeam.value))).map(k=>labels[k][1]))].sort((a,b)=>a.localeCompare(b,'nl'))
fill(entity,list.map(n=>[n,n]),wanted);entity.disabled=!list.length;filterStats()}
function filterStats(preferred){
const choices=keys.filter(k=>labels[k][0]===kind.value&&labels[k][1]===entity.value)
fill(mode,choices.map(k=>[k,labels[k][2]]),preferred);mode.disabled=!choices.length;info()}
function info(){
let k=mode.value;submitGame.disabled=!k;customBox.hidden=k!=='custom';if(!k){details.textContent='Geen resultaat. Probeer een andere naam of kies Eigen lijst.';return}
goal.value=categories[k][2];details.textContent=k==='custom'?'Plak je eigen namen en aantallen.':categories[k][1].length.toLocaleString('nl-NL')+' spelers'+(k==='totalNL2'?' · Vóór 1996/97 ontbreken nog clubgegevens.':k==='totalFR1'?' · Vóór 1948/49 ontbreken nog seizoenen.':k==='totalCL'?' · Vanaf 1992/93, zonder voorrondes.':'')
}
kind.onchange=()=>{searchTeam.value='';searchTeam.hidden=kind.value==='Eigen lijst';filterNames()}
searchTeam.oninput=()=>filterNames()
entity.onchange=()=>filterStats()
mode.onchange=info
categories['GB1:2'][0]='Premier League · Geregistreerde minuten';labels['GB1:2'][2]='Geregistreerde minuten';
let stamp='',pending=0
async function sync(k){
let token=++pending,id=labels[k][3];stamp=id?'Basislijst 19-12-2026':''
if(!id || !LIVE_STATS)return
let data,failed=false
try{data=JSON.parse(localStorage.getItem('vd5-'+id))}catch{}
try{const r=await fetch('/stats/'+id,{cache:'no-store',signal:AbortSignal.timeout(100000)});if(!r.ok)throw Error();let result=await r.json();if(!result.rows?.length)throw Error();data=result;failed=!!data.stale;try{localStorage.setItem('vd5-'+id,JSON.stringify(data))}catch{}}catch{failed=true}
if(token!==pending||k!==key)return
if(data?.rows?.length&&data.rows.length>=(id.startsWith('live')?Math.floor(seed[id].length*.9):(seed[id]?.length||1))){categories[k][1]=unique(project(k,data.rows));stamp=(failed?'Laatst beschikbaar ':'Opgehaald ')+new Date(data.at).toLocaleString('nl-NL',{dateStyle:'short',timeStyle:'short'})}
if(failed)stamp+=' · Bron tijdelijk niet bereikbaar'
if(!log.length&&!done){players=categories[k][1];draw();if(query.value)query.oninput()}else stamp=roundStamp
}
let roundStamp=''
function updateGame(){if(key==='custom'||key==='top1000')return;roundStamp=stamp;sync(key)}
setInterval(()=>{if(!log.length&&!done&&!document.hidden)updateGame()},3600000)
