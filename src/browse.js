const featured={
  Club:[610,383,234,1090,200,317].map(id=>[catalog[id].name,id]),
  Competitie:['NL1','GB1','ES1','L1','IT1','FR1'].map(id=>[catalog[id].name,id]),
  Land:[['Nederland','nl'],['België','be'],['Duitsland','de'],['Frankrijk','fr'],['Spanje','es'],['Italië','it']]
}
function browseGames(online,group){
  const titles={Club:'Kies je club',Competitie:'Kies je competitie',Land:'Kies je land'}
  browseTitle.textContent=titles[group]||'Kies je categorie'
  browseBack.onclick=()=>group?browseGames(online):browse.close()
  function configure(name){
    browse.close()
    if(online)prepareHost()
    else setup()
    if(!name&&online){
      variant.value='top1000'
      variant.onchange()
    }else{
      kind.value=group||'Eigen lijst'
      kind.onchange()
      if(name)filterNames(name)
    }
  }
  tileGrid.replaceChildren()
  const items=group?featured[group]:[['Clubs',610],['Competitie','NL1'],['Land','nl']]
  for(const [name,id] of items){
    const tile=document.createElement('button')
    const logo=document.createElement('img')
    logo.alt=''
    logo.src='icons/teams/'+id+'.png'
    tile.append(logo,name)
    tile.onclick=()=>group?configure(name):browseGames(online,name==='Clubs'?'Club':name)
    tileGrid.append(tile)
  }
  specialGame.hidden=!!group
  specialGame.textContent=online?'Eredivisie Top 1000':'Eigen lijst'
  specialGame.onclick=()=>configure()
  findTeam.hidden=!group
  teamQuery.value=''
  teamMatches.replaceChildren()
  if(group){
    const names=[...new Set(keys.filter(k=>labels[k][0]===group).map(k=>labels[k][1]))].sort((a,b)=>a.localeCompare(b,'nl'))
    teamQuery.placeholder=names.length+' '+({Club:'clubs',Competitie:'competities',Land:'landen'})[group]
    teamQuery.oninput=()=>{
      const q=norm(teamQuery.value)
      teamMatches.replaceChildren()
      tileGrid.hidden=!!q
      if(!q)return
      for(const name of names.filter(n=>norm(n).includes(q))){
        const button=document.createElement('button')
        button.textContent=name
        button.onclick=()=>configure(name)
        teamMatches.append(button)
      }
      if(!teamMatches.children.length)teamMatches.textContent='Geen resultaten'
    }
    teamQuery.onkeydown=e=>{
      if(e.key==='Enter'&&teamMatches.children.length===1)teamMatches.firstChild.click()
    }
  }
  tileGrid.hidden=false
  if(!browse.open)browse.showModal()
  browse.scrollTop=0
  browseTitle.focus({preventScroll:true})
}
newGame.onclick=menu.onclick=()=>browseGames(false)
hostBtn.onclick=()=>browseGames(true)
