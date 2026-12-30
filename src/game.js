
const career=`Alan Shearer 260|Harry Kane 213|Wayne Rooney 208|Mohamed Salah 193|Andy Cole 187|Sergio Agüero 184|Frank Lampard 177|Thierry Henry 175|Robbie Fowler 163|Jermain Defoe 162|Michael Owen 150|Les Ferdinand 149|Teddy Sheringham 146|Jamie Vardy 145|Robin van Persie 144|Jimmy Floyd Hasselbaink 127|Son Heung-min 127|Robbie Keane 126|Nicolas Anelka 125|Dwight Yorke 123|Raheem Sterling 123|Romelu Lukaku 121|Steven Gerrard 120|Ian Wright 113|Sadio Mané 111|Dion Dublin 111|Emile Heskey 110|Ryan Giggs 109|Peter Crouch 108|Paul Scholes 107|Darren Bent 106|Didier Drogba 104|Cristiano Ronaldo 103|Matt Le Tissier 100|Emmanuel Adebayor 97|Yakubu 95|Ruud van Nistelrooy 95|Dimitar Berbatov 94|Mark Viduka 92|Erling Haaland 125|Ole Gunnar Solskjær 91|Olivier Giroud 90|Kevin Davies 88|Dennis Bergkamp 87|Fernando Torres 85|Eden Hazard 85|Louis Saha 85|Carlos Tévez 84|Chris Sutton 83|Kevin Nolan 69|Eric Cantona 70|Luis Suárez 69|Kevin De Bruyne 72|David Beckham 62|David Silva 60|Gareth Bale 53|Dirk Kuyt 51|Gianfranco Zola 59|Juan Mata 51|Cesc Fàbregas 50|Robert Pirès 62|Freddie Ljungberg 48|John Terry 41|Paul Pogba 29|Arjen Robben 15|Rafael van der Vaart 24|Marc Overmars 25|Jaap Stam 1|Peter Schmeichel 1|Tim Howard 1|Asmir Begović 1|Brad Friedel 1|Patrice Evra 7|Rio Ferdinand 11|Nemanja Vidić 15|Vincent Kompany 18|Gary Neville 5|Phil Neville 9|Ashley Cole 15|Claude Makélélé 2|Roy Keane 39|Patrick Vieira 31|Ji-sung Park 19|Xabi Alonso 14|Javier Mascherano 1|N'Golo Kanté 12|Jamie Carragher 3|Tony Adams 12|Martin Keown 4|Bacary Sagna 4|Petr Čech 0|Edwin van der Sar 0|David de Gea 0`.split('|').map(s=>[s.slice(0,s.lastIndexOf(' ')),+s.split(' ').pop()])
const snapshot=/*DATA_snapshot*/null;

const season=snapshot.elements.map(x=>[x.first_name+' '+x.second_name,x.goals_scored,x.web_name])
career.find(p=>p[0]==='Erling Haaland')[1]=112+season.find(p=>p[2]==='Haaland')[1]
const tables=/*DATA_tables*/null;

