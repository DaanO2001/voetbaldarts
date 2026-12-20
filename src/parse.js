
const clean=s=>s.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/\s+/g,' ').trim()
function parse(h,b=false){
let data=[]
if(b){for(let row of h.split(/<tr class="(?:odd|even)">/).slice(1)){let n=row.match(/<img [^>]*?title="([^"]+)"/)?.[1],v=clean(row.split('</tr>').slice(0,3).join('')).match(/ (\d+)$/);if(n&&v)data.push([clean(n),+v[1]])}}
else for(let row of h.split('</table>').sort((a,b)=>b.length-a.length)[0].split(/<tr[ >]/i)){let m=clean(row).match(/^\d+\. (.+?) (\d+) (\d+)$/);if(m)data.push([m[1],+m[2],+m[3]])}
return data}

