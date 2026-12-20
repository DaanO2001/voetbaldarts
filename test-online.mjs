import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
await db.exec("create role anon;create role authenticated;create schema auth;create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;")
await db.exec(readFileSync('supabase.sql','utf8').replace(/^\uFEFF/,''))
await db.exec('set role authenticated')
let pin='',rev=0
async function call(id,action,payload={}){
 await db.exec("set test.uid='00000000-0000-0000-0000-00000000000"+id+"'")
 const result=(await db.query('select public.voetbal($1,$2,$3) as room',[action,pin,JSON.stringify({rev,...payload})])).rows[0].room
 pin=result.pin;rev=result.rev
 return result
}
for(const darts of [true,false]){
 await call(1,'create',{goal:101,darts,scores:[96,20,5,4]})
 await call(2,'join',{name:'Sam'})
 await assert.rejects(call(3,'join',{name:'sam'}))
 await call(3,'join',{name:'Daan'})
 await assert.rejects(call(2,'start'))
 await call(1,'start')
 await assert.rejects(call(4,'read'))
 await assert.rejects(call(3,'pick',{index:1}))
 await call(2,'pick',{index:0})
 await assert.rejects(call(3,'pick',{index:0}))
 await call(3,'pass')
 await assert.rejects(call(2,'pick',{index:1,rev:0}))
 const r=await call(2,'pick',{index:1})
 assert.equal(r.moves.at(-1).bust,darts)
 if(darts)await call(3,'pass')
 assert.equal((await call(darts?2:3,'pick',{index:2})).phase,darts?'done':'playing')
 if(!darts)assert.equal((await call(3,'hold')).phase,'done')
 assert.equal((await call(1,'start')).moves.length,0)
 await call(1,'close')
}
﻿await call(1,'create',{name:'Host',goal:101,darts:true,scores:[96,5,20]})
await call(2,'join',{name:'Sam'})
assert.equal((await call(1,'start')).seat,1)
await call(1,'pick',{index:0})
const spectatorState=await call(3,'join',{name:'Laat'})
assert.equal(spectatorState.playingCount,2)
assert.equal(spectatorState.seat,3)
await assert.rejects(call(3,'pass'))
await assert.rejects(call(3,'stop'))
assert.equal((await call(2,'pass')).active,1)
assert.equal((await call(1,'stop')).config.stopped,true)
assert.equal((await call(1,'start')).playingCount,3)
await call(1,'pass')
assert.equal((await call(2,'pass')).active,3)
await call(3,'pick',{index:2})
await call(1,'close')

