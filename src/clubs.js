// ! marks a completed playing career. Keep coaching and international roles separate.
const clubSnapshot=/*DATA_clubs*/null
const {crests,roles}=/*DATA_badges*/null
const rankLogos=/*DATA_rankLogos*/null
function rankName(player){
  return player[0].split(' ('+player[3]+')')[0]
}
function rankCrests(player){
  const group=document.createElement('span')
  group.className='rankCrests'
  for(const name of player[3].split(', ')){
    const circle=document.createElement('span')
    circle.className='clubCrest'
    const img=document.createElement('img')
    img.alt=name
    img.loading='lazy'
    img.referrerPolicy='no-referrer'
    img.onerror=()=>circle.remove()
    img.src='https://eredivisie.b-cdn.net/top1000/images/clubs/'+rankLogos[name]+'.png?v=3'
    circle.append(img)
    group.append(circle)
  }
  return group
}
function rankTile(button,player,usedAlready){
  const label=document.createElement('span')
  label.className='playerLabel'
  label.textContent=rankName(player)+(usedAlready?' · al ingezet':'')
  label.append(rankCrests(player))
  const tag=document.createElement('span')
  tag.className='positionTag '+player[4]
  tag.textContent=player[4]
  tag.setAttribute('aria-label',roleTitles[player[4]])
  button.append(portrait(rankName(player)),label,tag)
}
const roleTitles={KEE:'Keeper',VER:'Verdediger',MID:'Middenvelder',AAN:'Aanvaller'}
function positionCode(text){
  const first=text.toLowerCase().split(/[,;/]|\band\b/)[0]
  if(/goalkeeper/.test(first))return 'KEE'
  if(/midfield/.test(first))return 'MID'
  if(/defen[cd]er|back|sweeper/.test(first))return 'VER'
  if(/winger|forward|striker|attacker/.test(first))return 'AAN'
}
const clubCache=new Map()
function readClubProfile(html,name){
  const fragment=document.createElement('template')
  fragment.innerHTML=html
  const root=fragment.content
  root.querySelectorAll('sup,style,script').forEach(el=>el.remove())
  let senior=false,total=false,last='',active='',current=''
  for(const row of root.querySelectorAll('table.infobox tr')){
    const [label,team]=Array.from(row.cells,c=>c.textContent.trim().replace(/\s+/g,' '))
    if(name&&team&&/^positions?$/i.test(label)&&!Object.hasOwn(roles,norm(name))){
      const code=positionCode(team)
      if(code)roles[norm(name)]=code
    }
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
  return readClubProfile(html.split('</section>')[0],name)
}
function decorateTile(el,club){
  const tile=el.closest('#options button')
  if(!tile)return
  const id=norm(el.dataset.footballer)
  const code=el.dataset.role||(Object.hasOwn(roles,id)&&roles[id])
  if(code&&!tile.querySelector('.positionTag')){
    const tag=document.createElement('span')
    tag.className='positionTag '+code
    tag.textContent=code
    tag.title=roleTitles[code]
    tag.setAttribute('aria-label',roleTitles[code])
    tile.querySelector('.playerLabel').after(tag)
  }
  const clubKey=norm(club||'')
  const crestId=Object.hasOwn(crests,clubKey)&&crests[clubKey]
  const previous=tile.querySelector('.clubCrest')
  if(previous?.dataset.id===String(crestId))return
  previous?.remove()
  if(!crestId)return
  const circle=document.createElement('span')
  circle.className='clubCrest'
  circle.dataset.id=crestId
  circle.title=club.replace(/^!/,'')
  const image=document.createElement('img')
  image.alt=''
  image.loading='lazy'
  image.referrerPolicy='no-referrer'
  image.onerror=()=>circle.remove()
  image.src='https://tmssl.akamaized.net/images/wappen/head/'+crestId+'.png'
  circle.append(image)
  tile.append(circle)
}
function setClubLabel(el,value){
  const retired=value?.startsWith('!')
  el.textContent=retired?'Laatste club · '+value.slice(1):value||'Club onbekend'
  el.classList.toggle('retired',!!retired)
  decorateTile(el,value)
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
        if(el.isConnected)setClubLabel(el,value||clubSnapshot[norm(name)])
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
