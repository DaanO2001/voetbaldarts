function roundStats(squad,history,countdown,goalPoints){
  const rows=squad.map((t,i)=>({...t,i,throws:0,valid:0,total:0,busts:0,high:0,line:[countdown?goalPoints:0]}))
  const byName=new Map(rows.map(r=>[r.name,r]))
  let best,fastest
  for(const [name,player,value,bust,ms] of [...history].reverse()){
    const r=byName.get(name)
    if(!r||value===null)continue
    r.throws++
    if(bust)r.busts++
    else{
      r.total+=value
      if(countdown||r.total<=goalPoints){
        r.valid+=value
        r.high=Math.max(r.high,value)
        if(!best||value>best.value)best={name,player,value}
        if(ms>0&&(!fastest||ms<fastest.ms))fastest={name,ms}
      }
    }
    r.line.push(countdown?goalPoints-r.total:r.total)
  }
  rows.sort((a,b)=>countdown?a.points-b.points:
    Number(a.points>goalPoints)-Number(b.points>goalPoints)||b.points-a.points)
  rows.forEach((r,i)=>{
    r.out=!countdown&&r.points>goalPoints
    r.place=r.out?'–':i&&r.points===rows[i-1].points?rows[i-1].place:i+1
    r.avg=r.throws?(r.valid/r.throws).toLocaleString('nl-NL',{maximumFractionDigits:1}):'–'
  })
  return {rows,best,fastest}
}

function scorePlot(rows){
  const turns=Math.max(...rows.map(r=>r.line.length-1))
  if(!turns)return ''
  const max=Math.max(limit,...rows.map(r=>r.points))
  const y=v=>132-116*v/max
  const lines=rows.map(r=>{
    const coords=r.line.map((v,i)=>[48+i*296/turns,y(v)])
    const [x,last]=coords.at(-1)
    return '<g class="tone'+r.i+'" stroke="var(--card)" stroke-width="3"><title>'+esc(r.name)+'</title><polyline fill="none" points="'+coords.join(' ')+'"/><circle cx="'+x+'" cy="'+last+'" r="4" fill="white"/></g>'
  }).join('')
  return '<h3>Scoreverloop</h3><svg class="scorePlot" viewBox="0 0 360 160" role="img" aria-label="Score na elke eigen inzet"><path d="M48 16H344M48 74H344M48 132H344" stroke="#375783"/><text x="0" y="20">'+max+'</text><text x="0" y="136">0</text><text x="48" y="154">Start</text><text x="344" y="154" text-anchor="end">Inzet '+turns+'</text>'+lines+'</svg>'
}

function addShare(container,title,subtitle,scores){
  const button=document.createElement('button')
  button.className='shareScore'
  button.textContent='Deel uitslag'
  button.onclick=async()=>{
    const canvas=document.createElement('canvas')
    canvas.width=1080
    canvas.height=384+scores.length*100
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#061933'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    function print(text,y,size,color='#fff',x=64,width=952){
      ctx.font='800 '+size+'px Poppins, sans-serif'
      ctx.fillStyle=color
      ctx.fillText(text,x,y,width)
    }
    print('VOETBALDARTS',96,42,'#ffdc45')
    print(title,201,72)
    print(subtitle,270,36,'#c4dbfa')
    scores.forEach(([name,score,lost],i)=>{
      print(name,383+100*i,42,lost?'#ff8088':'#fff',64,600)
      ctx.textAlign='right'
      print(score,383+100*i,42,'#ffdc45',1016,320)
      ctx.textAlign='left'
    })
    const blob=await new Promise(resolve=>canvas.toBlob(resolve))
    if(!blob)return
    const file=new File([blob],'voetbaldarts.png',{type:'image/png'})
    if(navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
    }
    const a=document.createElement('a')
    a.download=file.name
    a.href=URL.createObjectURL(blob)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  container.append(button)
}

function renderReport(stopped){
  matchReport.hidden=!done
  if(!done||!matchReport.replaceChildren)return
  const {rows,best,fastest}=roundStats(team,log,darts,limit)
  const won=!stopped&&!rows[0].out&&(!darts||rows[0].points===0)
  const subtitle=category.textContent+(darts?'':' · Doel '+limit)
  const lost=r=>!stopped&&(r.out||(won&&r.place!==1&&r.place===rows.at(-1).place))
  const boardRows=rows.map(r=>'<div class="reportRow tone'+r.i+(lost(r)?' lastPlace':'')+'"><span class="place">'+
    (won&&r.place===1?'🏆':r.place)+'</span><b>'+esc(r.name)+(lost(r)&&!r.out?' · Laatste':'')+'</b><strong>'+(r.out?'Af · ':'')+r.points+'</strong></div>').join('')
  const table=rows.map(r=>'<tr><th scope="row">'+esc(r.name)+'</th><td>'+r.throws+'</td><td>'+r.avg+'</td><td>'+r.high+'</td>'+(darts?'<td>'+r.busts+'</td>':'')+'</tr>').join('')
  const highlights=[]
  if(best)highlights.push('<small>Hoogste geldige inzet</small><b>'+esc(best.name)+' · '+best.value+'</b><span>'+esc(best.player)+'</span>')
  if(fastest)highlights.push('<small>Snelste geldige inzet</small><b>'+esc(fastest.name)+'</b><span>'+(fastest.ms/1000).toFixed(1).replace('.',',')+' s</span>')
  matchReport.innerHTML='<p>'+esc(subtitle)+'</p>'+boardRows+
    '<div class="highlights">'+highlights.map(s=>'<div>'+s+'</div>').join('')+'</div>'+
    '<table><thead><tr><th>Speler</th><th>Aantal</th><th>Gem.</th><th>Top</th>'+(darts?'<th>No score</th>':'')+'</tr></thead><tbody>'+table+'</tbody></table>'+
    '<small>Gemiddelde per inzet. Overslaan telt niet mee.'+(darts?' No score telt als nul.':' Boven je doel telt als nul.')+'</small>'+scorePlot(rows)
  addShare(matchReport,stopped?'Ronde gestopt':heading.textContent,subtitle,rows.map(r=>[r.name,(r.out?'Af · ':'')+r.points,lost(r)]))
}

