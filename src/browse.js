const clubIds=new Map(Object.entries(catalog).filter(([,item])=>item.group==='Club').map(([id,item])=>[item.name,id]))
const extraByName=new Map(extraClubs.map(([name,slug,id])=>[name,{slug,id}]))
// Refresh popular clubs on demand. A new snapshot is only used on a later
// selection, never while a player is looking up or submitting an answer.
const clubUpdates=new Map()
const checkingClubs=new Set()
function prepareClub(name,id){
  if(location.protocol==='file:'||!id)return
  const slug=extraByName.get(name)?.slug||catalog[id]?.url.split('/')[3]
  if(!slug)return
  const cacheKey='club-stats-'+id
  let saved=clubUpdates.get(id)
  if(!saved)try{saved=JSON.parse(localStorage.getItem(cacheKey))}catch{}
  const original=categories[id+':1']||categories['tm'+id+':1']
  if(!original)return
  const valid=rows=>Array.isArray(rows)&&rows.length>=original[1].length&&rows.length<=30000&&
    rows.every(r=>Array.isArray(r)&&r.length===7&&typeof r[0]==='string'&&r.slice(1).every(v=>Number.isSafeInteger(v)&&v>=0))
  if(saved&&valid(saved.rows)){
    for(let col=1;col<=6;col++){
      const k=id==='404'&&col===2?'bosch':categories[id+':'+col]?id+':'+col:'tm'+id+':'+col
      categories[k][1]=unique(project(k,saved.rows))
      categories[k].checked=saved.at
    }
    if(Date.now()-saved.at<7*86400000)return
  }
  if(checkingClubs.has(id))return
  checkingClubs.add(id)
  fetch('/api/clubs?id='+id+'&slug='+encodeURIComponent(slug),{signal:AbortSignal.timeout(52000)})
    .then(r=>r.ok?r.json():null).then(data=>{
      if(!valid(data?.rows))return
      const fresh={rows:data.rows,at:Date.now()}
      clubUpdates.set(id,fresh)
      try{localStorage.setItem(cacheKey,JSON.stringify(fresh))}catch{}
    }).catch(()=>{}).finally(()=>checkingClubs.delete(id))
}
for(const [name,{id}] of extraByName)clubIds.set(name,id)
let clubRequest
function cancelClubRequest(){
  clubRequest?.abort()
  searchNotice.textContent=''
  searchMore.hidden=true
  searchMore.disabled=false
}
async function requestClubs(path){
  clubRequest?.abort()
  const controller=clubRequest=new AbortController()
  try{
    const response=await fetch(path,{signal:controller.signal})
    if(!response.ok)throw Error()
    const result=await response.json()
    if(!controller.signal.aborted)return result
  }catch{
    if(!controller.signal.aborted)searchNotice.textContent='Geen clubgegevens beschikbaar. Probeer het later opnieuw.'
  }finally{
    if(!controller.signal.aborted)searchMore.disabled=false
  }
}
function clubGoal(col){return [0,500,35,35,35,5,5][col]}
function registerClub(name,id,rows){
  for(let col=1;col<=6;col++){
    const k='tm'+id+':'+col
    if(!labels[k])keys.push(k)
    labels[k]=['Club',name,stats[col-1],'']
    categories[k]=[name+' · '+stats[col-1],unique(project(k,rows)),clubGoal(col),'Transfermarkt','']
  }
}
browse.addEventListener('close',cancelClubRequest)
const clubAliases={
  'PSV':['PSV Eindhoven'],'Ajax':['AFC Ajax'],'Feyenoord':['Feyenoord Rotterdam'],
  'Inter Milaan':['Inter Milan','Internazionale','FC Internazionale Milano'],
  'AC Milan':['AC Milaan'],'Paris Saint-Germain':['PSG'],'Bayern München':['Bayern Munich'],
  'Atlético Madrid':['Atletico de Madrid'],'Olympique Marseille':['Olympique de Marseille'],
  'Sporting CP':['Sporting Lissabon'],'Manchester United':['Man United','Man Utd'],
  'Manchester City':['Man City'],'Borussia Dortmund':['BVB'],'Bayer Leverkusen':['Bayer 04 Leverkusen']
}
// Use word starts so "ps" finds PSV and PSG, but not Ipswich.
function searchPriority(name,q,clubs){
  if(!q)return 0
  const full=norm(name)
  if(full===q)return 0
  const aliases=clubs?clubAliases[name]||[]:[]
  if(aliases.some(a=>norm(a)===q))return 1
  if(full.startsWith(q))return 2
  if(aliases.some(a=>norm(a).startsWith(q)))return 3
  const parts=name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(norm)
  for(let i=1;i<parts.length;i++){
    const tail=parts.slice(i).join('')
    if(tail.startsWith(q))return 4
  }
  return -1
}
const featured={
  Club:[610,383,234,1090,200,317].map(id=>[catalog[id].name,id]),
  Competitie:['NL1','GB1','ES1','L1','IT1','FR1'].map(id=>[catalog[id].name,id]),
  Land:[['Nederland','nl'],['België','be'],['Duitsland','de'],['Frankrijk','fr'],['Spanje','es'],['Italië','it']]
}
for(const button of welcome.querySelectorAll('[data-open]')){
  button.onclick=()=>document.getElementById(button.dataset.open).click()
}
function progress(el,step,total){
  el.textContent='Stap '+step+' van '+total
  el.style.setProperty('--progress',step/total*100+'%')
}
let normalRanking=false
function chooseRanking(online){
  browseGames(online)
  browseTitle.textContent='Hoe wil je ranken?'
  browseBack.onclick=()=>browseGames(online)
  gameModes.replaceChildren()
  for(const [value,title,caption] of [
    ['normal','Normaal','Bekijk alle vijf en pas de volgorde aan.'],
    ['blind','Blind','Kies één plek per speler. Je keuze staat vast.']
  ]){
    const button=document.createElement('button')
    button.className='wideMode'
    button.value=value
    button.textContent=title
    const hint=document.createElement('small')
    hint.textContent=caption
    button.append(hint)
    button.onclick=()=>{
      normalRanking=value==='normal'
      browseGames(online,'blind')
    }
    gameModes.append(button)
  }
}
function browseGames(online,selected,group){
  progress(browseProgress,!selected?1:group?3:2,selected==='classic'?6:5)
  browseProgress.hidden=!selected

  cancelClubRequest()
  dartCustom.hidden=true
  const titles={Club:'Kies je club',Competitie:'Kies je competitie',Land:'Kies je land'}
  browseTitle.textContent=!selected?'Kies je spelmodus':titles[group]||'Kies je categorie'
  browseBack.onclick=()=>{
    if(browse.classList.contains('searching'))return browseGames(online,selected,group)
    if(group)return browseGames(online,selected)
    if(selected==='blind')return chooseRanking(online)
    if(selected)return browseGames(online)
    browse.close()
  }
  function customDarts(){
    gameModes.hidden=true
    dartCustom.hidden=false
    browseTitle.textContent='Darts · eigen score'
    browseBack.onclick=()=>browseGames(online)
    dartStart.focus()
  }
  dartCustom.onsubmit=e=>{
    e.preventDefault()
    if(dartStart.checkValidity())browseGames(online,String(dartStart.valueAsNumber))
  }
  function configure(name){
    browse.close()
    if(group==='Club')prepareClub(name,clubIds.get(name))
    hosting=online
    hostError.textContent=''
    hostOptions.hidden=!online||!!room
    const solo=!online&&(!selected||selected==='top100')
    localNames.hidden=online||solo
    setup(group||null,name||null)
    const custom=variant.querySelector('[data-custom]')
    if(custom)custom.remove()
    if(selected&&Number(selected)&&!['101','301','501'].includes(selected)){
      const opt=new Option(selected,selected)
      opt.dataset.custom='true'
      variant.add(opt)
    }
    rankStyle.value='manual'
    variant.value=selected||'top1000'
    variant.onchange()
    setupProgress.hidden=!name
    statButtons.replaceChildren()
    for(const option of mode.options){
      const button=document.createElement('button')
      button.type='button'
      button.textContent=option.textContent
      if(selected==='top100'){
        const size=topSize(categories[option.value][1])
        button.disabled=!size
        button.textContent+=size?' ? Top '+size:' ? Minder dan 25 spelers met een positieve score'
      }
      button.onclick=()=>{
        mode.value=option.value
        info()
        if(solo)return chooseStyle()
        showStep(selected==='classic'?'goal':'players')
      }
      statButtons.append(button)
    }
    stepBack.onclick=()=>{
      if(settings.dataset.step==='players'&&name)return showStep(selected==='classic'?'goal':'stat')
      if(settings.dataset.step==='goal')return showStep('stat')
      settings.close()
      browseGames(online,selected,group)
    }
    function chooseStyle(){
      showStep('players')
      settings.dataset.step='solo'
      participants.hidden=submitGame.hidden=true
      setupTitle.textContent='Wie kiest de speler?'
      const pool=soloPool(variant.value,mode.value)
      selectionSummary.textContent=name?labels[mode.value].slice(1,3).join(' · ')+' · Top '+pool.length:'Eredivisie Top 1000'
      dataNote.hidden=false
      dataNote.textContent=name?'Alleen scores boven nul tellen mee. Gelijke scores delen een plek.':'Je speelt met de bekende plekken 11 t/m 1.000.'
      statButtons.hidden=false
      statButtons.replaceChildren()
      for(const random of [false,true]){
        const button=document.createElement('button')
        button.type='button'
        button.textContent=random?'Willekeurige speler':'Zelf een speler kiezen'
        button.disabled=pool.length<2
        button.onclick=()=>startSoloRank(pool,random)
        statButtons.append(button)
      }
      if(pool.length<2)dataNote.textContent='Te weinig spelers. Kies een andere statistiek.'
      if(name)stepBack.onclick=()=>{settings.close();configure(name)}
    }
    if(solo&&!name)return chooseStyle()
    showStep(name?'stat':'players')
  }
  tileGrid.replaceChildren()
  gameModes.hidden=!!selected
  gameModes.replaceChildren()
  if(!selected){
    for(const option of variant.options){
      if(option.dataset.custom)continue
      const rank=option.value==='top1000'

      const button=document.createElement('button')
      if(Number(option.value)){
        button.className='dartTile'
        button.setAttribute('aria-label','Darts '+option.value+' naar 0')
        button.innerHTML='<span>Darts</span><strong>'+option.value+'</strong><strong><i aria-hidden="true"></i>0</strong>'
      }else{
        button.className='wideMode'
        button.textContent=option.value==='customDarts'?'+ Eigen startscore':option.textContent
      }
      button.value=option.value
      button.onclick=()=>option.value==='blind'?chooseRanking(online):rank?configure():option.value==='customDarts'?customDarts():browseGames(online,option.value)
      const caption=modeCaptions[option.value]
      if(!caption){
        gameModes.append(button)
        continue
      }
      const tile=document.createElement('div')
      tile.className='modeTile'
      button.className='modeChoice'
      if(rank){
        button.setAttribute('aria-label',option.textContent)
        button.textContent=''
      }
      const description=document.createElement('small')
      description.id='about-'+option.value
      description.textContent=caption
      description.hidden=true
      button.append(description)
      const infoButton=document.createElement('button')
      infoButton.type='button'
      infoButton.className='modeInfo'
      infoButton.innerHTML='<span aria-hidden="true">i</span>'
      infoButton.setAttribute('aria-label','Uitleg over '+option.textContent)
      infoButton.setAttribute('aria-controls',description.id)
      infoButton.setAttribute('aria-expanded','false')
      infoButton.onclick=()=>{
        description.hidden=!description.hidden
        infoButton.setAttribute('aria-expanded',String(!description.hidden))
      }
      tile.append(button,infoButton)
      gameModes.append(tile)
    }
  }
  const items=!selected?[]:group?featured[group]:[['Clubs',610],['Competitie','NL1'],['Land','nl']]
  for(const [name,id] of items){
    const tile=document.createElement('button')
    const logo=document.createElement('img')
    logo.alt=''
    logo.src='icons/teams/'+id+'.png'
    tile.append(logo,name)
    tile.onclick=()=>group?configure(name):browseGames(online,selected,name==='Clubs'?'Club':name)
    tileGrid.append(tile)
  }
  findTeam.hidden=!group
  browse.classList.remove('searching')
  teamQuery.value=''
  teamMatches.replaceChildren()
  if(group){
    const names=[...new Set(keys.filter(k=>labels[k][0]===group).map(k=>labels[k][1]))].sort((a,b)=>a.localeCompare(b,'nl'))
    const clubs=group==='Club'
    if(clubs){
      for(const name of extraByName.keys())if(!names.includes(name))names.push(name)
      names.sort((a,b)=>a.localeCompare(b,'nl'))
    }
    teamQuery.placeholder={Club:'Zoek een club',Competitie:'Zoek een competitie',Land:'Zoek een land'}[group]
    const matchButtons=new Map()
    teamQuery.onfocus=()=>{
      browse.classList.add('searching')
      teamQuery.oninput()
      browse.scrollTop=0
      fitSearchDialog()
    }
    teamQuery.oninput=()=>{
      cancelClubRequest()
      const q=norm(teamQuery.value)
      const queryText=teamQuery.value.trim()
      let page=1
      searchMore.hidden=!clubs||q.length<2||location.protocol==='file:'
      searchMore.textContent='Zoek verder op Transfermarkt'
      searchMore.onclick=async()=>{
        searchMore.disabled=true
        searchNotice.textContent='Clubs zoeken…'
        const data=await requestClubs('/api/clubs?q='+encodeURIComponent(queryText)+'&page='+page)
        if(!data)return
        const seen=new Set([...clubIds.values(),...Array.from(teamMatches.children,b=>b.dataset.id)])
        const count=teamMatches.children.length
        for(const [name,slug,id] of data.clubs){
          if(seen.has(id))continue
          seen.add(id)
          addMatch(clubIds.has(name)?name+' ('+id+')':name,{id,slug})
        }
        page++
        searchMore.hidden=!data.more
        searchMore.textContent='Meer clubs tonen'
        searchNotice.textContent=teamMatches.children.length===count?'Geen extra clubs gevonden.':''
        teamMatches.children[count]?.scrollIntoView?.({block:'nearest'})
      }
      teamMatches.replaceChildren()
      tileGrid.hidden=true
      function addMatch(name,remote){
        if(!teamMatches.children.length)teamMatches.textContent=''
        if(!remote&&matchButtons.has(name)){
          teamMatches.append(matchButtons.get(name))
          return
        }
        const id=remote?.id||clubIds.get(name)
        const button=document.createElement('button')
        button.textContent=name
        if(clubs&&id){
          const crest=document.createElement('img')
          crest.alt=''
          button.dataset.id=id
          crest.loading='lazy'
          crest.onerror=()=>crest.remove()
          crest.src=remote||(!extraByName.has(name)&&!catalog[id])?'https://tmssl.akamaized.net/images/wappen/head/'+id+'.png':'icons/teams/'+id+'.png'
          button.append(crest)
        }
        button.onclick=async()=>{
          if(clubs&&(remote||extraByName.has(name))&&!labels['tm'+id+':1']){
            searchNotice.textContent='Statistieken van '+name+' ophalen…'
            const rows=clubPacks?.[id]||(remote?
              (await requestClubs('/api/clubs?id='+id+'&slug='+encodeURIComponent(remote.slug)))?.rows:
              await requestClubs('/clubs/'+id+'.json'))
            if(!rows)return
            registerClub(name,id,rows)
            clubIds.set(name,id)
          }
          configure(name)
        }
        if(!remote)matchButtons.set(name,button)
        teamMatches.append(button)
      }
      const matches=names.map(name=>({name,priority:searchPriority(name,q,clubs)}))
        .filter(match=>match.priority>=0)
        .sort((a,b)=>a.priority-b.priority)
      for(const match of matches)addMatch(match.name)
      if(!teamMatches.children.length)teamMatches.textContent='Geen resultaten'
    }
    teamQuery.onkeydown=e=>{
      if(e.key==='Enter'&&teamMatches.children.length===1)teamMatches.firstChild.click()
    }
  }
  tileGrid.hidden=!selected
  if(!browse.open)browse.showModal()
  browse.scrollTop=0
  browseTitle.focus({preventScroll:true})
}
newGame.onclick=menu.onclick=()=>browseGames(false)
hostBtn.onclick=()=>browseGames(true)

