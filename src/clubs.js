// ! marks a completed playing career. Keep coaching and international roles separate.
const clubSnapshot=/*DATA_clubs*/null
const clubCache=new Map()
function readClubProfile(html){
  const fragment=document.createElement('template')
  fragment.innerHTML=html
  const root=fragment.content
  root.querySelectorAll('sup,style,script').forEach(el=>el.remove())
  let senior=false,total=false,last='',active='',current=''
  for(const row of root.querySelectorAll('table.infobox tr')){
    const [label,team]=Array.from(row.cells,c=>c.textContent.trim().replace(/\s+/g,' '))
    if(/^Current team$/i.test(label))current=team
    if(/^Senior career/i.test(label)){senior=true;continue}
    if(!senior)continue
    if(/^Total/i.test(label)){total=true;break}
    if(/career|management|medal|international|^\*/i.test(label))break
    if(!/^\d{4}/.test(label)||!team)continue
    last=team.replace(/^→\s*/,'').replace(/\s*\(loan\)$/i,'')
    if(/[–—-]$/.test(label))active=last
  }
  if(!last)return null
  const lead=Array.from(root.querySelectorAll('p')).find(p=>p.textContent.trim().length>40)?.textContent||''
  const retired=/\b(former|retired)\b.{0,80}\b(footballer|football player|soccer player)\b|\bwas an? .{0,80}(footballer|soccer player)\b/i.test(lead)
  if(total||retired)return '!'+last
  if(active&&current&&!/coach|manager|director/i.test(current))return current.replace(/\s*\(on loan.*$/i,'')
  if(active===last)return active
  if(/free agent|without a club/i.test(lead))return 'Clubloos'
  return null
}
async function fetchClub(name){
  const title=encodeURIComponent(name.replace('Johan Cruijff','Johan Cruyff').replaceAll(' ','_'))
  const res=await fetch('https://en.wikipedia.org/api/rest_v1/page/html/'+title,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)})
  if(!res.ok)return null
  const reader=res.body.getReader(),decoder=new TextDecoder()
  let html=''
  try{
    while(html.length<240000&&!html.includes('</section>')){
      const part=await reader.read()
      if(part.done)break
      html+=decoder.decode(part.value,{stream:true})
    }
  }finally{reader.cancel().catch(()=>{})}
  return readClubProfile(html.split('</section>')[0])
}
function setClubLabel(el,value){
  const retired=value?.startsWith('!')
  el.textContent=retired?'Laatste club · '+value.slice(1):value||'Club onbekend'
  el.classList.toggle('retired',!!retired)
}
const visibleClubs=new Set()
let loadingClubs=false
async function processClubs(){
  if(loadingClubs)return
  loadingClubs=true
  try{
    await new Promise(resolve=>setTimeout(resolve,300))
    while(visibleClubs.size){
      const el=Array.from(visibleClubs).find(line=>line.textContent==='Club onbekend')||visibleClubs.values().next().value
      visibleClubs.delete(el)
      if(!el.isConnected)continue
      const name=el.dataset.footballer
      if(!clubCache.has(name)){
        let value=null
        try{value=await fetchClub(name)}catch{}
        if(value)clubCache.set(name,value)
        if(el.isConnected&&value)setClubLabel(el,value)
        await new Promise(resolve=>setTimeout(resolve,500))
      }else if(clubCache.get(name))setClubLabel(el,clubCache.get(name))
    }
  }finally{loadingClubs=false}
}
const clubObserver=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)visibleClubs.add(target)
    else visibleClubs.delete(target)
  }
  if(visibleClubs.size)processClubs()
})
function linkClubs(container){
  if(key==='custom'||!container.querySelectorAll)return
  for(const el of container.querySelectorAll('.clubLine:not([data-linked])')){
    el.dataset.linked='1'
    const name=el.dataset.footballer,id=norm(name)
    const fallback=Object.hasOwn(clubSnapshot,id)?clubSnapshot[id]:null
    setClubLabel(el,clubCache.get(name)||fallback)
    if(!clubCache.has(name)&&!fallback?.startsWith('!')&&!/\(\d+\)$/.test(name))clubObserver?.observe(el)
  }
}
function clubMarkup(name){
  return key==='custom'?'':'<small class="clubLine" data-footballer="'+esc(name).replaceAll('"','&quot;')+'"></small>'
}
