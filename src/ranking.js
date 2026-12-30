categories.top1000=['Eredivisie Top 1000',rankingPlayers,1000]
const changeVariant=variant.onchange
variant.onchange=()=>{
  changeVariant()
  const rank=variant.value==='top1000'
  rankIntro.hidden=!rank&&variant.value!=='top100'
  submitGame.disabled=!rank&&!mode.value
}
function chooseRankPlayer(player){
  if(used.includes(player)){
    query.value=''
    clearOptions()
    msg.textContent='🟥 Al gekozen. Kies een andere voetballer.'
    query.focus()
    return
  }
  if(room.seat!==room.active||room.quiz.found||room.phase!=='playing')return
  query.blur()
  return send('choose',{index:players.indexOf(player)})
}
rankForm.onsubmit=e=>{
  e.preventDefault()
  if(soloRank)return soloGuess()
  const {round,chosen}=room.quiz
  return send('guess',{round,chosen,value:Number(rankNumber.value)})
}
function updatePicker(next,previous){
  const choice=previous?.quiz?.round===next.quiz.round?pickerSelect.value:''
  pickerSelect.replaceChildren(new Option('Willekeurig',''))
  for(const name of next.names)pickerSelect.add(new Option(name,name))
  pickerSelect.value=next.quiz.nextPicker??(next.names.includes(choice)?choice:'')
  pickerSelect.disabled=!next.canPickNext
  pickerNotice.hidden=!!next.canPickNext
}
pickerSelect.onchange=()=>send('picker',{nextPicker:pickerSelect.value})
nextRank.onclick=()=>soloRank?soloRound():send('start',room.host&&!room.config.randomRank?{nextPicker:pickerSelect.value}:{})
function rankScores(moves,names,answer){
  const scores=moves.map(m=>({name:names[m.seat-1],guess:m.value,delta:m.value-answer}))
    .sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta))
  for(const s of scores){
    const distance=Math.abs(s.delta)
    s.result=distance===Math.abs(scores[0].delta)?'closest':
      distance===Math.abs(scores.at(-1).delta)?'farthest':'middle'
    s.color='var(--rank-'+s.result+')'
  }
  return scores
}
let lineObserver,zoomFrame
function rankWindow(values){
  const max=Number(rankNumber.max)
  const low=Math.min(...values),high=Math.max(...values)
  const padding=Math.max(2,Math.ceil((high-low)/5))
  const span=Math.min(max-1,high-low+2*padding)
  const start=Math.max(1,Math.min(low-padding,max-span))
  return [start,start+span]
}
function showRankLine(player,answer,scores,animate){
  rankLine.hidden=false
  const axis=document.createElement('div')
  axis.className='rankAxis'
  rankLine.append(axis)
  const marks=[{name:player,guess:answer,color:'var(--lime)',target:true},...scores.slice().sort((a,b)=>a.guess-b.guess)]
  const [start,end]=rankWindow(marks.map(m=>m.guess))
  const position=n=>(n-start)/(end-start)
  for(const mark of marks){
    const pin=document.createElement('span')
    pin.className=mark.target?'linePin target':'linePin'
    pin.style.setProperty('--pin',mark.color)
    const label=document.createElement('span')
    label.className=mark.target?'pinLabel target':'pinLabel'
    label.style.setProperty('--pin',mark.color)
    label.textContent=mark.name+' · '+mark.guess
    axis.append(pin,label)
    mark.pin=pin
    mark.label=label
  }
  function layout(){
    const width=axis.clientWidth
    const ends=[]
    for(const mark of marks){
      const size=mark.label.offsetWidth
      const x=Math.max(0,Math.min(width-size,position(mark.guess)*width-size/2))
      mark.label.style.left=x+'px'
      if(mark.target)continue
      let lane=ends.findIndex(right=>right+8<=x)
      if(lane===-1)lane=ends.length
      ends[lane]=x+size
      const offset=20+lane*32
      mark.label.style.top=offset+'px'
      mark.pin.style.setProperty('--stem',offset+'px')
    }
    rankLine.style.height=(76+ends.length*32)+'px'
  }
  layout()
  function drawScale(from,to){
    axis.dataset.from=String(Math.round(from))
    axis.dataset.to=Math.round(to).toLocaleString('nl-NL')
    for(const mark of marks)mark.pin.style.left=(mark.guess-from)/(to-from)*100+'%'
  }
  const fullSpan=Number(rankNumber.max)-1
  if(animate&&end-start<fullSpan&&typeof requestAnimationFrame==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    // Interpolate the marker positions and derive the visible scale from them.
    // Keep the labels in their final lanes to avoid shifting the results table.
    const began=performance.now()
    function zoom(time){
      const t=Math.max(0,Math.min(1,(time-began-160)/600))
      const progress=t*t*(3-2*t)
      const span=1/((1-progress)/fullSpan+progress/(end-start))
      const from=1+progress*(start-1)*span/(end-start)
      drawScale(from,from+span)
      axis.style.setProperty('--reveal',Math.max(0,(t-.75)*4))
      if(t<1)zoomFrame=requestAnimationFrame(zoom)
      else zoomFrame=undefined
    }
    zoom(began)
  }else drawScale(start,end)
  if(typeof ResizeObserver!=='undefined'){
    lineObserver=new ResizeObserver(layout)
    lineObserver.observe(axis)
  }
}
function renderRanking(next,previous){
  if(!soloRank){
    rankTitle.textContent=categories[next.config.key][0]
    rankNumber.max=next.config.goal
    rankNumber.placeholder='1 – '+rankNumber.max
  }
  const {quiz:q,seat,active,names,host,playingCount}=next
  const picker=names[active-1]
  const mine=seat===active
  const player=players[q.chosen]
  done=next.phase==='done'
  const choosing=!done&&!q.found
  const guessing=!done&&q.found&&seat&&seat<=playingCount&&(q.everyone||!mine)&&!q.submitted
  used=q.used.map(i=>players[i])
  onFootballerChosen=soloRank?soloChoose:chooseRankPlayer
  if(previous?.quiz?.round!==q.round||previous?.quiz?.chosen!==q.chosen){
    query.value='';clearOptions();rankNumber.value=''
  }
  activeCard.hidden=stand.hidden=missed.hidden=document.getElementById('history').hidden=true
  rankPanel.hidden=false
  rankPanel.classList.toggle('revealed',done&&!next.config.stopped)
  rankMessage.removeAttribute('aria-label')
  playPanel.hidden=pick.hidden=!choosing||!mine
  again.hidden=skipBtn.hidden=hold.hidden=true
  throwBtn.textContent='Kiezen'
  heading.textContent=key==='top100'?'Kies een speler':'Kies een Eredivisiespeler'
  query.placeholder=key==='top100'?'Zoek op naam':'Zoek uit 8.009 voetballers'
  rankForm.hidden=!guessing
  nextRank.hidden=!done||!(host||(mine&&q.allowContinue))
  rankRound.textContent='Ronde '+q.round
  rankResults.replaceChildren()
  rankRecap.hidden=matchReport.hidden=true
  lineObserver?.disconnect()
  if(zoomFrame!==undefined){cancelAnimationFrame(zoomFrame);zoomFrame=undefined}
  rankLine.hidden=true
  rankLine.replaceChildren()
  rankPlayer.replaceChildren()
  rankGuesses.replaceChildren()
  rankCount.textContent=''
  const newRound=previous?.quiz?.round!==q.round
  if(newRound||previous?.phase!==next.phase||previous?.quiz?.chosen!==q.chosen){
    microEnter(rankMessage,0,done)
    if(player)microEnter(rankPlayer,40)
    if(guessing)microEnter(rankForm,100)
  }
  if(player){
    const text=document.createElement('b')
    text.textContent=rankName(player)
    if(key==='top1000')text.append(rankCrests(player))
    rankPlayer.append(portrait(rankName(player)),text)
  }
  if(next.config.stopped||(done&&!q.answer)){
    rankPanel.classList.remove('revealed')
    rankMessage.textContent='Ronde gestopt'
    rankHint.textContent='De antwoorden blijven verborgen.'
    return
  }
  if(soloRank&&!done){
    heading.textContent='Kies een speler'
    query.placeholder='Zoek op naam'
    rankMessage.textContent=names.length>1?names[seat-1]+(choosing?' kiest':' raadt'):choosing?'Zelf kiezen':'Raad de plek'
    if(names.length>1&&!choosing)rankCount.textContent=(next.moves.length+1)+' van '+names.length
    rankHint.textContent=choosing?'Zoek een speler uit de lijst.':'Op welke plek staat deze speler?'
    return
  }
  if(choosing){
    rankMessage.textContent=player?'Nog geen plek bekend':mine?'Jij kiest de voetballer':picker+' kiest de voetballer'
    rankHint.textContent=player?'De top 10 is nog niet gepubliceerd. '+(mine?'Kies een andere naam.':picker+' kiest opnieuw.'):'Iedereen raadt straks de plek in de Top '+rankNumber.max+'.'
    return
  }
  if(!done){
    rankMessage.textContent='Staat in de Top '+rankNumber.max+'!'
    rankHint.textContent=guessing?'Op welke plek staat deze speler?':q.submitted?'Je schatting is binnen.':mine?'Werk supabase.sql bij om ook als kiezer te raden.':'De spelers vullen hun schatting in.'
    if(!Array.isArray(q.voted)){
      rankForm.hidden=true
      rankHint.textContent='De spelleider moet eerst supabase.sql bijwerken om antwoorden verborgen te houden.'
      return
    }
    if(q.submitted)rankNumber.value=''
    rankCount.textContent=q.voted.length+' van '+(q.everyone?playingCount:playingCount-1)+' ingediend'
    for(let i=1;i<=playingCount;i++){
      if(!q.everyone&&i===active)continue
      const submitted=q.voted.includes(i)
      const chip=document.createElement('span')
      chip.className=submitted?'submitted':'pending'
      chip.textContent=names[i-1]
      chip.setAttribute('aria-label',chip.textContent+(submitted?' heeft ingediend':' is nog aan het raden'))
      rankGuesses.append(chip)
      if(submitted&&!previous?.quiz?.voted?.includes(i))microEnter(chip,0,true)
    }
    return
  }
  const scores=rankScores(next.moves,names,q.answer)
  if(!soloRank||names.length>1)renderRankRecap(scores,rankName(player),q.answer)
  rankMessage.textContent=q.answer
  rankMessage.setAttribute('aria-label','Plek '+q.answer)
  rankHint.textContent=''
  showRankLine(rankName(player),q.answer,scores,previous?.phase!=='done')
  for(const s of scores){
    const row=document.createElement('div')
    row.className='entry '+s.result
    row.style.color=s.color
    const name=document.createElement('b')
    name.textContent=s.name+(s.result==='farthest'?' · Laatste':'')
    if(s.result==='closest'&&(!soloRank||names.length>1)){
      const trophy=document.createElement('span')
      trophy.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Winnaar"><path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 2v5m-4 2h8"/></svg>'
      name.prepend(trophy)
    }
    const guess=document.createElement('span')
    guess.className='estimate'
    guess.textContent=s.guess
    guess.setAttribute('aria-label','Antwoord '+s.guess)
    const diff=document.createElement('strong')
    diff.textContent=s.delta===0?'Raak!':(s.delta<0?'−':'+')+Math.abs(s.delta)
    diff.title=s.delta===0?'Precies goed':Math.abs(s.delta)+' '+(Math.abs(s.delta)===1?'plek':'plekken')+' '+(s.delta<0?'onder':'boven')+' het juiste getal'
    row.append(name,guess,diff)
    rankResults.append(row)
    if(previous?.phase!=='done')microEnter(row,160+rankResults.children.length*44)
  }
}
let soloRank
function topSize(rows){
  const count=rows.reduce((n,p)=>n+(p[1]>0),0)
  return [100,50,25].find(size=>count>=size)??0
}
function soloPool(type,stat){
  if(type==='top1000'){
    const positions=new Map((/*OFFICIAL_IDS*/null).map((id,i)=>[id,1000-i]))
    return rankingPlayers.filter(p=>positions.has(p[1])).map(p=>({player:p,rank:positions.get(p[1])}))
  }
  const rows=categories[stat][1]
  const size=topSize(rows)
  if(!size)return []
  const sorted=rows.filter(p=>p[1]>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'nl'))
  let rank
  return sorted.slice(0,size).map((player,i)=>{
    if(!i||player[1]!==sorted[i-1][1])rank=i+1
    return {player,rank}
  })
}
function clearSoloRank(){
  if(!soloRank)return
  soloRank=null
  rankPanel.hidden=true
  rankTitle.textContent='Eredivisie Top 1000'
  rankNumber.min=1
  rankNumber.max=1000
  rankNumber.placeholder='1 – 1000'
  nextRank.textContent='Volgende ronde'
  activeCard.hidden=stand.hidden=skipBtn.hidden=playPanel.hidden=document.getElementById('history').hidden=false
  onFootballerChosen=null
  throwBtn.textContent='Inzetten'
}
function startSoloRank(pool,random,people){
  pending++
  settings.close()
  setChallenge(null)
  activeChallenge=variant.value
  key=variant.value==='top1000'?'top1000':mode.value
  players=pool.map(p=>p.player)
  team=people.map(name=>({name,points:0,status:''}))
  turn=0
  soloRank={pool,random,people,remaining:random?players.slice():null,total:0,exact:0,used:[]}
  welcome.hidden=true
  board.hidden=false
  rankTitle.textContent=selectionSummary.textContent
  const min=key==='top1000'?11:1,max=key==='top1000'?1000:pool.length
  rankNumber.min=min
  rankNumber.max=max
  rankNumber.placeholder=min+' – '+max
  nextRank.textContent='Volgende ronde'
  soloRound()
}
function soloRound(){
  const s=soloRank
  if(s.used.length===players.length)return browseGames(false)

  const first=s.used.length%s.people.length+1
  s.state={config:{},names:s.people,seat:first,active:first,playingCount:s.people.length,host:true,phase:'playing',moves:[],
    quiz:{round:s.used.length+1,used:s.used,everyone:true,voted:[]}}
  if(s.random){
    const i=Math.floor(Math.random()*s.remaining.length)
    return soloChoose(s.remaining.splice(i,1)[0])
  }
  renderRanking(s.state)
}
function soloChoose(player){
  const s=soloRank,i=players.indexOf(player)
  if(i<0||s.used.includes(i)){
    msg.textContent='Kies een andere speler.'
    return
  }
  query.blur()
  s.used.push(i)
  Object.assign(s.state.quiz,{chosen:i,found:true,answer:s.pool[i].rank})
  renderRanking(s.state)
}
function soloGuess(){
  const s=soloRank,{quiz}=s.state
  if(!quiz.found||done||!rankNumber.checkValidity())return
  const value=Number(rankNumber.value),distance=Math.abs(value-quiz.answer)
  s.state.moves.push({seat:s.state.seat,value})
  rankNumber.value=''
  if(s.state.moves.length<s.people.length){
    s.state.seat=s.state.seat%s.people.length+1
    renderRanking(s.state)
    return
  }
  s.total+=distance
  if(!distance)s.exact++
  s.state.phase='done'
  renderRanking(s.state)
  const stat=key==='top1000'?'':players[quiz.chosen][1].toLocaleString('nl-NL')+' · '+labels[key][2]+' · '
  rankCount.textContent=s.people.length>1?stat.replace(/ · $/,''):stat+s.exact+' van '+quiz.round+' raak · Gemiddeld '+(s.total/quiz.round).toLocaleString('nl-NL',{maximumFractionDigits:1})+' plekken ernaast'
  if(s.used.length===players.length)nextRank.textContent='Nieuw spel'
}