function showStep(step){
  const rank=variant.value==='top1000'
  const stat=step==='stat',target=step==='goal'
  const steps=variant.value==='classic'?6:5
  progress(setupProgress,stat?4:target?5:steps,steps)
  setupWarning.hidden=true
  dataNote.hidden=stat||rank
  if(!rank&&!stat){
    const k=mode.value
    const [group,name]=labels[k]
    const source=categories[k][3]
    const scope=group==='Club'?'Officiële wedstrijden voor '+name:group==='Land'?'A-interlands voor '+name:
      k==='topscec'?'Europese clubwedstrijden van Nederlandse clubs':name==='Champions League'?'Vanaf 1992/93, zonder voorrondes':'Alleen wedstrijden in '+name
    const checked=categories[k].checked
    dataNote.textContent=scope+' · '+source+(checked?' · Bijgewerkt '+new Date(checked).toLocaleDateString('nl-NL'):'')
    if(!target&&+variant.value&&!canCheckout(categories[k][1],+variant.value)){
      setupWarning.hidden=false
      setupWarning.textContent='Met deze spelers kun je niet precies op nul komen. Kies een andere statistiek of startscore.'
    }
  }
  const challenge=challenges[variant.value]
  higherOptions.hidden=variant.value!=='higher'
  challengeIntro.hidden=!challenge
  roundOptions.hidden=!challenge||variant.value==='blind'
  if(challenge&&!stat){
    challengeIntro.textContent=isNormalRanking()?normalRules:isSurvival()?survivalRules:challenge.rules
    if(new Set(categories[mode.value][1].map(p=>p[1])).size<(variant.value==='blind'?5:2)){
      setupWarning.hidden=false
      setupWarning.textContent='Te weinig verschillende scores. Kies een andere statistiek.'
    }
  }
  submitGame.disabled=!setupWarning.hidden
  settings.dataset.step=step
  statButtons.hidden=!stat
  goalStep.hidden=!target
  participants.hidden=step!=='players'
  details.hidden=!target
  submitGame.hidden=stat
  goal.disabled=!target||variant.value!=='classic'
  for(const input of names.children)input.disabled=hosting||step!=='players'
  setupTitle.textContent=stat?'Kies je statistiek':target?'Stel je doel in':hosting?'Spel hosten':'Wie spelen er mee?'
  selectionSummary.textContent=rank?'Eredivisie Top 1000':stat?labels[mode.value][1]:
    labels[mode.value].slice(1,3).join(' · ')+(target?'':challenge?' · '+challenge.title+(variant.value==='blind'?(normalRanking?' · Normaal':' · Blind'):''):variant.value==='top100'?' · Top '+topSize(categories[mode.value][1]):variant.value==='classic'?' · Doel '+goal.value:' · Darten vanaf '+variant.value)
  submitGame.textContent=target?'Verder':room?'Terug naar spellobby':hosting?'Spellobby maken':'Start spel'
  settings.scrollTop=0
  setupTitle.focus({preventScroll:true})
}
function fitSearchDialog(){
  if(!browse.open||!browse.classList.contains('searching'))return
  const view=window.visualViewport
  browse.style.setProperty('--search-top',((view?.offsetTop||0)+8)+'px')
  browse.style.setProperty('--search-height',((view?.height||window.innerHeight)-16)+'px')
}
window.visualViewport?.addEventListener('resize',fitSearchDialog)
window.visualViewport?.addEventListener('scroll',fitSearchDialog)
