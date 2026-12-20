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
nextRank.onclick=()=>send('start')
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
    text.textContent=player[0]
    const clubs=document.createElement('small')
    clubs.textContent=player[3]
    text.append(clubs)
    rankPlayer.append(portrait(player[0]),text)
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
  const scores=next.moves.map(m=>({name:names[m.seat-1],guess:m.value,diff:Math.abs(m.value-q.answer)})).sort((a,b)=>a.diff-b.diff)
  const winners=scores.filter(s=>s.diff===scores[0].diff)
  rankMessage.textContent='Plek '+q.answer
  rankHint.textContent=winners.map(w=>w.name).join(' en ')+(winners.length===1?' wint!':' delen de winst!')
  for(const s of scores){
    const row=document.createElement('div')
    row.className='entry'+(s.diff===scores[0].diff?' closest':'')
    const name=document.createElement('b')
    name.textContent=s.name
    const guess=document.createElement('span')
    guess.textContent='Gok '+s.guess
    const diff=document.createElement('strong')
    diff.textContent=s.diff===0?'Precies raak':s.diff+(s.diff===1?' plek ernaast':' plekken ernaast')
    row.append(name,guess,diff)
    rankResults.append(row)
  }
}
