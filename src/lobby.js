zoomInvite.onclick=()=>{
 if(scanDialog.open)return scanDialog.close()
 largePin.textContent=roomCode.textContent
 scanMount.append(scanStage)
 zoomInvite.setAttribute('aria-label','Vergrote QR-code sluiten')
 scanDialog.showModal()
 closeScan.focus()
}
closeScan.onclick=()=>scanDialog.close()
scanDialog.addEventListener('close',()=>{
 inviteDock.append(scanStage)
 zoomInvite.setAttribute('aria-label','QR-code op volledig scherm')
 if(lobby.open)zoomInvite.focus({preventScroll:true})
})
let arrivalTimer
function updateInvite(next,previous){
 if(scanDialog.open&&(next.phase!==previous?.phase||next.pin!==previous?.pin))scanDialog.close()
 const sameRoom=previous?.pin===next.pin
 if(sameRoom&&next.names.length===previous.names.length&&next.names.every((n,i)=>n===previous.names[i]))return
 if(!sameRoom||next.names.length<=previous.names.length){
   clearTimeout(arrivalTimer)
   scanStage.classList.remove('joined')
   arrival.textContent=''
   return
 }
 const joined=next.names.filter(n=>!previous.names.includes(n))
 if(!joined.length)return
 arrival.textContent=joined.length===1?joined[0]+' doet mee!':joined.length+' nieuwe spelers!'
 scanStage.classList.add('joined')
 microEnter(arrival,0,true)
 clearTimeout(arrivalTimer)
 arrivalTimer=setTimeout(()=>{
   scanStage.classList.remove('joined')
   arrival.textContent=''
 },2800)
}