const updated='19-12-2026'
const categories={
career:['Premier League · Carrièregoals',career,100,'Premier League · Vaste selectie','https://www.premierleague.com/en/stats'],
caps:['Oranje · Interlands mannen',tables.caps,200,'Voetbalstats','https://www.voetbalstats.nl/caps.php'],
topscnedxi:['Oranje · Goals mannen',tables.topscnedxi,75,'Voetbalstats','https://www.voetbalstats.nl/topscnedxi.php'],
bosch:['FC Den Bosch · Goals',tables.bosch,100,'Transfermarkt · Geregistreerde clubgoals','https://www.transfermarkt.nl/fc-den-bosch/topTorschuetzen/verein/404'],
topscere:['Eredivisie · Goals',tables.topscere,250,'Voetbalstats','https://www.voetbalstats.nl/topscere.php'],
topscec:['Nederlandse clubs · Europese goals',tables.topscec,50,'Voetbalstats','https://www.voetbalstats.nl/topscec.php'],
minutes:['Oranje · Speelminuten mannen',tables.caps.map(([n,v,m])=>[n,m]),10000,'Voetbalstats','https://www.voetbalstats.nl/caps.php'],
season:['Premier League · Goals 2026/27',season,20,'Fantasy Premier League','https://fantasy.premierleague.com/api/bootstrap-static/'],
}
let key='career'
for(let [k,c] of Object.entries(categories)){mode.add(new Option(c[0],k));let seen=new Map;for(let p of c[1]){if(typeof p[2]==='number')p.length=2;let n=p[0],i=(seen.get(n)||0)+1;seen.set(n,i);if(i>1)p[0]+=' ('+i+')'}}
let players=career,limit=100,used=[],hits=[],idx=-1,team=[{name:'Speler 1',points:0}],turn=0,log=[],done=false
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const maxPlayers=30
function participantOptions(count){
  count=Math.min(count,maxPlayers)
  num.replaceChildren()
  for(let i=1;i<=count;i++)num.add(new Option(i===1?'Solo':i+' spelers',i))
  if(count<maxPlayers)num.add(new Option('Meer spelers…','more'))
}
participantOptions(12)
function fields(values){names.replaceChildren();if(+num.value>1)for(let i=0;i<+num.value;i++){let el=document.createElement('input');el.placeholder='Speler '+(i+1);el.maxLength=18;el.setAttribute('aria-label',el.placeholder);el.value=values[i]||'';el.oninput=()=>el.setCustomValidity('');names.append(el)}}
num.onchange=()=>{
  if(num.value==='more'){
    const next=num.options.length
    participantOptions(next+11)
    num.value=next
  }
  fields(Array.from(names.children,x=>x.value))
}
const maxDartScore=180
// Subset sums: each footballer may be used once. Group equal values in binary batches.
function canCheckout(pool,goalValue){
  const count=new Uint32Array(maxDartScore+1)
  let sum=0
  for(const [,v] of pool)if(v>0&&v<=maxDartScore&&v<=goalValue){count[v]++;sum+=v}
  if(sum<goalValue)return false
  let reachable=1n
  const targetBit=1n<<BigInt(goalValue),mask=(targetBit<<1n)-1n
  for(let v=1;v<count.length;v++){
    for(let n=1;count[v];n*=2){
      const size=Math.min(n,count[v])
      count[v]-=size
      reachable|=(reachable<<BigInt(v*size))&mask
      if(reachable&targetBit)return true
    }
  }
  return false
}
let darts=false, recent=null
variant.onchange=()=>{classicGoal.hidden=goal.disabled=variant.value!=='classic'}
function setup(group=labels[key][0],name=labels[key][1]){
  variant.value=darts?String(limit):'classic'
  if(team.length>12)participantOptions(team.length+11)
  num.value=team.length
  fields(team.length>1?team.map(t=>t.name):[])
  filterStats(group,name)
  variant.onchange()
  settings.showModal()
  settings.scrollTop=0
}
start.onsubmit=e=>{e.preventDefault();let arr=Array.from(names.children,x=>x.value.trim()||x.placeholder);let dup=arr.findIndex((a,i)=>arr.findIndex(b=>a.toLowerCase()===b.toLowerCase())!==i);if(dup>=0){let el=names.children[dup];el.setCustomValidity('Kies een andere naam.');el.reportValidity();return}key=mode.value;team=(arr.length?arr:['Speler 1']).map(name=>({name}));players=categories[key][1];darts=!!+variant.value;limit=darts?+variant.value:+goal.value;settings.close();resetGame()}
let turnStarted=Date.now()
function resetGame(){turnStarted=Date.now();recent=null;team.forEach(t=>{t.before=null;t.points=darts?limit:0;t.status='' });turn=Math.floor(Math.random()*team.length);used=[];log=[];done=false;query.value='';lastOut='';clearOptions();updateGame();draw()}
let lastOut=""
function passTurn(){if(done)return;turnStarted=Date.now();let t=team[turn];recent=null;log.unshift([t.name,'Gepast',null]);lastOut='';pending++;do{turn=(turn+1)%team.length}while(team[turn].status);query.value='';query.blur();draw();animateTurn(t)}
function remaining(t){return darts?t.points:limit-t.points}
function microEnter(el,delay=0,pop=false){
  if(!el?.animate||el.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const frames=pop
    ?[{transform:'scale(.94)',opacity:.5},{transform:'scale(1.035)',offset:.65},{transform:'scale(1)',opacity:1}]
    :[{transform:'translateY(8px)',opacity:0},{transform:'translateY(0)',opacity:1}]
  el.animate(frames,{duration:pop?320:220,delay,fill:'backwards',easing:'cubic-bezier(.2,.7,.25,1)'})
}
function animateTurn(previous){
  microEnter(list.firstElementChild)
  if(done||team[turn]===previous)microEnter(score,0,true)
  if(done){microEnter(heading,80);microEnter(missed,140)}
  if(done||team[turn]===previous||!activeCard.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  activeCard.animate([{transform:'translateY(12px)',opacity:.78},{transform:'none',opacity:1}],{duration:280,easing:'ease-out'})
  stand.querySelector('.tone'+team.indexOf(previous))?.animate([{transform:'translateY(-12px)'},{transform:'none'}],{duration:280,easing:'ease-out'})
}
function move(p){
  if(done||(!p&&darts))return
  if(!log.length){roundStamp=stamp;pending++}
  const t=team[turn]
  recent=null
  if(p){
    t.before=remaining(t)
    const bust=darts&&(p[1]>maxDartScore||p[1]>t.before)
    const delta=bust?0:darts?-p[1]:p[1]
    recent={player:t,from:t.points,label:bust?'No score · '+p[1]:(darts?'−':'+')+p[1]}
    t.points+=delta
    t.status=remaining(t)<0?'Af':remaining(t)===0?'Precies raak':''
    log.unshift([t.name,p[0],p[1],bust,Date.now()-turnStarted])
  }else t.status='Gestopt'
  lastOut=t.status==='Af'?t.name:''
  turnStarted=Date.now()
  const largestRest=Math.min(maxDartScore,Math.max(...team.map(y=>y.points)))
  done=darts ? t.points===0||!players.some(x=>x[1]>0&&x[1]<=largestRest&&!used.includes(x))
             : team.every(x=>x.status)||used.length===players.length
  if(!done){do{turn=(turn+1)%team.length}while(team[turn].status)}
  query.value='';draw();animateTurn(t)
}

function showMissed(){
  missed.hidden=!done
  if(!done)return
  const chosen=new Set(used)
  const available=players.filter(p=>p[1]>0&&(!darts||p[1]<=maxDartScore)&&!chosen.has(p)).sort((a,b)=>b[1]-a[1])
  missed.innerHTML='<h2>Beste ongekozen spelers</h2>'+team.map(t=>{
    const room=t.before??remaining(t)
    const picks=available.filter(p=>p[1]<=room).slice(0,5)
    return '<h3>'+esc(t.name)+' · '+(t.before===null?'nog ':'vóór laatste inzet nog ')+room+'</h3>'+
      (picks.map(([name,value])=>'<div class="entry"><b>'+esc(name)+clubMarkup(name)+'</b><strong class="points">'+value+(value===room?' ✓':'')+'</strong></div>').join('')||'<p class="muted">Geen ongekozen speler met een passende positieve score.</p>')
  }).join('')
}

function fitScore(){let len=String(score.textContent).length+.46*(String(target.textContent).length+1);numbers.style.fontSize='min('+Math.min(27,119/len)+'vw,'+Math.min(178,1080/len)+'px)';if(numbers.clientWidth){let width=numbers.clientWidth;if(numbers.scrollWidth>width)numbers.style.fontSize=Math.floor(parseFloat(getComputedStyle(numbers).fontSize)*width/numbers.scrollWidth*.97)+'px'}}


document.fonts?.ready.then(fitScore)
function clearOptions(){
  if(options.querySelectorAll){
    for(const node of options.querySelectorAll('.clubLine')){
      clubObserver?.unobserve(node)
      visibleClubs.delete(node)
    }
  }
  visiblePortraits?.disconnect();throwBtn.disabled=!query.value.trim();options.onscroll=null;options.innerHTML='';options.scrollTop=0;options.more=null;hits=[];idx=-1;msg.textContent=''}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/æ/g,'ae').replace(/ø/g,'o').replace(/ĳ/g,'ij').replace(/rooij/g,'rooy').replace(/cruyff/g,'cruijff').replace(/[^a-z0-9]/g,'')
const extraPhotos=/*DATA_portraits*/null
const photos=new Map(snapshot.elements.map(x=>[norm(x.first_name+' '+x.second_name),x.code]))
const portraitCache=new Map()
async function lookupPortrait(name){
  for(const lang of ['nl','en']){
    try{
      const title=encodeURIComponent(name.trim().replaceAll(' ','_'))
      const res=await fetch('https://'+lang+'.wikipedia.org/api/rest_v1/page/summary/'+title,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4500)})
      if(!res.ok)continue
      const data=await res.json()
      if(!/voetbal|football|soccer/i.test(data.description||'')||!data.thumbnail)continue
      const url=new URL(data.thumbnail.source)
      if(url.protocol==='https:'&&['thumb.wikimedia.org','upload.wikimedia.org'].includes(url.hostname))
        return {url:url.href,credit:data.title+' · Wikipedia / Wikimedia Commons'}
    }catch{}
  }
}
const visiblePortraits=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting){visiblePortraits.unobserve(target);target.loadPortrait()}
  }
})
function portrait(name){
  const avatar=document.createElement('span')
  avatar.className='avatar'
  avatar.textContent=name.split(/ +/).slice(0,2).map(w=>w[0]).join('').toUpperCase()
  const id=norm(name)
  const code=photos.get(id)
  const photo=Object.hasOwn(extraPhotos,id)&&extraPhotos[id]
  {
    const img=document.createElement('img')
    img.alt='';img.referrerPolicy='no-referrer'
    img.onload=()=>avatar.append(img)
    const backup=photo&&'https://img.a.transfermarkt.technology/portrait/header/'+photo+'.jpg?lm=1'
    const sources=[]
    if(code)sources.push('https://resources.premierleague.com/premierleague25/photos/players/110x140/'+code+'.png')
    if(backup)sources.push(backup)
    avatar.loadPortrait=async()=>{
      if(!avatar.isConnected)return
      if(sources.length){img.src=sources.shift();return}
      img.onerror=null
      if(!portraitCache.has(name))portraitCache.set(name,lookupPortrait(name))
      const match=await portraitCache.get(name)
      if(match&&avatar.isConnected){avatar.title=match.credit;img.src=match.url}
    }
    img.onerror=avatar.loadPortrait
    if(visiblePortraits)visiblePortraits.observe(avatar)
    else queueMicrotask(avatar.loadPortrait)
  }
  return avatar
}
function selectedPlayer(){
  if(hits[idx])return hits[idx]
  const text=query.value.trim().toLowerCase()
  if(!text)return
  const exact=players.find(([name])=>name.toLowerCase()===text)
  if(exact)return exact
  const normalized=norm(text)
  const matches=players.filter(([name])=>norm(name)===normalized)
  return matches.length===1?matches[0]:hits.length===1?hits[0]:undefined
}
let onFootballerChosen=null
// iOS can pan the visual viewport without resizing the layout viewport.
function fitSearchToKeyboard(query,options){
  const viewport=window.visualViewport
  let frame,settled
  function fitPlayerSearch(){
    if(document.activeElement!==query || !(window.innerWidth<=768 || window.matchMedia?.('(pointer: coarse)').matches))return
    const height=viewport?.height || window.innerHeight
    const rect=query.getBoundingClientRect()
    const space=Math.max(68,Math.min(290,height-rect.height-40))
    options.style.maxHeight=space+'px'
    const top=rect.top-(viewport?.offsetTop || 0)
    const shift=Math.min(top-16,Math.max(0,top+rect.height+8+space+16-height))
    if(Math.abs(shift)<1)return
    // Leave enough scroll room even before the first result appears.
    const missing=window.scrollY+shift+window.innerHeight-document.documentElement.scrollHeight
    if(missing>0)document.body.style.paddingBottom=((parseFloat(document.body.style.paddingBottom)||0)+Math.ceil(missing))+'px'
    window.scrollBy(0,shift)
  }
  function scheduleSearch(){
    if(document.activeElement!==query)return
    window.cancelAnimationFrame(frame)
    frame=window.requestAnimationFrame(fitPlayerSearch)
    clearTimeout(settled)
    settled=setTimeout(fitPlayerSearch,400)
  }
  query.addEventListener('focus',scheduleSearch)
  // Typing does not move the keyboard. Refit on focus and viewport resize.
  const surface=viewport||window
  query.addEventListener('focus',()=>surface.addEventListener('resize',scheduleSearch))
  query.addEventListener('blur',()=>{
    surface.removeEventListener('resize',scheduleSearch)
    clearTimeout(settled)
    // Let a tap on a result finish before changing the layout.
    setTimeout(()=>{
      if(document.activeElement===query||document.activeElement?.closest?.('#challengePanel input,#query'))return
      options.style.maxHeight=''
      document.body.style.paddingBottom=''
    },250)
  })
}
if(typeof window!=='undefined'&&query.addEventListener)fitSearchToKeyboard(query,options)
// Pools are replaced on refresh. Keep only the current search index.
let indexedPool,searchRows
function searchIndex(pool){
  if(indexedPool!==pool){
    const collator=new Intl.Collator('nl')
    searchRows=pool.map((player,index)=>({
      player,index,name:norm(player[0]),alias:player[2]?norm(String(player[2])):''
    })).sort((a,b)=>collator.compare(a.player[0],b.player[0]))
    indexedPool=pool
  }
  return searchRows
}
query.oninput=()=>{clearOptions();let q=norm(query.value);if(!q)return
hits=[]
for(const row of searchIndex(players)){
  if(row.name.includes(q)||row.alias.includes(q))hits.push(row.player)
}
let shown=0;function showBatch(){const next=hits.slice(shown,shown+12);shown+=next.length;next.forEach(p=>{let b=document.createElement('button');b.type='button';if(key==='top1000')rankTile(b,p,used.includes(p));else{b.innerHTML='<span class="playerLabel">'+esc(p[0])+(used.includes(p)?' · al ingezet':'')+clubMarkup(p[0])+'</span>';b.prepend?.(portrait(p[0]))}b.onclick=()=>{if(onFootballerChosen)return onFootballerChosen(p);query.value=p[0];clearOptions();query.blur()};options.append(b)});linkClubs(options)}showBatch();options.onscroll=()=>{if(shown<hits.length&&options.scrollTop+options.clientHeight>=options.scrollHeight-60)showBatch()};options.more=showBatch
if(!hits.length)msg.textContent='Geen speler gevonden in deze selectie.'}
query.onkeydown=e=>{if(e.key==='Escape')clearOptions();if(hits.length&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();idx=idx<0&&e.key==='ArrowUp'?hits.length-1:(idx+(e.key==='ArrowDown'?1:-1)+hits.length)%hits.length;while(options.children.length<=idx&&options.children.length<hits.length)options.more();Array.from(options.children).forEach((b,i)=>b.className=i===idx?'active':'');options.children[idx].scrollIntoView({block:'nearest'})}}
pick.onsubmit=e=>{e.preventDefault();let p=selectedPlayer();if(!p){msg.textContent='Kies een speler uit de zoeklijst.';return}clearOptions();if(used.includes(p)){msg.textContent='Deze speler heb je al ingezet.';return}used.push(p);query.value="";move(p);query.blur()}