function renderRankRecap(scores,name,answer){
  if(!scores.length)return
  const gap=scores.reduce((total,s)=>total+Math.abs(s.delta),0)/scores.length
  rankRecap.hidden=false
  rankRecap.textContent=scores.filter(s=>!s.delta).length+' precies goed · Gemiddeld '+gap.toLocaleString('nl-NL',{maximumFractionDigits:1})+' plaatsen verschil'
  addShare(rankRecap,name+' · '+answer,rankTitle.textContent,scores.map(s=>[s.name,String(s.guess),s.result==='farthest']))
}

function showRoomStats(state){
  const summary=state.stats,filter=statsFilter.value
  const live=state.phase==='playing'
  const progress=state.quiz?(state.quiz.found?(state.quiz.voted?.length||0)+' van '+state.playingCount+' ingediend':'Voetballer kiezen'):
    state.moves.length+(state.moves.length===1?' beurt':' beurten')
  statsLive.textContent='Spellobby '+state.pin+' · '+(live?'Nu bezig · '+progress:state.phase==='lobby'?'Lobby':'Ronde afgelopen')
  statsFilter.hidden=!summary
  if(!summary){
    statsContent.textContent='De spellobby houdt nog geen statistieken bij. Voer de nieuwste supabase.sql uit en vernieuw de pagina.'
    return
  }
  const include=k=>filter==='all'||filter===k
  const total=Object.entries(summary.rounds).reduce((n,[k,v])=>n+(include(k)?v:0),0)
  const players=summary.players.map(p=>{
    const row={...p,played:0,wins:0,picks:0,busts:0,passes:0,exact:0,distance:0}
    for(const [k,stats] of Object.entries(p.modes))if(include(k)){
      for(const field of ['played','wins','picks','busts','passes','exact','distance'])row[field]+=stats[field]
    }
    return row
  }).filter(p=>p.played)
  players.sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name,'nl'))
  const sum=k=>players.reduce((n,p)=>n+p[k],0)
  const metric=(n,text)=>'<div><strong>'+n+'</strong><span>'+text+'</span></div>'
  const labels=[metric(total,total===1?'Ronde':'Rondes'),metric(players.length,'Spelers'),
    filter==='ranking'?metric(sum('exact'),'Precies goed'):metric(sum('picks'),['closest','higher','blind'].includes(filter)?'Antwoorden':'Inzetten')]
  let html='<div class="statsMetrics">'+labels.join('')+'</div>'
  if(!total){
    statsContent.innerHTML=html+'<p>Nog geen afgeronde rondes voor deze selectie. Na de eerste uitslag verschijnt hier het klassement.</p>'
    return
  }
  html+='<h3>Klassement</h3>'
  let place=0
  for(const [i,p] of players.entries()){
    if(!i||p.wins!==players[i-1].wins)place=i+1
    const details=[]
    if(p.played>(include('ranking')?p.modes.ranking?.played||0:0)){
      const answers=['closest','higher','blind'].reduce((n,k)=>n+(include(k)?p.modes[k]?.picks||0:0),0)
      if(answers)details.push(answers+' antwoorden')
      if(['classic','darts'].some(k=>include(k)&&p.modes[k]))details.push((p.picks-answers)+' ingezet',p.passes+' gepast')
      if(include('darts')&&p.modes.darts)details.push(p.busts+'× no score')
    }
    if(include('ranking')&&p.modes.ranking){
      const avg=(p.distance/p.modes.ranking.played).toLocaleString('nl-NL',{maximumFractionDigits:1})
      details.push('Top 1000 · '+p.exact+' raak · gem. afwijking '+avg)
    }
    html+='<div class="statsPlayer '+(p.seat?'tone'+(p.seat-1):'')+'"><div class="statsPlayerTop"><span>'+
      (place===1&&p.wins?'🏆':place)+'</span><b>'+esc(p.name)+(p.seat===null?' (vertrokken)':p.seat===state.seat?' (jij)':'')+
      '</b><strong>'+p.wins+' / '+p.played+'</strong></div><div>'+details.join(' · ')+'</div></div>'
  }
  statsContent.innerHTML=html+'<p>Gewonnen / gespeeld. Gedeelde winst telt voor iedereen. Afgebroken rondes tellen niet mee.</p>'
}
