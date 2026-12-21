export function unpack(html,league){
const rows=[],table=html.split('<table class="items')[1]?.split('</tbody>')[0]||''
for(const part of table.split(/<td rowspan="?2"?>/i).slice(1)){
const name=part.match(/title="([^"]+)"/)?.[1]?.replaceAll('&amp;','&').replaceAll('&#039;',"'")
const tail=part.split('</table>')[1]?.split('</tr>')[0]||''
let nums=Array.from(tail.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g),m=>m[1].replace(/<[^>]+>/g,'').trim().replaceAll('.','')).slice(league?-4:-6)
if(name&&nums.length===(league?4:6)&&nums.every(x=>/^\d+$/.test(x)))rows.push([name,...nums.map(Number)])}
return rows}
