import worker from './dist/server/index.js'
import assert from 'node:assert/strict'
const h=await (await worker.fetch(new Request('https://test/'),{})).text()
const css=h.split('<style>')[1].split('</style>')[0]
assert.doesNotMatch(css,/gradient\s*\(/i)
for(const [,property,value] of css.matchAll(/(?:^|[;{])\s*((?:margin|padding|gap|row-gap|column-gap)(?:-[a-z-]+)?):([^;}]+)/g)){
  for(const [,size] of value.matchAll(/([\d.]+)px/g)){
    assert.equal(Number(size)%4,0,property+' '+value)
  }
}
for(const [,step,size] of css.matchAll(/--space-(\d+):\s*(\d+)px/g)){
  assert.equal(Number(step)%4,0)
  assert.equal(step,size)
}
globalThis.Option=class{constructor(t,v){this.value=v}}
globalThis.document={createElement:()=>({})}
for(let [,id] of h.matchAll(/id="(\w+)"/g))globalThis[id]={style:{},value:'',focus(){},blur(){},add(o){if(!this.value)this.value=o.value},replaceChildren(){this.children=[];this.value=''},append(){},close(){},showModal(){},children:[]}
const net=globalThis.fetch
globalThis.fetch=async()=>Response.json({rows:[],stale:true})
globalThis.setInterval=()=>{}
eval(h.split('<script>')[1].split('</script>')[0]+`
assert.equal(players.length,5227);assert.equal(players.find(p=>p[0]==='Dennis Bergkamp')[1],87);assert(players.some(p=>p[1]===0));for(const k of ['topscere','topscec','totalCL','totalNL2','totalL1','totalIT1','totalES1','totalFR1']){assert(categories[k][1].some(p=>p[1]===0),k);assert(categories[k][1].every(p=>Number.isInteger(p[1])),k)}assert.equal(categories.topscere[1].length,8150);setup();assert.equal(mode.value,'career');filterStats('Land','Brazilië');assert.equal(mode.value,'3439:1');assert.equal(categories['3439:1'][1][0][1],143);assert.equal(categories['610:2'][1].find(p=>p[0]==='Johan Cruijff')[1],270)
let e={preventDefault(){}}
const originalRandom=Math.random
Math.random=()=>0
function play(value){query.value=value;pick.onsubmit(e)}
function game(k,g){names.children=[{value:'Daan'},{value:'Sam'}];mode.value=k;goal.value=g;start.onsubmit(e)}
for(let [id,n,g] of [['ES1','Lionel Messi',474],['CL','Cristiano Ronaldo',140],['NL2','Ruud van Nistelrooy',17],['NL2','Gerald Sibon',34],['FR1','Roger Courtois',202],['FR1','Raymond Kopa',75],['IT1','Francesco Totti',250],['L1','Gerd Müller',365],['FR1','Delio Onnis',299]]){let a=categories['total'+id][1];assert.equal(a.find(p=>p[0]===n)[1],g);console.log(id,a.length,n,g)}
assert.equal(categories.totalCL[1].find(p=>p[0]==='Kylian Mbappé')[1],78)
assert.equal(totals('CL',seed.liveCL).find(p=>p[0]==='Kylian Mbappé')[1],78)
game('totalES1',500);assert(stand.innerHTML.includes('Sam'));assert(!stand.innerHTML.includes('Daan'));assert(!stand.innerHTML.includes('Wacht'));query.value='Lionel Messi';query.oninput();assert.equal(throwBtn.disabled,false);query.value=' ';query.oninput();assert(throwBtn.disabled);assert(throwBtn.disabled);passTurn();assert.equal(turn,1);assert.equal(used.length,0);assert(stand.innerHTML.includes('Daan'));assert(!stand.innerHTML.includes('Sam'));play('Lionel Messi');assert.equal(team[1].points,474);assert.equal(turn,0);passTurn();assert.equal(turn,1);assert(throwBtn.disabled)
game('caps',100);play('Dennis Bergkamp');assert.equal(turn,1);play('Dennis Bergkamp');assert.equal(turn,1);play('Wesley Sneijder');assert.equal(turn,0);draw(true);assert.equal(heading.textContent,'Daan wint!')
game('bosch',70);play('Stefan Jansen');play('Wim van der Horst');assert(done&&heading.textContent.startsWith('Gelijkspel'))
for(let n=2;n<=8;n++){
names.children=Array.from({length:n},(_,i)=>({value:'Test'+i}));mode.value='career';goal.value=100;start.onsubmit(e)
for(let i=0;i<n;i++){assert.equal(turn,i);assert.equal((stand.innerHTML.match(/class="person /g)||[]).length,n-1);assert(!stand.innerHTML.includes('Wacht'));assert(who.textContent.includes(team[i].name));for(let j=0;j<n;j++)assert.equal(stand.innerHTML.includes(team[j].name),i!==j);passTurn()}}
categories.fixture=['Test',[['Groot',96],['Twintig',20],['Vijf',5],['Vier',4],['Drie',3],['Een',1]],100,'Test',''];labels.fixture=['Test','Test','Test','']
for(const n of [501,301,101]){
  variant.value=String(n);game('fixture',100)
  assert.equal(team[0].points,n);assert(hold.hidden);assert.equal(target.textContent,0)
  assert(classicRules.hidden&&!dartRules.hidden)
  assert.equal(dartExample.textContent,n+' → '+(n-87))
}
play('Groot');assert.equal(team[0].points,5);assert(stand.innerHTML.includes('−96'))
passTurn();play('Twintig');assert.equal(team[0].points,5);assert.equal(turn,1)
assert(stand.innerHTML.includes('No score'));assert(!team[0].status)
passTurn();play('Vijf');assert(done);assert.equal(heading.textContent,'Daan wint!')
assert(!missed.hidden);assert(missed.innerHTML.includes('Vier'));assert(!missed.innerHTML.includes('Vijf'))
resetGame();assert.equal(team[0].points,101);assert(missed.hidden)
variant.value='classic';game('fixture',10);play('Twintig')
assert(!classicRules.hidden&&dartRules.hidden)
assert(stand.innerHTML.includes('lost'));assert(stand.innerHTML.includes('+20'))
play('Vier');assert(stand.innerHTML.includes('lost'));draw(true);assert.equal(heading.textContent,'Sam wint!')
variant.value='1';game('fixture',1)
play('Groot');play('Vier');play('Een')
assert(done&&heading.textContent==='Daan wint!')
variant.value='classic';game('131:1',500)
play('Rodrí')
assert.equal(team[0].points,5,'Accents must distinguish Rodrí from Rodri')
play('Rodri (3)')
assert.equal(team[1].points,8)
variant.value='3';game('fixture',3)
play('Een');play('Drie')
assert(done&&heading.textContent==='Sam wint!')
variant.value='4';game('fixture',4)
play('Drie');play('Een');play('Vier')
assert(done&&heading.textContent.includes('Geen winnaar'))
variant.value='classic'
categories.fixture[1]=[['Maximum',180],['Te hoog',181],['Laag',1]]
for(const value of [101,301,501,701]){
  variant.value=String(value);game('fixture',value)
  play('Te hoog')
  assert(log[0][3])
  assert.equal(used.length,1);assert.equal(log.length,1);assert.equal(turn,1)
  assert.equal(team[0].points,value)
  play('Maximum')
  assert.equal(team[1].points,value<180?value:value-180)
  assert.equal(turn,0)
  play('Laag')
  assert(done&&!missed.innerHTML.includes('Te hoog'))
}
variant.value='classic';game('fixture',500);play('Te hoog')
assert.equal(team[0].points,181)
Math.random=()=>0.99;game('fixture',500);assert.equal(turn,1)
Math.random=originalRandom
// Check points, turn order and end conditions against an independent model.
let seedValue=107
function randomInt(n){seedValue=(1664525*seedValue+1013904223)>>>0;return seedValue%n}
for(let round=0;round<160;round++){
  const n=1+round%8,down=round%16<8,goalValue=1+randomInt(65)
  const pool=Array.from({length:18},(_,i)=>['Test '+i,randomInt(23)])
  const points=Array(n).fill(down?goalValue:0)
  categories.fixture[1]=pool.slice()
  names.children=points.map((_,i)=>({value:'Test'+i}))
  mode.value='fixture';variant.value=down?String(goalValue):'classic';goal.value=goalValue
  start.onsubmit(e)
  let active=turn
  while(pool.length){
    const [[name,value]]=pool.splice(randomInt(pool.length),1)
    assert.equal(turn,active)
    play(name)
    if(!down)points[active]+=value
    else if(value<=points[active])points[active]-=value
    assert.deepEqual(team.map(t=>t.points),points)
    const end=down?points.includes(0)||!pool.some(([,v])=>v>0&&points.some(p=>p>=v)):points.every(p=>p>=goalValue)||!pool.length
    assert.equal(done,end)
    if(end)break
    do{active=(active+1)%n}while(!down&&points[active]>=goalValue)
  }
}
variant.value='classic'
assert(!canCheckout([['a',2],['b',5],['c',181]],4))
assert(canCheckout([['a',2],['b',2],['c',181]],4))
assert(!canCheckout([['a',182],['b',180]],182))
assert(canCheckout([['a',1],['b',180]],181))
assert(!canCheckout([['a',1]],100000))
const round=roundStats([{name:'Sam',points:60},{name:'Noa',points:0}],
 [['Noa','Win',100,false,3500],['Sam','Too much',120,true,400],['Noa','Gepast',null],['Sam','First',40,false,1800]],true,100)
assert.equal(round.best.name,'Noa')
assert.equal(round.fastest.ms,1800)
assert.equal(round.rows[1].avg,'20')
assert.equal(round.rows[1].busts,1)
assert.deepEqual(round.rows[1].line,[100,60,60])
assert.equal(round.rows[0].throws,1)
delete categories.fixture

game('418:1',741);const starter=turn;play('Raúl');assert.equal(team[starter].points,741);console.log('OK',keys.length,category.textContent)
`)
globalThis.fetch=net
if(process.argv[2])for(let id of ['liveNL2','liveCL','liveES1','liveL1','liveIT1','liveFR1']){let res=await worker.fetch(new Request('https://test/stats/'+id),{});console.log(id,res.status,(await res.json()).rows?.length)}

