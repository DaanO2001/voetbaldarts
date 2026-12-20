categories.top1000=['Eredivisie Top 1000',rankingPlayers,1000]
const changeVariant=variant.onchange
variant.onchange=()=>{
  changeVariant()
  const rank=variant.value==='top1000'
  scoreSettings.hidden=rank
  rankIntro.hidden=!rank
  submitGame.disabled=!rank&&!mode.value
}
function chooseRankPlayer(player){
  if(used.includes(player)){msg.textContent='Deze speler is al gekozen.';return}
  if(room.seat!==room.active||room.quiz.found||room.phase!=='playing')return
  query.blur()
  return send('choose',{index:players.indexOf(player)})
}
rankForm.onsubmit=e=>{
  e.preventDefault()
  const {round,chosen}=room.quiz
  return send('guess',{round,chosen,value:Number(rankNumber.value)})
}
function updatePicker(next,previous){
  const choice=previous?.quiz?.round===next.quiz.round?pickerSelect.value:''
  const automatic=next.names[next.active%next.names.length]
  pickerSelect.replaceChildren(new Option('Automatisch · '+automatic,''))
  for(const name of next.names)pickerSelect.add(new Option(name,name))
  pickerSelect.value=next.names.includes(choice)?choice:''
  pickerSelect.disabled=!next.canPickNext
  pickerNotice.hidden=!!next.canPickNext
}
nextRank.onclick=()=>send('start',{nextPicker:pickerSelect.value})
function renderRanking(next,previous){
  const {quiz:q,seat,active,names,host,playingCount}=next
  const picker=names[active-1]
  const mine=seat===active
  const player=players[q.chosen]
  done=next.phase==='done'
  const choosing=!done&&!q.found
  const guessing=!done&&q.found&&seat&&seat<=playingCount&&!mine&&!q.submitted
  used=q.used.map(i=>players[i])
  onFootballerChosen=chooseRankPlayer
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
  heading.textContent='Kies een Eredivisiespeler'
  query.placeholder='Zoek uit 8.009 voetballers'
  rankForm.hidden=!guessing
  nextRank.hidden=!host||!done
  rankRound.textContent='Ronde '+q.round
  rankResults.replaceChildren()
  rankPlayer.replaceChildren()
  rankGuesses.replaceChildren()
  rankCount.textContent=''
  if(player){
    const text=document.createElement('b')
    text.textContent=rankName(player)
    text.append(rankCrests(player))
    rankPlayer.append(portrait(rankName(player)),text)
  }
  if(next.config.stopped){
    rankMessage.textContent='Ronde gestopt'
    rankHint.textContent='De inzendingen blijven anoniem.'
    return
  }
  if(choosing){
    rankMessage.textContent=player?'Nog geen plek bekend':mine?'Jij kiest de voetballer':picker+' kiest de voetballer'
    rankHint.textContent=player?'De top 10 is nog niet gepubliceerd. '+(mine?'Kies een andere naam.':picker+' kiest opnieuw.'):'De andere spelers raden straks de plek in de Top 1000.'
    return
  }
  if(!done){
    rankMessage.textContent='Staat in de Top 1000!'
    rankHint.textContent=guessing?'Op welke plek staat deze speler?':q.submitted?'Je schatting is binnen.':mine?'Jij hebt gekozen. De anderen raden nu.':'De spelers vullen hun schatting in.'
    rankCount.textContent=q.guesses.length+' van '+(playingCount-1)+' schattingen binnen'
    for(const value of q.guesses){
      const chip=document.createElement('span')
      chip.textContent=value
      rankGuesses.append(chip)
    }
    return
  }
  const scores=next.moves.map(m=>({name:names[m.seat-1],guess:m.value,delta:m.value-q.answer})).sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta))
  rankMessage.textContent=q.answer
  rankMessage.setAttribute('aria-label','Plek '+q.answer)
  rankHint.textContent=''
  const scale=Math.max(100,...scores.map(s=>Math.abs(s.delta)))
  for(const s of scores){
    const row=document.createElement('div')
    const winner=Math.abs(s.delta)===Math.abs(scores[0].delta)
    row.className='entry'+(winner?' closest':'')
    const name=document.createElement('b')
    name.textContent=s.name
    if(winner){
      const trophy=document.createElement('span')
      trophy.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Winnaar"><path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 2v5m-4 2h8"/></svg>'
      name.prepend(trophy)
    }
    const guess=document.createElement('span')
    guess.className='estimate'
    guess.textContent=s.guess
    guess.setAttribute('aria-label','Antwoord '+s.guess)
    const meter=document.createElement('div')
    meter.className='distance'+(s.delta<0?' lower':'')
    meter.setAttribute('aria-hidden','true')
    meter.style.setProperty('--extent',Math.abs(s.delta)/scale*48+'%')
    const diff=document.createElement('strong')
    diff.textContent=s.delta===0?'Raak!':(s.delta<0?'−':'+')+Math.abs(s.delta)
    diff.title=s.delta===0?'Precies goed':Math.abs(s.delta)+' '+(Math.abs(s.delta)===1?'plek':'plekken')+' '+(s.delta<0?'onder':'boven')+' het juiste getal'
    row.append(name,guess,meter,diff)
    rankResults.append(row)
  }
}
