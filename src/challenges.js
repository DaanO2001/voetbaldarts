const challenges={
  closest:{title:'Dichtstbij',rules:'Kies een voetballer die zo dicht mogelijk bij het doel zit. Elk punt boven of onder het doel kost één strafpunt. De laagste totaalscore wint.'},
  higher:{title:'Higher or Lower',rules:'Heeft de tweede voetballer een hogere of lagere score dan de eerste? Elk goed antwoord is één punt. Wie na 5 of 10 vragen de meeste punten heeft, wint. Bij gelijke scores deel je de winst.'},
  blind:{title:'Ranking',rules:'Zet vijf voetballers één voor één op een vrije plek. Nummer 1 heeft de hoogste score. Elke plek ernaast kost één strafpunt. De minste strafpunten winnen.'}
}
const modeCaptions={
  classic:'Begin op 0 en blijf onder of op je doel',
  closest:'Wie komt het dichtst bij het doel?',
  higher:'Vergelijk twee voetballers',
  blind:'Zet vijf voetballers op volgorde · Normaal of Blind',
  top1000:'Raad de plek op de lijst'
}
const survivalRules='Hoger of lager? Eén fout en je valt af. Solo win je door alle vragen goed te beantwoorden. Samen wint de laatste overgebleven speler. Na de laatste vraag delen alle overblijvers de winst. Valt iedereen af, dan wint niemand.'
function isSurvival(){return variant.value==='higher'&&higherStyle.value==='survival'}
higherStyle.onchange=()=>{challengeIntro.textContent=isSurvival()?survivalRules:challenges.higher.rules}
const normalRules='Zet de vijf voetballers van hoog naar laag. Gebruik de pijlen en bevestig je lijst. Elke plek ernaast kost één strafpunt. De minste strafpunten winnen.'
function isNormalRanking(){return variant.value==='blind'&&normalRanking}
function setChallenge(game,survival=false,normal=false){
  board.classList.toggle('inChallenge',!!game)
  challengePanel.hidden=!game
  activeChallenge=normal?'normal':survival?'survival':Object.keys(challenges).find(k=>challenges[k]===game)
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
  const config={normalRanking:isNormalRanking(),survival:isSurvival(),challenge:variant.value,key:mode.value,goal:challengeLength()}
  team=people.map(name=>({name,points:0,status:''}))
  turn=0
  pending++
  settings.close()
  welcome.hidden=true
  board.hidden=false
  setChallenge(challenges[config.challenge],config.survival,config.normalRanking)
  playLocal(config,people)
}
function playLocal(config,people,pool=categories[config.key][1]){
  renderChallenge({config,pool,names:people,playingCount:people.length,host:true,phase:'playing',seat:1,moves:[],
    quiz:{tasks:makeDeck(config,pool),step:0,out:[],voted:[],reveal:false}})
}
function renderChallenge(state){
  const {config,quiz:q,moves,seat,playingCount:n,host,phase}=state
  const {challenge:id,goal,key}=config
  const blind=id==='blind',higher=id==='higher',final=phase==='done'
  const people=state.names.slice(0,n)
  const [label,rows]=categories[key]
  const pool=state.pool||rows
  const panel=challengePanel
  const normal=blind&&config.normalRanking
  const survival=config.survival
  const out=q.out||[]
  const active=people.map((_,i)=>i+1).filter(s=>!out.includes(s))
  const canPlay=seat&&seat<=n&&!out.includes(seat)&&!q.voted.includes(seat)&&!q.reveal&&!final
  const stamp=[state.pin,q.token,q.step,seat,canPlay].join('/')
  const status=people.map((name,i)=>(out.includes(i+1)?'🟥 ':q.voted.includes(i+1)?'✓ ':'○ ')+name).join('   ')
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
    state.seat=active[0]
    renderChallenge(state)
  }
  function submit(value){
    if(room)return send('answer',{value,step:q.step,token:q.token})
    moves.push({seat,step:q.step,value})
    q.voted.push(seat)
    const next=active.find(s=>s>seat)
    if(next){state.seat=next;state.handoff=true}
    else{
      if(survival){
        const {a,b}=q.tasks[q.step]
        const correct=Number(pool[b][1]>pool[a][1])
        for(const m of moves)if(m.step===q.step&&m.value!==correct)q.out.push(m.seat)
      }
      if(normal||q.step+1>=goal||(survival&&n-q.out.length<=(n===1?0:1)))state.phase='done'
      else if(blind)return advance()
      q.reveal=true
    }
    renderChallenge(state)
  }
  add('small',blind?'Ranking · '+(normal?'Normaal':'Blind'+(final?'':' · '+(q.step+1)+' van 5')):challenges[id].title+(survival?' · Survival':'')+' · Vraag '+(q.step+1)+' van '+goal)
  if(higher&&final&&!config.stopped){
    add('h2','Spel afgelopen')
    panel.setAttribute('tabindex','-1')
    panel.focus({preventScroll:true})
    panel.scrollIntoView?.({block:'nearest'})
  }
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
    else if(!final&&!normal)footballer(task.a,'?')
    if(!q.reveal){
      if(canPlay){
        add('b',(!room&&n>1?people[seat-1]+' · ':'')+(normal?'Zet van hoog naar laag':blind?'Kies een vrije plek':higher?'Hoger of lager?':'Kies een speler'))
        if(normal){
          const sequence=q.tasks.map((_,i)=>i)
          const list=add('div','')
          list.className='sortRanking'
          function paint(focus){
            list.replaceChildren()
            sequence.forEach((step,i)=>{
              const row=add('div','',list)
              const index=q.tasks[step].a
              add('strong',String(i+1),row)
              row.append(portrait(pool[index][0]))
              add('b',pool[index][0],row)
              for(const dir of [-1,1]){
                const dest=i+dir
                const btn=button(dir<0?'↑':'↓',()=>{
                  sequence.splice(dest,0,sequence.splice(i,1)[0])
                  paint(dest)
                },row)
                btn.disabled=dest<0||dest>=sequence.length
                btn.setAttribute('aria-label',pool[index][0]+(dir<0?' omhoog':' omlaag'))
              }
              if(i===focus){row.tabIndex=-1;row.focus({preventScroll:true});microEnter(row)}
            })
          }
          paint()
          button('Ranking bevestigen',()=>submit([...sequence])).className='play'
        }else if(blind){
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
      }else add('b',out.includes(seat)?'Je bent af en kijkt mee':q.voted.includes(seat)?'Antwoord ontvangen':'Wachten op antwoorden')
      add('output',status)
      return
    }
    const order=q.tasks.map(t=>t.a).sort((a,b)=>blind?pool[b][1]-pool[a][1]:0)

    const rows=people.map((name,i)=>{
      const answers=moves.filter(m=>m.seat===i+1).sort((a,b)=>a.step-b.step)
      let score=0,detail=''
      const picks=[]
      for(const {step,value} of answers){
        const {target,a,b}=q.tasks[step]
        if(higher){
          const right=Number(pool[b][1]>pool[a][1])===value
          score+=Number(right)
          detail=(value?'Hoger':'Lager')+(right?' ✓':' ×')
        }else if(blind){
          if(normal)picks.push(...value.map(i=>q.tasks[i].a))
          else picks[value-1]=a
        }else{
          const delta=pool[value][1]-target
          score+=Math.abs(delta)
          detail=pool[value][0]+' · '+pool[value][1]+' ('+(delta>0?'+':'')+delta+')'
        }
      }
      if(blind)score=picks.reduce((sum,index,i)=>sum+Math.abs(order.indexOf(index)-i),0)
      return {name,score,detail,seat:i+1,picks}
    }).sort((a,b)=>higher?b.score-a.score:a.score-b.score)
    if(blind){
      if(n===1)add('h3','Eindstand')
      const selected=room&&rows.find(r=>r.seat===seat)||rows[0]
      showRanking(rows,selected,order,pool,add)
    }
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
    const wins=row=>survival?!out.includes(row.seat):row.score===rows[0].score
    if(higher&&final){
      const winners=rows.filter(wins)
      const title=n===1?(survival?(winners.length?'Gewonnen!':'Je bent af'):'Jouw score')+' · '+rows[0].score+' van '+goal+' goed':
        !winners.length?'Iedereen af · geen winnaar':winners.map(r=>r.name).join(' en ')+(winners.length===1?' wint!':' delen de winst!')
      add('h3',title).setAttribute('role','status')
    }
    if(!blind||n>1){
      add('h3',final?'Eindstand':'Tussenstand')
      for(const row of rows){
        add('b',(out.includes(row.seat)?'🟥 ':final&&wins(row)&&(n>1||survival||row.score===goal)?'🏆 ':'')+(id==='closest'?row.seat+'. ':'')+row.name+' · '+row.score+(higher?' goed':' strafpunten'))
        if(row.detail)add('small',row.detail)
      }
    }
  }
  if(host&&higher&&final&&!config.stopped)button('Terug naar spelkeuze',()=>browseGames(!!room))
  if(host)button(final?'Opnieuw spelen':'Volgende vraag',()=>room?send(final?'start':'advance'):final?playLocal(config,people,pool):advance()).className='play'
}