await call(1,'create',{name:'Host',goal:101,darts:true,scores:[96,5,20,4]})
await call(2,'join',{name:'Sam'})
await call(3,'join',{name:'Daan'})
await call(1,'start')
await call(1,'pass')
await call(2,'pick',{index:2})
await call(3,'pass')
await call(1,'pass')
await assert.rejects(call(2,'remove',{index:2}))
await assert.rejects(call(1,'remove',{index:0}))
const removed=await call(1,'remove',{index:1})
assert.equal(removed.active,2)
assert.deepEqual(removed.names,['Host','Daan'])
assert.equal(removed.moves[1].former,'Sam')
assert.equal(removed.moves[2].seat,2)
await assert.rejects(call(2,'read'))
await assert.rejects(call(3,'pick',{index:2}))
await call(3,'pick',{index:0})
await call(2,'join',{name:'Sam'})
assert.equal((await call(1,'remove',{index:2})).playingCount,2)
await call(1,'close')
await call(1,'create',{goal:101,darts:true,scores:[96,5]})
await call(2,'join',{name:'Sam'})
await call(1,'start')
assert.equal((await call(1,'remove',{index:0})).phase,'lobby')
await call(1,'close')
import {JSDOM} from 'jsdom'
const html=readFileSync('index.html','utf8')
function screen(id){
 const w=new JSDOM(html,{url:'https://test.local',runScripts:'outside-only'}).window
 w.matchMedia=()=>({matches:true})
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
 w.HTMLDialogElement.prototype.close=function(){this.open=false}
 const channel={on(){return this},subscribe(){return this},send(){}}
 w.mock={removeChannel(){},channel:()=>channel,auth:{getSession:()=>({data:{session:true}})},
   async rpc(_,args){
     assert.equal(args.pin,pin)
     return {data:await call(id,args.action,args.payload)}
   }}
 w.eval(w.document.querySelector('script').textContent.replace('if(typeof window','window.categories=categories; window.getPlayers=()=>players; if(typeof window')
   .replace(/const db=OnlineLib.createClient[^\n]+/,'const db=window.mock;window.syncRoom=refresh;window.requestRoom=send')
   .replace('OnlineLib.QRCode.toCanvas(qr','console.debug.bind(null,qr'))
 return w
}
pin='';rev=0;const host=screen(1),a=screen(2),b=screen(3)
await host.requestRoom('create',{key:'career',darts:false,goal:100,scores:host.eval('categories.career[1].map(p=>p[1])')},'')
await a.requestRoom('join',{name:'Sam'},pin)
await b.requestRoom('join',{name:'Daan'},pin)
await host.syncRoom()
for(const w of [host,a,b])assert.equal(w.connection.textContent,"");assert.equal(host.roster.children.length,2)
await host.requestRoom('start')
await a.syncRoom();await b.syncRoom()
assert(!a.pick.hidden&&b.pick.hidden&&host.pick.hidden)
assert.equal(a.who.textContent,'Jij bent aan de beurt')
assert.equal(b.who.textContent,'Sam is aan de beurt')
assert(b.playPanel.hidden&&b.stand.querySelector('.mine').textContent.includes('Daan (jij)'))
assert(host.activeCard.contains(host.forcePass)&&!host.forcePass.hidden)
assert(host.lobby.contains(host.endRound)&&!host.lobby.contains(host.forcePass))
for(const [player,club] of [['Erling Haaland','Manchester City'],['Dennis Bergkamp','Laatste club · Arsenal']]){
 a.query.value=player
 a.query.oninput()
 assert.equal(a.options.querySelector('.clubLine').textContent,club)
 assert.equal(a.options.querySelector('.positionTag').textContent,'AAN')
 assert.equal(a.options.querySelector('button').lastElementChild.dataset.id,player==='Erling Haaland'?'281':'11')
 a.options.querySelector('button').click()
 assert.equal(a.query.value,player)
}
for(const [name,code] of [['David Raya','KEE'],['Virgil van Dijk','VER'],['Declan Rice','MID']]){
 a.query.value=name
 a.query.oninput()
 assert.equal(a.options.querySelector('.positionTag').textContent,code)
}
assert.equal(a.positionCode('Defensive midfielder'),'MID')
assert.equal(a.positionCode('Centre-back'),'VER')
const careerBox=(role,year,total)=>'<table class="infobox"><tr><th>Current team</th><td>'+role+'</td></tr><tr><th>Senior career*</th></tr><tr><th>'+year+'</th><td>Ajax</td></tr>'+total+'<tr><th>International career</th></tr><tr><th>2014</th><td>Netherlands</td></tr></table>'
assert.equal(a.readClubProfile(careerBox('PSV (manager)','2000–2010','<tr><th>Total</th></tr>')),'!Ajax')
assert.equal(a.readClubProfile(careerBox('Ajax','2023–','')),'Ajax')
assert.equal(a.readClubProfile(careerBox('','2022–2023','')),null)
await a.requestRoom('pick',{index:a.eval("getPlayers().findIndex(p=>p[0]==='Dennis Bergkamp')")})
await host.syncRoom();await b.syncRoom()
assert(host.stand.textContent.includes('87'))
assert.equal(host.list.querySelector('.clubLine').textContent,'Laatste club · Arsenal')
assert(!b.pick.hidden&&a.pick.hidden&&host.who.textContent.includes('Daan'))
assert(!b.playPanel.hidden&&a.playPanel.hidden&&a.forcePass.hidden)
assert.equal(a.heading.textContent,'')
assert.equal(host.roster.querySelectorAll('button').length,2)
assert(host.roster.querySelector('button[aria-label="Sam verwijderen"] svg'))
await host.requestRoom('remove',{index:0})
await a.syncRoom();await b.syncRoom()
assert(a.board.hidden&&a.lobby.open)
assert(b.list.textContent.includes('Sam (vertrokken)'))
assert(!b.pick.hidden)
await host.requestRoom('stop')
assert.equal(host.heading.textContent,'Ronde gestopt door de spelleider')
assert(host.forcePass.hidden&&!host.playPanel.hidden)
await call(1,'close')
for(const w of [host,a,b])w.close()
pin='';rev=0
const playingHost=screen(1),viewer=screen(2)
await playingHost.requestRoom('create',{name:'Host',key:'career',darts:true,goal:501,scores:playingHost.categories.career[1].map(p=>p[1])},'')
assert(playingHost.classicRules.hidden&&!playingHost.dartRules.hidden)
assert.equal(playingHost.dartExample.textContent,'501 → 414')
await playingHost.requestRoom('start')
assert(!playingHost.pick.hidden&&!playingHost.lobby.open)
await viewer.requestRoom('join',{name:'Kijker'},pin)
assert(viewer.classicRules.hidden&&!viewer.dartRules.hidden)
await playingHost.syncRoom()
assert(!viewer.spectator.hidden&&viewer.pick.hidden)
assert(!playingHost.stand.textContent.includes('Kijker'))
await playingHost.requestRoom('stop')
await playingHost.requestRoom('start')
await viewer.syncRoom()
assert(viewer.spectator.hidden&&playingHost.stand.textContent.includes('Kijker'))
await playingHost.requestRoom('pass')
await viewer.syncRoom()
assert(!viewer.pick.hidden)
playingHost.close();viewer.close()

await db.close()
console.log('Online kamers OK')

