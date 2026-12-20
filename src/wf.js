const leagues={NL2:'co50/netherlands-eerste-divisie',ES1:'co97/spain-primera-division',L1:'co12/germany-bundesliga',IT1:'co111/italy-serie-a',FR1:'co71/france-ligue-1',CL:'co19/uefa-champions-league'}
const baseWF='https://www--worldfootball--net.c.hs-data.com'
function extractWF(h){
let result=new Map
for(let r of h.slice(h.indexOf('person_stats-score-sum')).split('</tbody>')[0].split('</tr>')){
let m=r.match(/person-name person-name-list"><a href="\/person\/pe(\d+)\/[^>]*>([^<]*)<\/a>/),g=r.match(/person_stats-score-sum[^>]*>(\d+)</)
if(!m||!g)continue
let name=m[2].replace(/&#0?39;|&apos;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
let p=result.get(m[1])||[m[1],name,0];p[2]+=+g[1];result.set(m[1],p)}
return [...result.values()]}
