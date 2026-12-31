const db=OnlineLib.createClient('https://uamknjzazogmdubodrqw.supabase.co','sb_publishable_d6Nfeva4ZCbbXdtIaOb-UQ_P2z2uHg6',{auth:{detectSessionInUrl:false}})
const navPanel=document.getElementById('navigation')
document.addEventListener('click',e=>{
 if(!navPanel.contains(e.target)||e.target.closest('button'))navPanel.open=false
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')navPanel.open=false})
let room=null,channel=null,busy=false,reading=false,hosting=false
const localStart=start.onsubmit, localPick=pick.onsubmit
const storageKey='voetbal-kamer'
const invitePin=new URLSearchParams(location.search).get('join')
const say=text=>document.getElementById('connection').textContent=text
const resumeKey='voetbal-hervatten'
function clearResume(){
 sessionStorage.removeItem(resumeKey)
 resumeRoom.hidden=true
}
homeLogo.onclick=()=>{
 if(welcome.hidden)goHome.click()
 else window.scrollTo(0,0)
}
goHome.onclick=()=>{
 if(busy)return
 if(room){
   if(!room.watching&&!confirm('Terug naar het beginscherm? De spellobby blijft open en je blijft in de groep. Je kunt vanaf het beginscherm terugkeren.'))return
   sessionStorage.setItem(resumeKey,(room.watching?'watch:':'')+room.pin)
 }else if(!board.hidden&&!confirm('Terug naar het beginscherm? Je lokale spel gaat verloren.'))return
 leave()
}
function leave(){
 localStorage.removeItem(storageKey)
 location.replace(location.href.split(/[?#]/)[0])
}
async function rpc(action,pin,payload){
 const {data,error}=await db.rpc('voetbal',{action,pin,payload})
 if(error){
   if(error.code==='PGRST202')throw Error('Online spelen is nog niet ingericht. Voer supabase.sql uit in Supabase.')
   throw Error(error.code==='P0001'?error.message:'Verbinding met de spellobby mislukt. Probeer opnieuw.')
 }
 return data
}
async function refresh(){
 if(!room||busy||reading)return
 reading=true
 const currentRoom=room
 try{
   const next=await rpc(room.watching?'watch':'read',room.pin,{})
   if(currentRoom!==room)return
   if(!busy&&next.rev>room.rev)renderRoom(next)
   if(!busy)say('')
 }catch(e){
   if(currentRoom!==room||busy)return
   say(e.message)
   if(/gesloten|zit niet/.test(e.message)){
     localStorage.removeItem(storageKey)
     db.removeChannel(channel)
     room=null
     roomStats.close();roomStatsBtn.hidden=true
     board.hidden=waiting.hidden=spectator.hidden=endRound.hidden=forcePass.hidden=pickerSettings.hidden=fullScreenBtn.hidden=true
     if(scanDialog.open)scanDialog.close()
     roomTitle.textContent='Spellobby verlaten'
     lobby.open=true
     leaveBtn.onclick=leave;leaveBtn.textContent='Terug'
   }
 }finally{reading=false}
}
async function send(action,fields={},pin=room?.pin||''){
 if(busy)return
 busy=true
 joinError.textContent=hostError.textContent=''
 say('Bezig…')
 try{
   if(!room){
     const {data,error}=await db.auth.getSession()
     if(error)throw error
     if(!data.session){
       const auth=await db.auth.signInAnonymously()
       if(auth.error)throw auth.error
     }
   }
   if(action==='start'&&room?.config.challenge)fields.deck=makeDeck(room.config,room.config.clubPlayers||categories[room.config.key][1])
   let next=await rpc(action,pin,{...fields,rev:room?.rev})
   // A previous host session may still have a running or finished round.
   // Apply the submitted setup before rendering that session.
   const reuse=action==='create'&&next.resumed
   if(reuse){
     if(!next.host||!next.canConfigure)throw Error('Werk supabase.sql bij om je spellobby opnieuw in te stellen.')
     if(next.phase==='playing'&&!confirm('Er loopt nog een spel in je spellobby. Stop deze ronde en ga met dezelfde spelers terug naar de spellobby?'))return
     next=await rpc('configure',next.pin,{...fields,rev:next.rev})
   }
   if(action==='close'){channel?.send({type:'broadcast',event:'sync',payload:{}});leave();return}
   if(!room){
     channel=db.channel('voetbal-'+next.pin)
       .on('broadcast',{event:'sync'},refresh).subscribe(status=>{if(status==='SUBSCRIBED')refresh()})
   }
   if(!next.resumed&&!['watch','read'].includes(action))channel.send({type:'broadcast',event:'sync',payload:{}})
   if(['pick','pass','hold','stop','start','choose'].includes(action))query.value=''
   renderRoom(next)
   clearResume()
   localStorage.setItem(storageKey,(next.watching?'watch:':'')+next.pin)
   settings.close();joinDialog.close();say('')
   if(action==='create'||action==='configure'){
     lobby.open=true
     if(reuse){
       lobbyName.value=fields.name||''
       updateLobbyStart()
     }
     roomTitle.focus({preventScroll:true})
     lobby.scrollIntoView?.({block:'start'})
   }
 }catch(e){
   if(settings.open||joinDialog.open)say('')
   if(settings.open)hostError.textContent=e.message
   else if(joinDialog.open)joinError.textContent=e.message
   else say(e.message)
   if(['read','watch'].includes(action)&&!joinDialog.open&&/gesloten|zit niet/.test(e.message)){localStorage.removeItem(storageKey);clearResume()}
   if(room)setTimeout(refresh,1200)
 }finally{busy=false}
}
function renderRoom(next){
 clearSoloRank()
 const previous=room
 const {config,host,seat,phase,pin}=next
 const ranking=config.key==='top1000'||config.key==='top100'
 if(config.key==='top100'){
   const names=config.rankNames
   if(!Array.isArray(names)||![25,50,100].includes(config.goal)||names.length!==config.goal||
     !names.every(name=>typeof name==='string')||typeof config.rankTitle!=='string')throw Error('Ongeldige ranglijst.')
   categories.top100=[config.rankTitle,names.map((name,i)=>[name,i]),config.goal]
 }
 if(ranking&&!next.quiz)throw Error('Werk eerst supabase.sql bij om Top 1000 te spelen.')
 const challenge=challenges[config.challenge]
 setChallenge(challenge,config.survival,config.normalRanking)
 if(ranking)activeChallenge=config.key
 if(/^tm[1-9]\d{0,7}:[1-6]$/.test(config.key)){
   const rows=config.clubPlayers
   if(typeof config.clubName!=='string'||!Array.isArray(rows)||rows.length<2||rows.length>30000||
     !rows.every(r=>Array.isArray(r)&&typeof r[0]==='string'&&Number.isSafeInteger(r[1])&&r[1]>=0))throw Error('Ongeldige clubgegevens.')
   const col=Number(config.key.split(':')[1])
   categories[config.key]=[config.clubName+' · '+stats[col-1],rows,clubGoal(col),'Transfermarkt','']
 }
 if(!Object.hasOwn(categories,config.key))throw Error('Onbekende spelcategorie.')
 room=next
 roomStatsBtn.hidden=false
 if(roomStats.open)showRoomStats(next)
 document.body.classList.toggle('watching',!!next.watching)
 fullScreenBtn.hidden=!next.watching||!document.fullscreenEnabled
 pending++
 welcome.hidden=onlineBar.hidden=menu.hidden=true
 lobby.hidden=false
 board.hidden=phase==='lobby'
 if(!previous||previous.phase!==phase)lobby.open=board.hidden
 const count=next.playingCount??next.names.length
 spectator.hidden=!seat||seat<=count||board.hidden
 endRound.hidden=!host||phase!=='playing'||next.playingCount===undefined
 pickerSettings.hidden=config.randomRank||!ranking||!host||phase==='lobby'
 if(!pickerSettings.hidden)updatePicker(next,previous)
 waiting.hidden=false
 roomTitle.textContent=next.watching?'Kijkstand · '+pin:(host?'Spelleider':next.names[seat-1])+' · Spellobby'
 changeGame.hidden=!host||phase!=='done'||ranking||!!challenge
 restartRoom.hidden=!host
 leaveBtn.textContent=host?'Spellobby sluiten':'Verlaten'
 forcePass.hidden=!!challenge||ranking||!host||phase!=='playing'||seat===next.active
 {
   roomInfo.textContent=challenge?challenge.title+(config.challenge==='blind'?(config.normalRanking?' · Normaal':' · Blind'):'')+(config.survival?' · Survival':'')+' · '+categories[config.key][0]:ranking?categories[config.key][0]+(config.randomRank?' · Willekeurig':'')+' · Minimaal 2 spelers':categories[config.key][0]+' · '+(config.darts?'Darten vanaf ':'Doel ')+config.goal
   roomCode.textContent=pin.slice(0,3)+' '+pin.slice(3)
   qr.hidden=inviteDock.hidden=false
   updateInvite(next,previous)
   invite.textContent=next.watching&&phase==='lobby'?'Je kijkt mee. Wacht tot de spelleider start.':next.playingCount===undefined?'De spelleider moet eerst supabase.sql opnieuw uitvoeren voor de nieuwe spellobbyfuncties.':phase!=='lobby'?'Nieuwe deelnemers kijken mee tot de volgende ronde.':host?'Scan de QR-code of kies Deelnemen op '+location.host:'Je doet mee! Laat anderen deze QR-code scannen om ook mee te doen.'
   if(previous?.pin!==pin)OnlineLib.QRCode.toCanvas(qr,location.origin+location.pathname+'?join='+pin,{scale:10,margin:4,errorCorrectionLevel:'H',color:{dark:'#ffffff',light:'#00000000'}},error=>{
     if(error){qr.hidden=inviteDock.hidden=true;invite.textContent='Gebruik de spelcode om mee te doen.';return}
   })
   roster.replaceChildren()
   next.names.forEach((name,i)=>{
     const row=document.createElement('div')
     row.className='entry'
     const label=document.createElement(i+1===seat?'strong':'span')
     label.textContent=name+(i+1===seat?' · jij':'')+(phase!=='lobby'&&i>=count?' · volgende ronde':'')
     row.append(label)
     if(host&&i+1!==seat){
       const btn=document.createElement('button')
       btn.type='button'
       btn.title=name+' verwijderen'
       btn.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7"/></svg>'
       btn.setAttribute('aria-label',name+' verwijderen')
       btn.onclick=()=>{if(confirm(name+' uit de spellobby verwijderen?'))send('remove',{index:i})}
       row.append(btn)
     }
     roster.append(row)
     if(!previous?.names.includes(name))microEnter(row)
   })
   lobbyHost.hidden=beginBtn.hidden=!host||phase!=='lobby'
   if(!lobbyHost.hidden){
     if(previous?.phase!=='lobby')lobbyName.value=seat?next.names[seat-1]:''
     updateLobbyStart()
   }
   if(phase==='lobby'){query.value='';clearOptions();updateRules(config.darts,config.goal);return}
 }
 key=config.key;players=categories[key][1];limit=config.goal;darts=config.darts
 if(challenge)return renderChallenge(next)
 if(ranking)return renderRanking(next,previous)
 rankPanel.hidden=true
 activeCard.hidden=stand.hidden=skipBtn.hidden=document.getElementById('history').hidden=false
 onFootballerChosen=null
 throwBtn.textContent='Inzetten'
 query.placeholder='Zoek op voor- of achternaam'
 team=next.names.slice(0,count).map(name=>({name,points:darts?limit:0,status:'',before:null}))
 used=[];log=[];recent=null;lastOut=''
 for(const m of next.moves){
   const t=team[m.seat-1]
   recent=null;lastOut=''
   if(m.seat===null){
     const former=m.former+' (vertrokken)'
     if(m.action==='pick'){
       const p=players[m.idx]
       used.push(p)
       log.unshift([former,p[0],p[1],m.bust])
     }else if(m.action==='pass')log.unshift([former,'Gepast',null])
     continue
   }
   if(m.action==='hold'){t.status='Gestopt';continue}
   if(m.action==='pass'){log.unshift([t.name,'Gepast',null]);continue}
   const p=players[m.idx]
   used.push(p)
   t.before=remaining(t)
   recent={player:t,from:t.points,label:m.bust?'No score · '+p[1]:(darts?'−':'+')+p[1]}
   if(!m.bust)t.points+=darts?-p[1]:p[1]
   t.status=remaining(t)<0?'Af':remaining(t)===0?'Precies raak':''
   if(t.status==='Af')lastOut=t.name
   log.unshift([t.name,p[0],p[1],m.bust,m.ms])
 }
 turn=next.active-1;done=phase==='done'
 const mine=seat===next.active
 draw(false,config.stopped)
 if(config.stopped){
   heading.textContent='Ronde gestopt door de spelleider'
   result.textContent='';result.className=''
 }
 hold.textContent='Score vastzetten'
 pick.hidden=done||!mine
 again.hidden=!done||!host
 if(!mine||done||previous?.phase!=='playing'||previous.seat!==previous.active){query.value='';clearOptions()}
 playPanel.hidden=!done&&!mine
 if(playPanel.hidden)heading.textContent=''
 if(team.length===1&&done)who.textContent=team[0].name+' · eindscore'
 if(!done){
   who.textContent=mine?'Jij bent aan de beurt':team[turn].name+' is aan de beurt'
   if(seat&&seat<=count&&!mine){
     const tile=stand.querySelector('.tone'+(seat-1))
     tile.classList.add('mine')
     tile.querySelector('b').textContent+=' (jij)'
   }
   if(mine&&query.value)query.oninput()
 }
 if(previous?.phase==='playing'&&next.moves.length>previous.moves.length&&previous.names.length===next.names.length){
   animateTurn(team[previous.active-1])
 }else if(previous?.phase!==phase)microEnter(board)
}
roomStatsBtn.onclick=()=>{
 if(!room)return
 showRoomStats(room)
 roomStats.showModal()
 roomStats.scrollTop=0
}
statsClose.onclick=()=>roomStats.close()
statsFilter.onchange=()=>{if(room)showRoomStats(room)}
changeGame.onclick=restartRoom.onclick=()=>browseGames(true)
start.onsubmit=e=>{
 e.preventDefault()
 if(settings.dataset.step==='goal')return showStep('players')
 if(settings.dataset.step!=='players'||submitGame.disabled)return
 if(!hosting){
   hostError.textContent=''
   if(!num.disabled&&!num.reportValidity())return
   if(['top100','top1000'].includes(variant.value)){
     const people=Array.from(names.children,x=>x.value.trim()||x.placeholder)
     if(new Set(people.map(n=>n.toLowerCase())).size!==people.length){
       hostError.textContent='Kies verschillende namen.'
       return
     }
     const pool=soloPool(variant.value,mode.value)
     if(!pool.length){hostError.textContent='Kies een andere statistiek.';return}
     clearSoloRank()
     return startSoloRank(pool,rankStyle.value==='random',people.length?people:['Jij'])
   }
   clearSoloRank()
   if(challenges[variant.value])return startChallenge()
   localStart(e)
   if(!settings.open)setChallenge(null)
   if(!settings.open){welcome.hidden=true;board.hidden=false;fitScore()}
   return
 }
 if(room&&!room.canConfigure){hostError.textContent='Voer eerst de nieuwe supabase.sql uit om in deze spellobby van spel te wisselen.';return}
 if(room?.phase==='playing'&&!confirm('Het huidige spel stopt. Terug naar de lobby met dezelfde spelers?'))return
 if(variant.value==='top100'){
   const pool=soloPool('top100',mode.value).sort((a,b)=>a.player[0].localeCompare(b.player[0],'nl'))
   if(!pool.length)return
   return send(room?'configure':'create',{
     name:hostName.value.trim(),key:'top100',darts:false,goal:pool.length,
     randomRank:rankStyle.value==='random',rankTitle:selectionSummary.textContent,
     rankNames:pool.map(p=>p.player[0]),scores:pool.map(p=>p.rank)
   })
 }
 const rank=variant.value==='top1000'
 const selected=rank?'top1000':mode.value
 if(!selected)return
 const checked=categories[selected].checked
 const roomKey=checked&&!selected.startsWith('tm')?(selected==='bosch'?'tm404:2':'tm'+selected):selected
 return send(room?'configure':'create',{
   randomRank:rank&&rankStyle.value==='random'||undefined,
   name:hostName.value.trim(),key:roomKey,normalRanking:isNormalRanking()||undefined,survival:isSurvival()||undefined,challenge:challenges[variant.value]?variant.value:undefined,goal:challenges[variant.value]?challengeLength():rank?1000:+variant.value||+goal.value,
   ...(roomKey.startsWith('tm')?{clubName:labels[selected][1],clubPlayers:categories[selected][1].map(([n,v])=>[n,v])}:{}),
   darts:!rank&&!!+variant.value,scores:categories[selected][1].map(p=>p[1])
 })
}
function pinDigits(text){
 return text.replace(/[^0-9]/g,'').slice(0,6)
}
function formatPin(event){
 const raw=roomPin.value
 const digits=pinDigits(raw)
 const before=pinDigits(raw.slice(0,roomPin.selectionStart)).length
 const deleting=event?.inputType?.startsWith('delete')
 const spaced=digits.length>3||(digits.length===3&&!deleting)
 roomPin.value=spaced?digits.slice(0,3)+' '+digits.slice(3):digits
 const caret=before+(spaced&&(before>3||before===3&&!deleting)?1:0)
 roomPin.setSelectionRange(caret,caret)
}
roomPin.oninput=formatPin
function openJoin(watch){
 formatPin()
 nickname.disabled=nickname.hidden=nicknameLabel.hidden=watch
 watchInfo.hidden=!watch
 joinTitle.textContent=watch?'Meekijken':'Deelnemen'
 joinSubmit.textContent=watch?'Meekijken':'Meedoen'
 joinError.textContent=''
 const focusName=!watch&&/^[0-9]{6}$/.test(pinDigits(roomPin.value))
 nickname.autofocus=focusName
 joinDialog.showModal()
 ;(focusName?nickname:roomPin).focus()
}
joinBtn.onclick=()=>openJoin(false)
watchBtn.onclick=()=>openJoin(true)
joinForm.onsubmit=e=>{
 e.preventDefault()
 const pin=pinDigits(roomPin.value)
 if(pin.length!==6)return
 return nickname.disabled?send('watch',{},pin):send('join',{name:nickname.value.trim()},pin)
}
fullScreenBtn.onclick=async()=>{
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
 }catch{say('Volledig scherm is niet beschikbaar in deze browser.')}
}
document.addEventListener('fullscreenchange',()=>{
 fullScreenBtn.textContent=document.fullscreenElement?'Volledig scherm verlaten':'Volledig scherm'
})
function updateLobbyStart(){
 const name=lobbyName.value.trim()
 const others=room.names.filter((_,i)=>i+1!==room.seat)
 const total=others.length+Number(!!name)
 const minimum=['top100','top1000'].includes(room.config.key)?2:1
 const changed=name!==(room.names[room.seat-1]||'')
 let issue=''
 if(changed&&!room.canEditHost)issue='Voer eerst de nieuwe supabase.sql uit om je naam hier te wijzigen.'
 else if(total>maxPlayers)issue='Er spelen al 30 mensen mee. Laat je naam leeg om alleen het scorebord te tonen.'
 else if(name&&others.some(n=>n.toLowerCase()===name.toLowerCase()))issue='Deze naam is al in gebruik.'
 lobbyHint.textContent=issue||(name?'Je speelt mee als '+name+'.':'Laat leeg voor alleen het scorebord.')
 beginBtn.disabled=!!issue||total<minimum
 beginBtn.textContent='Start spel · '+total+(total===1?' speler':' spelers')
}
lobbyName.oninput=updateLobbyStart
lobbyName.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();beginBtn.click()}}
beginBtn.onclick=()=>room.config.challenge&&(!room.quiz||(room.config.normalRanking&&!room.quiz.supportsRanking)||(room.config.survival&&!room.quiz.supportsSurvival))?say('Voer eerst de nieuwe supabase.sql uit.'):send('start',{hostName:lobbyName.value.trim()})
leaveBtn.onclick=()=>{
 if(room.host){if(confirm('Spellobby voor iedereen sluiten?'))send('close')}
 else leave()
}
endRound.onclick=()=>{if(confirm(room.config.challenge?'Spel stoppen zonder de antwoorden te tonen?':room.quiz?'Ronde stoppen zonder de namen te onthullen?':'Ronde voor iedereen stoppen en de eindstand tonen?'))send('stop')}
forcePass.onclick=()=>{if(confirm('Beurt van '+team[turn].name+' overslaan?'))send('pass')}
skipBtn.onclick=()=>room?send('pass'):passTurn()
hold.onclick=()=>room?send('hold'):draw(true)
again.onclick=()=>room?send('start'):resetGame()
pick.onsubmit=e=>{
 if(soloRank){
   e.preventDefault()
   return soloChoose(selectedPlayer())
 }
 if(!room)return localPick(e)
 e.preventDefault()
 if(room.seat!==room.active||done)return
 const p=selectedPlayer()
 if((key==='top1000'||key==='top100')&&p)return chooseRankPlayer(p)
 if(!p||used.includes(p)){msg.textContent=p?'Deze speler is al ingezet.':'Kies een speler uit de zoeklijst.';return}
 send('pick',{index:players.indexOf(p)})
}
setInterval(()=>{if(!document.hidden)refresh()},5000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
const savedPin=localStorage.getItem(storageKey)
if(invitePin&&invitePin!==savedPin){roomPin.value=invitePin;joinBtn.click()}
else if(savedPin?.startsWith('watch:'))send('watch',{},savedPin.slice(6))
else if(savedPin)send('read',{},savedPin)
else{
 const resume=sessionStorage.getItem(resumeKey)
 if(resume&&/^(watch:)?\d{6}$/.test(resume)){
   const pin=resume.slice(-6)
   resumeRoom.textContent='Terug naar spellobby '+pin
   resumeRoom.hidden=false
   resumeRoom.onclick=()=>send(resume.startsWith('watch:')?'watch':'read',{},pin)
 }
}

function setupInstall(){
 const standalone=window.matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)')
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 installInfo.hidden=!ios
 if(ios)installApp.setAttribute('aria-label','Informatie over Voetbaldarts installeren op je beginscherm')
 const android=/Android/.test(navigator.userAgent)
 let promptEvent,installed=false
 function update(){
   installApp.hidden=installed||standalone.matches||navigator.standalone===true||!(ios||android||promptEvent)
 }
 window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault()
   promptEvent=event
   update()
 })
 window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;update()})
 standalone.addEventListener?.('change',update)
 installApp.onclick=async()=>{
   if(promptEvent){
     const event=promptEvent
     promptEvent=null
     try{
       await event.prompt()
       installed=(await event.userChoice).outcome==='accepted'
       update()
       return
     }catch{}
   }
   installSteps.textContent=ios&&/CriOS/i.test(navigator.userAgent)?
     'Tik in Chrome op het deel-icoon en daarna op ‘Toon meer’. Scrol omlaag, kies ‘Zet op beginscherm’ en tik op ‘Voeg toe’.':
     ios?
     'Open deze pagina in Safari. Tik op Deel, kies ‘Zet op beginscherm’ en tik op ‘Voeg toe’. Laat ‘Open als webapp’ aan als je die optie ziet.':
     'Open het browsermenu en kies ‘App installeren’ of ‘Toevoegen aan startscherm’. Bevestig met ‘Installeren’ of ‘Toevoegen’.'
   installHelp.showModal()
 }
 update()
}
if(location.protocol==='https:'||location.hostname==='localhost')setupInstall()
