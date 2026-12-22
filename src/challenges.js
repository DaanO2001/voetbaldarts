const challenges={
  closest:{title:'Dichtstbij',rules:'Kies een voetballer die zo dicht mogelijk bij het doel zit. Elke afwijking telt als strafpunten, ook boven het doel. De laagste totaalscore wint.'},
  higher:{title:'Higher or Lower',rules:'Heeft de tweede voetballer een hogere of lagere score dan de eerste? Elk goed antwoord is één punt. De meeste punten winnen.'},
  blind:{title:'Blind Ranking',rules:'Zet vijf voetballers één voor één op een vrije plek. Nummer 1 heeft de hoogste score. Elke plek ernaast kost één strafpunt. De minste strafpunten winnen.'}
}
const modeCaptions={
  classic:'Begin op 0 en blijf onder of op je doel',
  closest:'Wie komt het dichtst bij het doel?',
  higher:'Vergelijk twee voetballers',
  blind:'Zet vijf voetballers op volgorde',
  top1000:'Raad de plek op de lijst'
}
function setChallenge(game){
  board.classList.toggle('inChallenge',!!game)
  challengePanel.hidden=challengeRules.hidden=!game
  challengeRules.textContent=game?.rules||''
  scoreRules.hidden=!!game
  rankRules.hidden=true
  if(!game)challengePanel.replaceChildren()
}
function challengeLength(){return variant.value==='blind'?5:+roundCount.value}
function makeDeck({challenge,goal,key},pool=categories[key][1]){
  const groups=new Map()
  pool.forEach(([,v],i)=>{
    if(!groups.has(v))groups.set(v,[])
    groups.get(v).push(i)
  })
  const values=[...groups.keys()].sort((a,b)=>b-a)
  const take=list=>list.splice(Math.floor(Math.random()*list.length),1)[0]
  const choose=v=>take([...groups.get(v)])
  const available=values.slice(0,100)
  const deck=[]
  for(let i=0;i<goal;i++){
    if(challenge==='closest'){
      const low=values.at(-1),range=values[0]-low+1
      let target
      do target=low+Math.floor(Math.random()*range)
      while(i<range&&deck.some(t=>t.target===target))
      deck.push({target})
    }else if(challenge==='blind')deck.push({a:choose(take(available))})
    else{
      if(available.length<2)available.push(...values.slice(0,100).filter(v=>!available.includes(v)))
      deck.push({a:choose(take(available)),b:choose(take(available))})
    }
  }
  return deck
}
function startChallenge(){
  const people=Array.from(names.children,x=>x.value.trim()||x.placeholder)
  if(!people.length)people.push('Speler 1')
  if(new Set(people.map(n=>n.toLowerCase())).size!==people.length){
    hostError.textContent='Kies verschillende namen.'
    return
  }
  const config={challenge:variant.value,key:mode.value,goal:challengeLength()}
  team=people.map(name=>({name,points:0,status:''}))
  turn=0
  pending++
  settings.close()
  welcome.hidden=true
  board.hidden=false
  setChallenge(challenges[config.challenge])
  playLocal(config,people)
}
function playLocal(config,people,pool=categories[config.key][1]){
  renderChallenge({config,pool,names:people,playingCount:people.length,host:true,phase:'playing',seat:1,moves:[],
    quiz:{tasks:makeDeck(config,pool),step:0,voted:[],reveal:false}})
}
function renderChallenge(state){
  const {config,quiz:q,moves,seat,playingCount:n,host,phase}=state
  const {challenge:id,goal,key}=config
  const blind=id==='blind',higher=id==='higher',final=phase==='done'
  const people=state.names.slice(0,n)
  const [label,rows]=categories[key]
  const pool=state.pool||rows
  const panel=challengePanel
  const canPlay=seat&&seat<=n&&!q.voted.includes(seat)&&!q.reveal&&!final
  const stamp=[state.pin,q.token,q.step,seat,canPlay].join('/')
  const status=people.map((name,i)=>(q.voted.includes(i+1)?'✓ ':'○ ')+name).join('   ')
  if(room&&canPlay&&panel.dataset.stamp===stamp&&panel.querySelector('output')){
    panel.querySelector('output').textContent=status
    return
  }
  panel.dataset.stamp=stamp
  panel.replaceChildren()
  panel.classList.toggle('answering',!!canPlay)
  function add(tag,text,parent=panel){
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  function button(text,click,parent){
    const el=add('button',text,parent)
    el.onclick=click
    return el
  }
  function footballer(index,value,parent){
    const el=add('div',pool[index][0],parent)
    el.className='challengePlayer'
    el.prepend(portrait(pool[index][0]))
    if(value!=null)add('strong',value,el)
  }
  function advance(){
    if(!room&&n>1)state.handoff=true
    q.step++
    q.reveal=false
    q.voted=[]
    state.seat=1
    renderChallenge(state)
  }
  function submit(value){
    if(room)return send('answer',{value,step:q.step,token:q.token})
    moves.push({seat,step:q.step,value})
    q.voted.push(seat)
    if(seat<n){state.seat++;state.handoff=true}
    else if(q.step+1===goal){q.reveal=true;state.phase='done'}
    else if(blind)return advance()
    else q.reveal=true
    renderChallenge(state)
  }
  add('small',challenges[id].title+' · '+(q.step+1)+' / '+goal)
  add('h3',label)
  if(state.handoff){
    add('b','Geef de telefoon aan '+people[seat-1])
    button(blind?'Mijn lijst bekijken':'Mijn beurt',()=>{state.handoff=false;renderChallenge(state)})
    return
  }
  const task=q.tasks[q.step]
  if(config.stopped)add('h2','Spel gestopt')
  else{
    if(higher){
      footballer(task.a,pool[task.a][1])
      footballer(task.b,q.reveal?pool[task.b][1]:'?')
    }else if(!blind)add('h2','Doel '+task.target)
    else if(!final)footballer(task.a,'?')
    if(!q.reveal){
      if(canPlay){
        add('b',(!room&&n>1?people[seat-1]+' · ':'')+(blind?'Kies een vrije plek':higher?'Hoger of lager?':'Kies een speler'))
        if(blind){
          for(let pos=1;pos<=5;pos++){
            const used=moves.find(m=>m.seat===seat&&m.value===pos)
            const btn=button(pos+'  ·  '+(used?pool[q.tasks[used.step].a][0]:'Vrij'),()=>submit(pos))
            btn.disabled=!!used
          }
        }else if(higher){
          button('↑ Hoger',()=>submit(1))
          button('↓ Lager',()=>submit(0))
        }else{
          const field=add('input','')
          field.placeholder='Zoek op naam'
          field.autocomplete='off'
          field.setAttribute('aria-label','Zoek een voetballer')
          const list=add('div','')
          list.className='challengeOptions'
          fitSearchToKeyboard(field,list)
          field.oninput=()=>{
            list.replaceChildren()
            const search=norm(field.value)
            if(!search)return
            const matches=[]
            pool.forEach(([name,,alias],index)=>{
              const text=norm(name)
              if(text.includes(search)||norm(String(alias||'')).includes(search))
                matches.push({name,index,priority:text===search?0:text.startsWith(search)?1:2})
            })
            matches.sort((a,b)=>a.priority-b.priority||a.name.localeCompare(b.name,'nl'))
            let shown=0
            function more(){
              for(const {name,index} of matches.slice(shown,shown+30)){
                const btn=button(name,()=>{field.blur();submit(index)},list)
                btn.prepend(portrait(name))
                shown++
              }
            }
            more()
            list.scrollTop=0
            list.onscroll=()=>{if(shown<matches.length&&list.scrollTop+list.clientHeight>=list.scrollHeight-60)more()}
            if(!list.childElementCount)list.textContent='Geen spelers gevonden'
          }
          field.onkeydown=e=>{if(e.key==='Enter'&&list.childElementCount===1)list.firstElementChild.click()}
        }
      }else add('b',q.voted.includes(seat)?'Antwoord ontvangen':'Wachten op antwoorden')
      add('output',status)
      return
    }
    const order=q.tasks.map(t=>t.a).sort((a,b)=>blind?pool[b][1]-pool[a][1]:0)
    if(blind)order.forEach((idx,i)=>footballer(idx,(i+1)+'.  ·  '+pool[idx][1]))
    const rows=people.map((name,i)=>{
      const answers=moves.filter(m=>m.seat===i+1).sort((a,b)=>a.step-b.step)
      let score=0,detail=''
      for(const {step,value} of answers){
        const {target,a,b}=q.tasks[step]
        if(higher){
          const right=Number(pool[b][1]>pool[a][1])===value
          score+=Number(right)
          detail=(value?'Hoger':'Lager')+(right?' ✓':' ×')
        }else if(blind){
          score+=Math.abs(order.indexOf(a)+1-value)
          detail+=(detail?' · ':'')+pool[a][0]+' #'+value
        }else{
          const delta=pool[value][1]-target
          score+=Math.abs(delta)
          detail=pool[value][0]+' · '+pool[value][1]+' ('+(delta>0?'+':'')+delta+')'
        }
      }
      return {name,score,detail,seat:i+1}
    }).sort((a,b)=>higher?b.score-a.score:a.score-b.score)
    if(id==='closest'){
      const last=moves.filter(m=>m.step===q.step)
      const span=Math.max(1,...last.map(m=>Math.abs(pool[m.value][1]-task.target)))
      const scale=add('div','')
      scale.className='challengeScale'
      for(const m of last){
        const marker=add('span',String(m.seat),scale)
        marker.title=people[m.seat-1]
        marker.style.left=(50+44*(pool[m.value][1]-task.target)/span)+'%'
      }
    }
    add('h3',final?'Eindstand':'Tussenstand')
    for(const row of rows){
      add('b',(final&&row.score===rows[0].score?'🏆 ':'')+(id==='closest'?row.seat+'. ':'')+row.name+' · '+row.score+(higher?' goed':' strafpunten'))
      add('small',row.detail)
    }
  }
  if(host)button(final?'Opnieuw spelen':'Volgende vraag',()=>room?send(final?'start':'advance'):final?playLocal(config,people,pool):advance()).className='play'
}