function showRanking(rows,selected,order,pool,add){
  const box=add('div','')
  box.className='rankCompare'
  if(rows.length>1){
    const select=add('select','',box)
    select.setAttribute('aria-label','Bekijk de ranking van')
    for(const row of rows)select.add(new Option(row.name,row.seat))
    select.value=selected.seat
    select.onchange=()=>paint(rows.find(r=>r.seat===+select.value))
  }
  const summary=add('strong','',box)
  summary.setAttribute('role','status')
  const grid=add('div','',box)
  grid.className='rankGrid'
  function paint(row){
    grid.replaceChildren()
    const exact=order.filter((idx,i)=>idx===row.picks[i]).length
    summary.textContent=exact===5?'Perfect · 5 van 5 goed':exact+' van 5 goed · '+row.score+' strafpunten'
    add('small',rows.length>1?row.name:'Jouw lijst',grid)
    add('small','',grid)
    add('small','Juiste volgorde',grid)
    const lines=document.createElementNS('http://www.w3.org/2000/svg','svg')
    lines.setAttribute('viewBox','0 0 100 500')
    lines.setAttribute('preserveAspectRatio','none')
    lines.setAttribute('aria-hidden','true')
    grid.append(lines)
    function card(index,i,actual){
      const el=add('div','',grid)
      const place=order.indexOf(index)
      const correct=row.picks[place]===index
      el.className='rankPick'+(correct?' exact':'')
      el.style.gridColumn=actual?'3':'1'
      el.style.gridRow=String(i+2)
      const top=add('div','',el)
      add('b','#'+(i+1),top)
      top.append(portrait(pool[index][0]))
      add('strong',actual?pool[index][1]:correct?'✓':(place<i?'↑ ':'↓ ')+Math.abs(place-i),top)
      add('span',pool[index][0],el)
    }
    row.picks.forEach((index,i)=>{
      const dest=order.indexOf(index)
      const y=i*100+50,z=dest*100+50
      const path=document.createElementNS(lines.namespaceURI,'path')
      path.setAttribute('d','M0 '+y+' C50 '+y+' 50 '+z+' 100 '+z)
      path.setAttribute('stroke',dest===i?'#62e7ac':'#8cb9ff')
      path.setAttribute('pathLength','1')
      lines.append(path)
      card(index,i,false)
      card(order[i],i,true)
    })
  }
  paint(selected)
}
