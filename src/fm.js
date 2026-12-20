const fm={NL2:[111,'eerste-divisie'],ES1:[87,'laliga'],FR1:[53,'ligue-1'],IT1:[55,'serie'],L1:[54,'bundesliga'],CL:[42,'champions-league']}
function fromFM(h){return JSON.parse(h.split('id="__NEXT_DATA__"').at(-1).split('>')[1].split('</')[0]).props.pageProps.data}
async function seasonFM(id,season){
let [league,slug]=fm[id],url='https://www.fotmob.com/en-GB/leagues/'+league+'/stats/season/'+season+'/players/'
let get=async stat=>fromFM(await read(url+stat+'/'+slug))
let m=await get('mins_played'),g=await get('goals')
if(m.statsData.length<200||g.statsData.length<50||m.currentSeasonId!=season||g.currentSeasonId!=season)throw Error('Onvolledig')
let goals=new Map(g.statsData.map(x=>[x.id,x.statValue.value]))
return m.statsData.map(x=>[x.name,x.substatValue.value,x.statValue.value,0,goals.get(x.id)||0])}
const current={NL2:1000001307,ES1:38843,FR1:1000001834,IT1:36072,L1:1000001451,CL:47760}
