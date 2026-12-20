const catalog={}
for(const [group,raw] of Object.entries({
Club:'Ajax|ajax-amsterdam|610;PSV|psv-eindhoven|383;Feyenoord|feyenoord-rotterdam|234;FC Den Bosch|fc-den-bosch|404;AZ|az-alkmaar|1090;FC Utrecht|fc-utrecht|200;FC Twente|fc-twente-enschede|317;Real Madrid|real-madrid|418;FC Barcelona|fc-barcelona|131;Arsenal|fc-arsenal|11;Liverpool|fc-liverpool|31;Manchester United|manchester-united|985;Manchester City|manchester-city|281;Chelsea|fc-chelsea|631;Tottenham Hotspur|tottenham-hotspur|148;Bayern München|fc-bayern-munchen|27;AC Milan|ac-mailand|5;Juventus|juventus-turin|506;Paris Saint-Germain|paris-saint-germain|583;Borussia Dortmund|borussia-dortmund|16',
Land:'Nederland|niederlande|3379;Brazilië|brasilien|3439;Argentinië|argentinien|3437;België|belgien|3382;Frankrijk|frankreich|3377;Engeland|england|3299;Duitsland|deutschland|3262;Italië|italien|3376;Portugal|portugal|3300;Spanje|spanien|3375;Marokko|marokko|3575;Uruguay|uruguay|3449',
Competitie:'Premier League|premier-league|GB1;Eredivisie|eredivisie|NL1;Champions League|uefa-champions-league|CL;LaLiga|laliga|ES1;Serie A|serie-a|IT1;Bundesliga|bundesliga|L1;Ligue 1|ligue-1|FR1;Eerste Divisie|keuken-kampioen-divisie|NL2'})){
for(const item of raw.split(';')){const [name,slug,id]=item.split('|'),league=group==='Competitie'
catalog[id]={name,group,url:'https://www.transfermarkt.nl/'+slug+(league?'/ewigetorschuetzen/wettbewerb/':'/rekordspieler/verein/')+id,league}}
}
function unpack(html,league){
const rows=[],table=html.split('<table class="items')[1]?.split('</tbody>')[0]||''
for(const part of table.split(/<td rowspan="?2"?>/i).slice(1)){
const name=part.match(/title="([^"]+)"/)?.[1]?.replaceAll('&amp;','&').replaceAll('&#039;',"'")
const tail=part.split('</table>')[1]?.split('</tr>')[0]||''
let nums=Array.from(tail.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g),m=>m[1].replace(/<[^>]+>/g,'').trim().replaceAll('.','')).slice(league?-4:-6)
if(name&&nums.length===(league?4:6)&&nums.every(x=>/^\d+$/.test(x)))rows.push([name,...nums.map(Number)])}
return rows}
