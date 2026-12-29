let activeChallenge
const ruleExamples={
  top100:['Raad de plek','18','20','2','Jouw gok','Echte plek','Verschil','Je zit er 2 plekken naast'],
  closest:['Doel · 50 goals','47','50','54','3 ernaast','Doel','4 ernaast','47 wint deze vraag · 3 strafpunten'],
  top1000:['Raad de plek','18','20','25','Sam','Echte plek','Daan','Sam wint · 2 plekken verschil'],
  higher:['Premier League · Goals','87','↑','175','Bergkamp','Hoger','Henry','Hoger gekozen · +1 punt'],
  survival:['Nog twee spelers','2','→','1','In het spel','Eén fout','Over','Sam ✓ wint   ·   Daan ✕ valt af']
}
function drawRules(){
  rules.scrollTop=0
  const id=ruleMode.value
  const scoreGame=id==='classic'||id==='darts'
  scoreRules.hidden=!scoreGame
  rankRules.hidden=id!=='top1000'
  challengeRules.hidden=scoreGame||!rankRules.hidden
  ruleDemo.hidden=scoreGame
  ruleDemo.replaceChildren()
  if(scoreGame){
    updateRules(id==='darts',id===ruleMode.dataset.initial?Number(ruleMode.dataset.goal):id==='classic'?100:501,true)
    return
  }
  challengeRules.textContent=id==='top100'?'Alleen spelers met een score boven nul tellen mee. Je speelt automatisch de grootste lijst die past (Top 100, 50 of 25). De hoogste waarde staat op 1. Bij gelijke waarden delen spelers een plek, bijvoorbeeld 1, 2, 2, 4. Kies zelf een naam of krijg een willekeurige speler en raad de plek. Hoe lager je gemiddelde afwijking, hoe beter.':id==='normal'?normalRules:id==='survival'?survivalRules:challenges[id]?.rules||''
  const example=ruleExamples[id]
  if(example){
    const [title,a,b,c,x,y,z,result]=example
    ruleDemo.innerHTML='<b>'+title+'</b><div class="ruleSteps">'+
      [a,b,c].map((v,i)=>'<div><strong>'+v+'</strong><span>'+[x,y,z][i]+'</span></div>').join('')+
      '</div><div class="ruleResult">'+result+'</div>'
  }else{
    const blind=id==='blind'
    ruleDemo.innerHTML='<b>'+(blind?'Eén voor één · plek staat vast':'Alle vijf zichtbaar · schuif met ↑ ↓')+'</b>'+
      '<div class="ruleList">'+['Henry','Bergkamp','Kane','Rooney','Lampard'].map((name,i)=>
        '<div><strong>'+(i+1)+'</strong><span>'+(blind&&i!==1?'Vrij':name)+'</span><b>'+(blind?(i===1?'Vast':''):'↑ ↓')+'</b></div>').join('')+
      '</div><div class="ruleResult">Bergkamp op 2, werkelijk 5 · 3 strafpunten</div>'
  }
  rules.scrollTop=0
}
function openRules(id,goalPoints){
  ruleMode.value=ruleMode.dataset.initial=id
  ruleMode.dataset.goal=goalPoints
  drawRules()
  rules.showModal()
}
ruleMode.onchange=drawRules
rulesBtn.onclick=()=>{
  const config=room?.config
  openRules(activeChallenge||((config?.darts??darts)?'darts':'classic'),config?.goal??limit)
}
setupRules.onclick=()=>openRules(isNormalRanking()?'normal':isSurvival()?'survival':+variant.value?'darts':variant.value,+variant.value||+goal.value||100)
rules.addEventListener('close',()=>updateRules(room?.config.darts??darts,room?.config.goal??limit))
