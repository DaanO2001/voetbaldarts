const clubIds=new Map(Object.entries(catalog).filter(([,item])=>item.group==='Club').map(([id,item])=>[item.name,id]))
const clubAliases={
  'Inter Milaan':['Inter Milan','Internazionale','FC Internazionale Milano'],
  'AC Milan':['AC Milaan'],'Paris Saint-Germain':['PSG'],'Bayern München':['Bayern Munich'],
  'Atlético Madrid':['Atletico de Madrid'],'Olympique Marseille':['Olympique de Marseille'],
  'Sporting CP':['Sporting Lissabon'],'Manchester United':['Man United','Man Utd'],
  'Manchester City':['Man City'],'Borussia Dortmund':['BVB'],'Bayer Leverkusen':['Bayer 04 Leverkusen']
}
const featured={
  Club:[610,383,234,1090,200,317].map(id=>[catalog[id].name,id]),
  Competitie:['NL1','GB1','ES1','L1','IT1','FR1'].map(id=>[catalog[id].name,id]),
  Land:[['Nederland','nl'],['België','be'],['Duitsland','de'],['Frankrijk','fr'],['Spanje','es'],['Italië','it']]
}
function browseGames(online,selected,group){
  const titles={Club:'Kies je club',Competitie:'Kies je competitie',Land:'Kies je land'}
  browseTitle.textContent=!selected?'Kies je spelmodus':titles[group]||'Kies je categorie'
  browseBack.onclick=()=>{
    if(browse.classList.contains('searching'))return browseGames(online,selected,group)
    if(group)return browseGames(online,selected)
    if(selected)return browseGames(online)
    browse.close()
  }
  function configure(name){
    browse.close()
    hosting=online
    hostError.textContent=''
    hostOptions.hidden=!online||!!room
    localNames.hidden=online
    setup(group||null,name||null)
    variant.value=selected||'top1000'
    variant.onchange()
    statButtons.replaceChildren()
    for(const option of mode.options){
      const button=document.createElement('button')
      button.type='button'
      button.textContent=option.textContent
      button.onclick=()=>{
        mode.value=option.value
        info()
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
    showStep(name?'stat':'players')
  }
  tileGrid.replaceChildren()
  gameModes.hidden=!!selected
  gameModes.replaceChildren()
  if(!selected){
    for(const option of variant.options){
      const rank=option.value==='top1000'
      if(rank&&!online)continue
      const button=document.createElement('button')
      const [title,hint]=option.textContent.split(' · ')
      const label=document.createElement('span')
      label.textContent=title
      button.append(label)
      if(hint){
        const subtitle=document.createElement('small')
        subtitle.textContent=hint
        button.append(subtitle)
      }
      button.value=option.value
      button.onclick=()=>rank?configure():browseGames(online,option.value)
      gameModes.append(button)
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
    teamQuery.placeholder={Club:'Zoek een club',Competitie:'Zoek een competitie',Land:'Zoek een land'}[group]
    teamQuery.onfocus=()=>{
      browse.classList.add('searching')
      teamQuery.oninput()
      browse.scrollTop=0
      fitSearchDialog()
    }
    teamQuery.oninput=()=>{
      const q=norm(teamQuery.value)
      teamMatches.replaceChildren()
      tileGrid.hidden=true
      for(const name of names.filter(n=>norm(n).includes(q)||(group==='Club'&&clubAliases[n]?.some(alias=>norm(alias).includes(q))))){
        const button=document.createElement('button')
        button.textContent=name
        if(group==='Club'&&clubIds.has(name)){
          const crest=document.createElement('img')
          crest.alt=''
          crest.src='icons/teams/'+clubIds.get(name)+'.png'
          button.append(crest)
        }
        button.onclick=()=>configure(name)
        teamMatches.append(button)
      }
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
    labels[mode.value].slice(1,3).join(' · ')+(target?'':variant.value==='classic'?' · Doel '+goal.value:' · Darten vanaf '+variant.value)
  submitGame.textContent=target?'Verder':room?'Terug naar lobby':hosting?'Kamer maken':'Start spel'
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