function updateRules(countdown,goalPoints,preview=false){
  if(!preview&&typeof rules!=='undefined'&&rules.open)return
  classicRules.hidden=countdown
  dartRules.hidden=!countdown
  if(countdown){
    dartTitle.textContent='Darten · '+goalPoints+' naar 0'
    const bust=goalPoints<87
    dartExample.textContent=goalPoints+' → '+(bust?goalPoints:goalPoints-87)
    dartCaption.textContent=bust?'No score':'−87'
    dartProgress.style.width=(bust?0:87/goalPoints*100)+'%'
  }else classicTitle.textContent='Klassiek · Doel '+goalPoints
}
function draw(stop=false,stopped=false){clubObserver?.disconnect();visibleClubs.clear();if(stop)return move(null);updateRules(darts,limit);clearOptions();let t=team[turn],multiPlay=team.length>1,valid=team.filter(x=>x.points<=limit),best=Math.max(...valid.map(x=>x.points)),winners=valid.filter(x=>x.points===best)
if(darts)winners=team.filter(x=>x.points===0)
if(done&&multiPlay&&winners.length)t=winners[0]
let d=remaining(t)
who.textContent=multiPlay?t.name+(done?' · eindscore':' is aan de beurt'):''
activeCard.className='hero tone'+(multiPlay?team.indexOf(t):0)+(multiPlay?' expanded':'')
score.textContent=t.points;target.textContent=darts?0:limit;bar.style.width=Math.min(100,(limit-d)/limit*100)+'%';bar.style.background=d<0?'#ffdc45':'var(--lime)'
left.textContent=d<0?(-d)+' boven het doel':d===0?'Precies raak!':(done?'Verschil van ':'Nog ')+d+(d===1?' punt':' punten')+(done?'':' te gaan')
heading.textContent=!done?'Kies een speler':multiPlay?(!winners.length?'Iedereen is af!':winners.length>1?'Gelijkspel · '+winners.map(x=>x.name).join(' en '):winners[0].name+' wint!'):d<0?'Je bent af!':d===0?'Bullseye! Je hebt gewonnen.':'Score vastgezet'
if(darts&&done&&!winners.length)heading.textContent='Geen winnaar · geen passende inzet meer'
const feedback=x=>recent?.player===x?recent.label:''
change.textContent=feedback(t)
const lastPoints=done&&!stopped&&multiPlay&&winners.length?Math.max(...team.map(x=>darts?x.points:-x.points)):null
const lost=x=>!stopped&&(x.status==='Af'||(lastPoints!==null&&!winners.includes(x)&&(darts?x.points:-x.points)===lastPoints))
stand.innerHTML=multiPlay?team.map((x,i)=>x===t?'':'<div class="person tone'+i+(lost(x)?' lost':'')+'" aria-label="'+esc(x.name+(x.status==='Af'?' af':'')).replaceAll('"','&quot;')+' '+x.points+'"><b>'+esc(x.name)+(x.status==='Af'?' · Af':lost(x)?' · Laatste':'')+'</b><strong>'+x.points+'</strong><small>'+feedback(x)+'</small></div>').join(''):''

result.className='';result.textContent=''
if(d<0||lastOut){result.className=d<0?'out':'out notice';result.textContent=multiPlay?(done&&!valid.length?'Iedereen is af':(lastOut||t.name)+' is af'):'Je bent af!'}
else if(d===0){result.className='win';result.textContent='Precies raak!'}
if(d<0)left.textContent=(-d)+((-d)===1?' punt':' punten')+' boven het doel'
if(!multiPlay&&d<0)heading.textContent='Nog een keer proberen?'
fitScore()
pick.hidden=done;again.hidden=!done;hold.hidden=darts;hold.disabled=done||!log.some(x=>x[0]===t.name&&x[2]!==null);count.textContent=log.length
query.placeholder='Zoek op voor- of achternaam'
const turnColors=new Map(team.map((player,i)=>[player.name,'tone'+i]))
list.innerHTML=log.map(([a,n,v,bust],i)=>'<div class="entry"><span class="turnNumber '+(turnColors.get(a)||'')+'">'+(log.length-i)+'</span><b>'+(multiPlay||a!==t.name?esc(a)+' · ':'')+esc(n)+(v===null?'':clubMarkup(n))+'</b><strong class="points">'+(v===null?'—':bust?'No score ('+v+')':(darts?'−':'+')+v)+'</strong></div>').join('')||'<div id="empty" class="muted">Nog geen beurten gespeeld.</div>'
category.textContent=(darts?'Darten '+limit+' · ':'')+categories[key][0];showMissed();linkClubs(list);if(done)linkClubs(missed)
renderReport(stopped)
}
