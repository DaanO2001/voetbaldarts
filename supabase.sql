-- Voetbaldarts. Eenmalig uitvoeren in de Supabase SQL Editor.
begin;
create schema if not exists voetbal;
revoke all on schema voetbal from public, anon, authenticated;
create table if not exists voetbal.rooms (
 code text primary key, owner_id uuid not null, members uuid[] default '{}',
 names text[] default '{}', config jsonb not null, scores int[] not null,
 remaining int[] default '{}', finished boolean[] default '{}',
 moves jsonb default '[]', active int default 1, phase text default 'lobby',
 rev int default 0, expires timestamptz default now()+interval '12 hours'
);
alter table voetbal.rooms add column if not exists quiz jsonb not null default '{}';
alter table voetbal.rooms add column if not exists turn_started timestamptz;
alter table voetbal.rooms add column if not exists stats jsonb not null default '{}';
alter table voetbal.rooms enable row level security;
revoke all on voetbal.rooms from public, anon, authenticated;
-- Count recent creations even after a host closes a room.
create table if not exists voetbal.room_creations (
 owner_id uuid not null, created_at timestamptz not null default now()
);
create index if not exists room_creations_time on voetbal.room_creations(created_at);
create index if not exists rooms_owner on voetbal.rooms(owner_id);
alter table voetbal.room_creations enable row level security;
revoke all on voetbal.room_creations from public, anon, authenticated;
create or replace function public.voetbal(action text, pin text default '', payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); r voetbal.rooms; host boolean; seat int; n int; i int;
 nickname text; val int; idx int; goal int; darts boolean; bust boolean:=false;
 was_playing boolean; game_type text; totals jsonb; person jsonb; member_key text;
 best int; gap int; attempts int; busts int; passes int; won boolean;
 normal_ranking boolean; survival boolean; survivors int; challenge text; step_no int; task jsonb; penalty int;
 official_ids constant int[]:=array[715,3058,13465,14698,928,5446,1585,7357,3310,184,12901,11536,6454,4813,5410,3286,2539,6766,3196,17950,730,2917,6493,10654,1699,9064,5914,2218,616,2968,7555,4171,5731,6970,2713,4222,3406,6592,1474,2182,3700,6967,1672,5173,8674,322,964,670,1717,82,10057,6016,1096,3571,5623,9439,1381,2296,8722,193,1921,610,7216,21457,9664,757,2791,2275,3073,4903,4474,1444,2125,3925,1870,874,574,2653,682,2542,3607,463,4384,3166,4825,6346,8335,10969,10744,9016,2158,2011,9256,2212,4600,11179,2362,3913,6052,691,5893,11374,4975,4420,9073,7693,1129,4147,1954,793,3610,6076,5392,1042,5698,9391,6298,5704,1168,6007,15559,223,14503,8881,157,4654,934,8845,187,8410,3268,1846,2521,1945,4435,5725,22270,7570,3574,2314,6874,3901,2185,6751,634,5599,10549,5335,12208,3145,5263,5434,2050,2335,3691,16420,13393,5995,2617,1174,6664,4090,16483,7495,70,754,12229,2284,2419,3826,7771,5560,1102,292,8266,5503,3115,2869,3331,12376,658,2005,4129,5467,1396,13090,3514,2908,2059,1420,1450,13045,2872,11182,2533,3922,2884,544,4372,4042,3742,6433,4558,1567,2605,6421,3304,1090,7090,1807,7081,1306,1300,4678,2368,2686,3274,17197,4015,1186,9145,3949,4792,1348,3910,2434,922,892,6928,11512,6145,7228,11722,12565,4123,124,352,1936,3832,5371,1156,1750,14182,3604,1636,880,7288,22,9190,583,1957,1537,9229,3805,355,6349,1987,1843,15382,3301,6625,2842,4723,4582,991,4945,2164,1030,12472,6535,4192,6010,2500,6892,4930,304,2734,547,1675,1237,7069,1282,3736,919,5290,5332,1363,6628,2227,11833,4879,2899,10276,688,232,2578,8362,4495,859,5545,8533,5407,2401,2089,211,12688,1612,2035,4708,2068,6721,9304,40,235,454,457,12790,10957,112,4555,2911,508,1426,8248,1852,6787,6322,5608,2299,2482,4204,11542,115,1111,6424,3820,4852,6541,11605,2518,12244,229,8158,11191,10849,502,7690,12250,6292,4498,1522,22963,5035,3325,3454,1261,2677,4696,10021,592,8032,106,6439,3205,7258,256,1291,1147,7807,5059,940,9091,6406,4513,673,4429,9631,10327,136,541,361,1045,9451,4795,5281,7513,2668,11038,3877,1366,6028,2359,2278,814,9529,1390,3034,4759,10918,11524,130,976,745,12145,2776,1276,11233,3937,7948,631,8878,1318,8428,11980,4450,2167,2545,10018,2683,1789,2140,4936,2392,604,8134,4336,3409,478,3964,2536,5389,949,1429,9544,3313,1966,9595,18259,6325,2083,4378,67,2761,4525,8488,5170,6448,559,3169,3193,790,2191,8047,12007,319,3451,2350,13081,2959,4369,4630,1525,451,2593,13012,12628,613,1387,14461,3178,295,109,241,6784,7285,3796,88,4135,4111,20416,12406,3229,271,4912,6499,5875,4054,12502,4915,625,253,8506,3184,5632,11140,2932,3961,5587,6526,145,1048,2527,3943,2122,1462,5470,1435,346,3640,202,5980,2464,376,1393,4168,700,3226,169,7834,1756,526,2146,3481,2200,4099,7747,2626,4675,10285,1576,649,2365,289,1438,1375,8383,871,703,6916,850,6862,7309,280,4822,4984,5944,18673,6466,3049,8113,712,775,1849,7567,2971,1486,2611,2431,2560,4048,6898,7528,4165,5662,2722,12619,10264,1357,12355,406,4960,1804,1351,7840,250,4501,4363,12892,664,484,4732,6148,7552,5926,6808,646,9823,10222,7150,2506,8119,511,856,697,3472,6949,12001,718,1243,1915,2701,94,3016,889,1342,5443,5689,3442,1627,337,3931,2689,310,655,154,5896,436,1258,4564,805,607,10282,1054,4231,6886,1696,667,7132,6964,979,1693,1687,1930,118,847,1810,1573,1543,43,1783,6472,265,1018,1900,6109,2860,2395,6079,3808,3781,5158,100,3253,4729,2026,6736,2803,5536,7099,529,3088,3037,3355,283,3220,3679,178,394,1255,364,1204,9268,2671,6925,643,20986,10381,1744,796,313,6793,12280,325,5734,7270,424,1540,760,3490,751,3955,1144,49,2416,3946,2248,6091,1024,12127,1561,1033,7234,499,7000,4516,4909,1099,1837,11725,403,205,619,328,3706,6670,9010,5884,334,7063,10486,15451,6769,1294,11611,1897,841,1690,1483,151,910,3433,4660,37,7144,5620,15697,1039,1324,8257,1135,7486,4444,76,5311,997,4711,5179,1765,7393,238,307,652,3658,4009,163,1027,1555,5722,4201,1153,13,7255,1570,694,898,733,301,73,2986,1738,475,412,4,9961,3160,2077,2629,8386,3556,2113,349,121,6085,2728,883,4651,5047,9253,3013,5974,1345,1,13591,445,340,7273,1621,2824,1369,8980,799,6457,1402,127,139,8251,472,7108,2914,3973,1075,1891,2614,3859,1594,637,1894,2017,4843,1339,7375,6064,601,3271,2755,2833,379,4864,1072,7537,103,3463,3232,6577,589,28,2692,6661,196,11266,8893,2206,9223,1549,4594,4225,61,1177,14425,7882,8668,826,6196,4648,7057,5209,2380,17770,4279,3508,535,3445,628,5572,7717,1777,7171,4552,580,148,6571,142,6532,763,6940,277,2290,166,244,4831,1546,85,367,1975,7969,8959,6106,1663,3835,1858,2074,4762,3028,961,262,967,4615,6289,7,358,3070,5116,1969,907,2152,172,6739,286,10873,742,6121,388,1480,4057,5836,10,4939,4810,886,4873,3670,1159,220,2965,5455,4492,7426,1078,1009,2956,25,8911,817,3382,7054,430,2023,5278,316,199,13936,4117,1423,226,190,19,433,8146,1630,1336,7183,175,6745,955,79,64,4246,2326,6595,46,4243,958,3151,4003,34,331,4126,490,493,1864,1729,736,52,4714,3031,58,16,1489,55,448,1588,5767,8713,550,835,3856,7384,1120,4324,418];
 resumed boolean:=false;
 ranking boolean; public_quiz jsonb; was_picker boolean;
begin
 if u is null then raise exception 'Meld je eerst aan.'; end if;
 if action='create' then
   -- Serialize concurrent create requests for the same signed-in host.
   perform pg_advisory_xact_lock(hashtextextended(u::text,0));
   select * into r from voetbal.rooms where owner_id=u and expires>now()
     order by expires desc limit 1 for update;
   if found then
     resumed:=true;
     pin:=r.code;
     action:='read';
   end if;
 end if;
 if action='create' then
   delete from voetbal.rooms where expires<=now();
   delete from voetbal.room_creations where created_at<=now()-interval '10 minutes';
   if (select count(*) from voetbal.room_creations where owner_id=u)>=5 then
     raise exception 'Je hebt in 10 minuten al 5 spellobby’s gemaakt. Probeer het over een paar minuten opnieuw.';
   end if;
   insert into voetbal.room_creations(owner_id) values(u);
   if octet_length(payload::text)>1000000 or coalesce(jsonb_array_length(payload->'scores'),0) not between 2 and 30000
     or coalesce((payload->>'goal')::int,0) not between 1 and 100000 then raise exception 'Ongeldige instellingen.'; end if;
   loop
     pin:=(100000+floor(random()*900000))::int::text;
     exit when not exists(select from voetbal.rooms where code=pin);
   end loop;
   insert into voetbal.rooms(code,owner_id,config,scores)
   values(pin,u,payload-'scores'-'name'-'stopped',array(select jsonb_array_elements_text(payload->'scores')::int)) returning * into r;
 elsif action in ('read','watch') then
   select * into r from voetbal.rooms where code=pin and expires>now();
 else
   select * into r from voetbal.rooms where code=pin and expires>now() for update;
 end if;
 if r.code is null then raise exception 'Spellobby gesloten of code onbekend.'; end if;
 was_playing:=r.phase='playing';
 host:=r.owner_id=u;
 seat:=array_position(r.members,u);
 goal:=(r.config->>'goal')::int;
 darts:=(r.config->>'darts')::boolean;
 ranking:=coalesce(r.config->>'key' in ('top1000','top100'),false);
   challenge:=r.config->>'challenge';
   normal_ranking:=coalesce(challenge='blind' and r.config->'normalRanking'='true'::jsonb,false);
   survival:=coalesce(challenge='higher' and r.config->'survival'='true'::jsonb,false);
   if challenge is not null and (challenge not in ('closest','higher','blind') or ranking or darts or goal not in (5,10) or (challenge='blind' and goal<>5)) then raise exception 'Ongeldige spelmodus.'; end if;
 n:=cardinality(r.names);
 if action='watch' then
   host:=false; seat:=null;
 elsif (action='join' and seat is null and not host) or (action='create' and coalesce(payload->>'name','')<>'') then
   if n>=30 then raise exception 'Deze spellobby zit vol. Je kunt wel meekijken.'; end if;
   nickname:=trim(payload->>'name');
   if coalesce(length(nickname),0) not between 1 and 18 or exists(select from unnest(r.names) x where lower(x)=lower(nickname)) then raise exception 'Kies een andere naam.'; end if;
   r.members:=array_append(r.members,u); r.names:=array_append(r.names,nickname); seat:=n+1;
 elsif not host and seat is null then raise exception 'Je zit niet in deze spellobby.';
 elsif action in ('read','join','create') then null;
 elsif not ((ranking and action='guess') or (challenge is not null and action='answer')) and (payload->>'rev')::int is distinct from r.rev then raise exception 'De beurt is al veranderd.';
 elsif host and action='configure' then
   if octet_length(payload::text)>1000000 or coalesce(jsonb_array_length(payload->'scores'),0) not between 2 and 30000
     or coalesce((payload->>'goal')::int,0) not between 1 and 100000 then raise exception 'Ongeldige instellingen.'; end if;
   goal:=(payload->>'goal')::int; darts:=(payload->>'darts')::boolean;
   r.config:=payload-'scores'-'name'-'stopped'-'rev';
   r.scores:=array(select jsonb_array_elements_text(payload->'scores')::int);
   ranking:=coalesce(r.config->>'key' in ('top1000','top100'),false);
   challenge:=r.config->>'challenge';
   normal_ranking:=coalesce(challenge='blind' and r.config->'normalRanking'='true'::jsonb,false);
   survival:=coalesce(challenge='higher' and r.config->'survival'='true'::jsonb,false);
   if challenge is not null and (challenge not in ('closest','higher','blind') or ranking or darts or goal not in (5,10) or (challenge='blind' and goal<>5)) then raise exception 'Ongeldige spelmodus.'; end if;
   r.phase:='lobby'; r.active:=1; r.moves:='[]'; r.quiz:='{}';
   r.remaining:='{}'; r.finished:='{}';
   update voetbal.rooms set scores=r.scores where code=pin;
 elsif host and action='close' then
   delete from voetbal.rooms where code=pin; return '{}';
 elsif host and action='remove' then
   i:=(payload->>'index')::int+1;
   if i is null or i not between 1 and n or r.members[i]=u then
     raise exception 'Kies een andere deelnemer.';
   end if;
   if i<=cardinality(r.remaining) then
     was_picker:=i=r.active;
     if was_picker then r.turn_started:=clock_timestamp(); end if;
     -- Keep used footballers and history, but detach the removed seat.
     select coalesce(jsonb_agg(case
       when (m->>'seat')::int=i then m||jsonb_build_object('seat',null,'former',r.names[i])
       when (m->>'seat')::int>i then m||jsonb_build_object('seat',(m->>'seat')::int-1)
       else m end order by pos),'[]'::jsonb)
       into r.moves from jsonb_array_elements(r.moves) with ordinality h(m,pos);
     r.remaining:=r.remaining[1:i-1]||r.remaining[i+1:];
     r.finished:=r.finished[1:i-1]||r.finished[i+1:];
     n:=cardinality(r.remaining);
     if r.active>i then r.active:=r.active-1; end if;
     if r.active>n then r.active:=1; end if;
     if challenge is not null then
       select coalesce(jsonb_agg(m),'[]') into r.moves from jsonb_array_elements(r.moves) m where m->>'seat' is not null;
       if n=0 then r.phase:='lobby'; r.quiz:='{}'; end if;
     elsif ranking then
       select coalesce(jsonb_agg(m),'[]') into r.moves from jsonb_array_elements(r.moves) m where m->>'seat' is not null;
       -- Once the player has been chosen, keep the round and its remaining votes.
       if r.quiz->>'nextPicker'=r.names[i] then r.quiz:=r.quiz-'nextPicker'; end if;
       if was_picker and n>=2 and (r.quiz ? 'answer' or r.phase='done') then
         r.quiz:=r.quiz||jsonb_build_object('pickerLeft',true);
         r.active:=case when i=1 then n else i-1 end;
       end if;
       if n<2 or (was_picker and r.phase='playing' and not (r.quiz ? 'answer')) then
         r.moves:='[]'; r.quiz:=jsonb_build_object('round',r.quiz->'round','used',r.quiz->'used');
         if n<2 then r.phase:='lobby'; r.remaining:='{}'; r.finished:='{}'; r.active:=1; end if;
       elsif jsonb_array_length(r.moves)=n then r.phase:='done'; end if;
     elsif n=0 then
       r.phase:='lobby'; r.moves:='[]';
     elsif not(false=any(r.finished)) then
       r.phase:='done';
     elsif r.phase='playing' then
       while r.finished[r.active] loop r.active:=r.active%n+1; end loop;
       if darts and not exists(
         select from unnest(r.scores) with ordinality s(v,k)
         where v between 1 and 180 and v<=any(r.remaining)
           and not (r.moves @> jsonb_build_array(jsonb_build_object('idx',k-1)))
       ) then r.phase:='done'; end if;
     end if;
   end if;
   r.members:=array_remove(r.members,r.members[i]); r.names:=array_remove(r.names,r.names[i]);
 elsif host and action='stop' and r.phase='playing' then
   r.phase:='done'; r.config:=r.config||'{"stopped":true}'::jsonb;
   if ranking or challenge is not null then r.moves:='[]'; r.quiz:=r.quiz-'answer'-'chosen'; end if;
 elsif host and ranking and action='picker' and r.phase in ('playing','done') then
   nickname:=coalesce(payload->>'nextPicker','');
   if nickname<>'' and not nickname=any(r.names) then raise exception 'Deze speler zit niet meer in de spellobby.'; end if;
   r.quiz:=r.quiz||jsonb_build_object('nextPicker',nickname);
 elsif action='start' and ((host and r.phase in ('lobby','done')) or
   (ranking and r.phase='done' and seat=r.active and not (payload ? 'nextPicker') and not (r.quiz ? 'pickerLeft'))) then
   if r.phase='lobby' and payload ? 'hostName' then
     nickname:=trim(coalesce(payload->>'hostName',''));
     if nickname='' and seat is not null then
       r.names:=array_remove(r.names,r.names[seat]);
       r.members:=array_remove(r.members,u);
     elsif nickname<>'' then
       if length(nickname)>18 or exists(
         select from unnest(r.names) with ordinality t(name,k)
         where k is distinct from seat and lower(name)=lower(nickname)
       ) then raise exception 'Kies een andere naam.'; end if;
       if seat is null then
         if n>=30 then raise exception 'Er spelen al 30 mensen mee. Laat je naam leeg om alleen het scorebord te tonen.'; end if;
         r.members:=array_prepend(u,r.members);
         r.names:=array_prepend(nickname,r.names);
       else r.names[seat]:=nickname; end if;
     end if;
     n:=cardinality(r.names);
   end if;
   if n>30 then raise exception 'Verklein de groep tot maximaal 30 spelers.'; end if;
   if n=0 then raise exception 'Minimaal één speler nodig.'; end if;
   if challenge is not null then
     if coalesce(jsonb_array_length(payload->'deck'),0)<>goal or octet_length(payload::text)>4096 then raise exception 'Onjuiste vragen.'; end if;
     for task in select jsonb_array_elements(payload->'deck') loop
       if challenge='closest' then
         if (task->>'target')::int is null then raise exception 'Doel ontbreekt.'; end if;
       elsif r.scores[(task->>'a')::int+1] is null or (challenge='higher' and
         (r.scores[(task->>'b')::int+1] is null or r.scores[(task->>'a')::int+1]=r.scores[(task->>'b')::int+1])) then raise exception 'Ongeldige spelers.'; end if;
     end loop;
     if challenge='blind' and (select count(distinct r.scores[(t->>'a')::int+1]) from jsonb_array_elements(payload->'deck') t)<>5 then raise exception 'Kies vijf verschillende scores.'; end if;
     r.active:=1;
     r.quiz:=jsonb_build_object('token',r.rev,'multi',n>1,'step',0,'deck',payload->'deck','reveal',false);
   elsif ranking then
     if n<2 then raise exception 'Minimaal twee spelers nodig.'; end if;
     r.active:=1+floor(random()*n)::int;
     nickname:=coalesce(payload->>'nextPicker',r.quiz->>'nextPicker','');
     if r.phase='done' and nickname<>'' then
       r.active:=array_position(r.names,nickname);
       if r.active is null then raise exception 'Deze speler zit niet meer in de spellobby.'; end if;
     end if;
     r.quiz:=jsonb_build_object('round',coalesce((r.quiz->>'round')::int,0)+1,'used',coalesce(r.quiz->'used','[]'));
     if r.config->'randomRank'='true'::jsonb then
       select pos-1,case when r.config->>'key'='top100' then score else 1001-official.place end
         into idx,val
         from unnest(r.scores) with ordinality as pool(score,pos)
         left join unnest(official_ids) with ordinality as official(id,place) on official.id=pool.score
         where (r.config->>'key'='top100' or official.id is not null)
           and not (r.quiz->'used' @> to_jsonb(pos-1))
         order by random() limit 1;
       if idx is null then raise exception 'Alle spelers zijn geweest. Start een nieuw spel.'; end if;
       r.quiz:=r.quiz||jsonb_build_object('chosen',idx,'answer',val,'used',(r.quiz->'used')||to_jsonb(idx));
     end if;
   else r.active:=1+floor(random()*n)::int; end if;
   r.turn_started:=clock_timestamp();
   r.phase:='playing'; r.config:=r.config-'stopped'; r.moves:='[]';
   r.remaining:=array_fill(goal,array[n]); r.finished:=array_fill(false,array[n]);
   if challenge is not null then r.remaining:=array_fill(0,array[n]); end if;
 elsif challenge is not null then
   step_no:=(r.quiz->>'step')::int;
   if r.phase<>'playing' then raise exception 'Deze ronde is gesloten.'; end if;
   if action='advance' and host and (r.quiz->>'reveal')::boolean then
     r.quiz:=r.quiz||jsonb_build_object('step',step_no+1,'reveal',false);
   elsif action='answer' and seat<=cardinality(r.remaining) and not r.finished[seat] and not (r.quiz->>'reveal')::boolean
     and payload->'step'=r.quiz->'step' and payload->'token'=r.quiz->'token' then
     task:=r.quiz->'deck'->step_no;
     if normal_ranking then
       if r.moves @> jsonb_build_array(jsonb_build_object('seat',seat))
         or jsonb_typeof(payload->'value') is distinct from 'array' then raise exception 'Ongeldige ranking.'; end if;
       if jsonb_array_length(payload->'value')<>5 or not (payload->'value' @> '[0,1,2,3,4]'::jsonb) then raise exception 'Kies vijf verschillende spelers.'; end if;
       penalty:=0;
       for i in 0..4 loop
         task:=r.quiz->'deck'->((payload->'value'->>i)::int);
         select abs(i-count(*)) into gap from jsonb_array_elements(r.quiz->'deck') t
           where r.scores[(t->>'a')::int+1]>r.scores[(task->>'a')::int+1];
         penalty:=penalty+gap;
       end loop;
       r.remaining[seat]:=penalty;
       r.moves:=r.moves||jsonb_build_object('seat',seat,'step',0,'value',payload->'value');
     else
       val:=(payload->>'value')::int;
       if val is null or r.moves @> jsonb_build_array(jsonb_build_object('seat',seat,'step',step_no)) then raise exception 'Antwoord ontbreekt of al ontvangen.'; end if;
       if challenge='closest' then
         penalty:=abs(r.scores[val+1]-(task->>'target')::int);
       elsif challenge='higher' and val in (0,1) then
         penalty:=abs(val-(r.scores[(task->>'b')::int+1]>r.scores[(task->>'a')::int+1])::int);
       elsif challenge='blind' and val between 1 and 5 and not (r.moves @> jsonb_build_array(jsonb_build_object('seat',seat,'value',val))) then
         select abs(val-1-count(*)) into penalty from jsonb_array_elements(r.quiz->'deck') t
           where r.scores[(t->>'a')::int+1]>r.scores[(task->>'a')::int+1];
       end if;
       if penalty is null then raise exception 'Ongeldig antwoord.'; end if;
       r.remaining[seat]:=r.remaining[seat]+penalty;
       r.moves:=r.moves||jsonb_build_object('seat',seat,'step',step_no,'value',val);
     end if;
   else raise exception 'Je kunt nu niet antwoorden.'; end if;
 elsif ranking then
   if r.phase<>'playing' then raise exception 'Deze ronde is gesloten.'; end if;
   if action='choose' and seat=r.active and not (r.quiz ? 'answer') then
     idx:=(payload->>'index')::int;
     if idx is null or idx not between 0 and cardinality(r.scores)-1 or exists(select from jsonb_array_elements_text(r.quiz->'used') old_idx where old_idx::int=idx or (r.config->>'key'='top1000' and r.scores[old_idx::int+1]=r.scores[idx+1]))
       then raise exception 'Kies een andere voetballer.'; end if;
     val:=case when r.config->>'key'='top100' then r.scores[idx+1] else 1001-array_position(official_ids,r.scores[idx+1]) end;
     r.quiz:=r.quiz||jsonb_build_object('chosen',idx,'used',(r.quiz->'used')||to_jsonb(idx));
     if val is not null then
       r.quiz:=r.quiz||jsonb_build_object('answer',val);
     end if;
   elsif action='guess' and seat is not null and seat<=cardinality(r.remaining)
     and r.quiz ? 'answer' and payload->'round'=r.quiz->'round' and payload->'chosen'=r.quiz->'chosen' then
     val:=(payload->>'value')::int;
     if val is null or val not between 1 and goal then raise exception 'Kies een plek van 1 t/m %.',goal; end if;
     if r.moves @> jsonb_build_array(jsonb_build_object('seat',seat)) then raise exception 'Je hebt al geraden.'; end if;
     r.moves:=r.moves||jsonb_build_object('seat',seat,'value',val);
     if jsonb_array_length(r.moves)=cardinality(r.remaining) then r.phase:='done'; end if;
   else raise exception 'Je kunt nu niet kiezen of raden.'; end if;
 elsif r.phase='playing' and ((seat=r.active and action in ('pick','pass','hold')) or (host and action='pass')) then
   n:=cardinality(r.remaining);
   i:=r.active;
   if action='pick' then
     idx:=(payload->>'index')::int;
     val:=r.scores[idx+1];
     if val is null or val<0 or r.moves @> jsonb_build_array(jsonb_build_object('idx',idx)) then raise exception 'Speler ongeldig of al ingezet.'; end if;
     bust:=darts and (val>180 or val>r.remaining[i]);
     if not bust then r.remaining[i]:=r.remaining[i]-val; end if;
     r.finished[i]:=r.remaining[i]<=0;
   elsif action='hold' then
     if darts or not exists(select from jsonb_array_elements(r.moves) m where (m->>'seat')::int=i and m->>'action'='pick') then raise exception 'Stoppen kan nu niet.'; end if;
     r.finished[i]:=true;
   end if;
   r.moves:=r.moves||jsonb_build_object('action',action,'seat',i,'idx',idx,'bust',bust,
     'ms',round(extract(epoch from (clock_timestamp()-r.turn_started))*1000));
   r.turn_started:=clock_timestamp();
   if not(false=any(r.finished)) or (darts and r.remaining[i]=0)
     or (action='pick' and not exists(
       select from unnest(r.scores) with ordinality s(v,k)
       where (not darts or (v between 1 and 180 and v<=any(r.remaining)))
       and not (r.moves @> jsonb_build_array(jsonb_build_object('idx',k-1)))
     )) then r.phase:='done';
   else
     loop r.active:=r.active%n+1; exit when not r.finished[r.active]; end loop;
   end if;
 else raise exception 'Deze actie is nu niet toegestaan.'; end if;
 if challenge is not null and r.phase='playing' then
   step_no:=(r.quiz->>'step')::int;
   -- Keep eliminations private until the last active player has answered.
   if not (r.quiz->>'reveal')::boolean and not exists(
     select from generate_subscripts(r.finished,1) s where not r.finished[s]
       and not (r.moves @> jsonb_build_array(jsonb_build_object('seat',s,'step',step_no)))
   ) then
     if survival then
       for i in 1..cardinality(r.remaining) loop r.finished[i]:=r.remaining[i]>0; end loop;
     end if;
     if normal_ranking or step_no+1>=goal then r.phase:='done'; end if;
     if challenge='blind' and r.phase='playing' then r.quiz:=r.quiz||jsonb_build_object('step',step_no+1);
     else r.quiz:=r.quiz||jsonb_build_object('reveal',true); end if;
   end if;
   if survival then
     select count(*) into survivors from unnest(r.finished) f where not f;
     if survivors=0 or (survivors=1 and (r.quiz->>'multi')::boolean) then
       r.phase:='done'; r.quiz:=r.quiz||jsonb_build_object('reveal',true);
     end if;
   end if;
 end if;
 -- The row lock makes this a single snapshot, even with simultaneous guesses.
 if was_playing and r.phase='done' and action<>'stop' then
   game_type:=case when challenge is not null then challenge when ranking then 'ranking' when darts then 'darts' else 'classic' end;
   totals:=coalesce(r.stats->game_type,'{}');
   totals:=totals||jsonb_build_object('rounds',coalesce((totals->>'rounds')::int,0)+1);
   if ranking then
     select min(abs((m->>'value')::int-(r.quiz->>'answer')::int)) into best from jsonb_array_elements(r.moves) m;
   elsif not darts then
     select min(v) into best from unnest(r.remaining) v where v>=0;
   end if;
   for i in 1..cardinality(r.remaining) loop
     member_key:=r.members[i]::text;
     person:=coalesce(totals->member_key,'{}');
     select count(*) filter(where challenge is not null or m->>'action'='pick'),count(*) filter(where m->>'bust'='true'),
       count(*) filter(where m->>'action'='pass'),max(case when ranking then abs((m->>'value')::int-(r.quiz->>'answer')::int) end)
       into attempts,busts,passes,gap from jsonb_array_elements(r.moves) m where (m->>'seat')::int=i;
     won:=case when survival then not r.finished[i] when ranking then gap=best when darts then r.remaining[i]=0 else r.remaining[i]=best end;
     totals:=totals||jsonb_build_object(member_key,jsonb_build_object(
       'name',r.names[i],'played',coalesce((person->>'played')::int,0)+1,
       'wins',coalesce((person->>'wins')::int,0)+case when won then 1 else 0 end,
       'picks',coalesce((person->>'picks')::int,0)+attempts,
       'busts',coalesce((person->>'busts')::int,0)+busts,
       'passes',coalesce((person->>'passes')::int,0)+passes,
       'exact',coalesce((person->>'exact')::int,0)+case when gap=0 then 1 else 0 end,
       'distance',coalesce((person->>'distance')::int,0)+coalesce(gap,0)));
   end loop;
   r.stats:=r.stats||jsonb_build_object(game_type,totals);
 end if;
 if action not in ('read','watch') then
   r.rev:=r.rev+1;
   update voetbal.rooms set stats=r.stats,quiz=r.quiz,config=r.config,members=r.members,names=r.names,remaining=r.remaining,finished=r.finished,
     turn_started=r.turn_started,moves=r.moves,phase=r.phase,active=r.active,rev=r.rev where code=pin;
 end if;
 if challenge is not null then
   step_no:=(r.quiz->>'step')::int;
   public_quiz:=(r.quiz-'deck')||jsonb_build_object(
     'supportsRanking',true,'supportsSurvival',true,'out',coalesce((select jsonb_agg(s) from generate_subscripts(r.finished,1) s where r.finished[s]),'[]'),
     'tasks',(select jsonb_agg(t order by k) from jsonb_array_elements(r.quiz->'deck') with ordinality h(t,k) where normal_ranking or k<=step_no+1),
     'voted',coalesce((select jsonb_agg(m->'seat' order by (m->>'seat')::int) from jsonb_array_elements(r.moves) m where m->'step'=r.quiz->'step'),'[]'));
   if r.phase='playing' and not (r.quiz->>'reveal')::boolean then
     select coalesce(jsonb_agg(m),'[]') into r.moves from jsonb_array_elements(r.moves) m
       where (m->>'step')::int<step_no and (challenge<>'blind' or (m->>'seat')::int=seat);
   end if;
 elsif ranking then
   public_quiz:=(r.quiz-'answer')||jsonb_build_object('allowContinue',not (r.quiz ? 'pickerLeft'),'everyone',true,'found',r.quiz ? 'answer',
     'submitted',action<>'watch' and r.moves @> jsonb_build_array(jsonb_build_object('seat',array_position(r.members,u))),
     'voted',coalesce((select jsonb_agg(m->'seat' order by (m->>'seat')::int) from jsonb_array_elements(r.moves) m),'[]'));
   if r.phase='done' then public_quiz:=public_quiz||jsonb_build_object('answer',r.quiz->'answer');
   else r.moves:='[]'; end if;
 end if;
 -- Keep authentication IDs private. Group by member, even if a name changes.
 return jsonb_build_object('stats',jsonb_build_object(
   'rounds',jsonb_build_object('classic',coalesce((r.stats->'classic'->>'rounds')::int,0),
     'darts',coalesce((r.stats->'darts'->>'rounds')::int,0),'ranking',coalesce((r.stats->'ranking'->>'rounds')::int,0))||
     coalesce((select jsonb_object_agg(k,v->'rounds') from jsonb_each(r.stats) h(k,v) where k in ('closest','blind','higher')),'{}'),
   'players',coalesce((select jsonb_agg(jsonb_build_object('seat',pos,'name',coalesce(r.names[pos],modes->'classic'->>'name',modes->'darts'->>'name',modes->'ranking'->>'name',modes->'closest'->>'name',modes->'higher'->>'name',modes->'blind'->>'name'),'modes',modes) order by pos,mid)
     from (select entry.key as mid,array_position(r.members,entry.key::uuid) as pos,jsonb_object_agg(g.key,entry.value) as modes
       from jsonb_each(r.stats) g cross join lateral jsonb_each(g.value) entry where entry.key<>'rounds' group by entry.key) grouped),'[]'::jsonb)),
   'watching',action='watch','canConfigure',true,'canPickNext',true,'canEditHost',true,'quiz',public_quiz,'pin',pin,'host',host,'seat',case when action<>'watch' then array_position(r.members,u) end,'names',r.names,'config',r.config,
   'resumed',resumed,'playingCount',cardinality(r.remaining),'moves',r.moves,'phase',r.phase,'active',r.active,'rev',r.rev);
end $$;
revoke execute on function public.voetbal(text,text,jsonb) from public,anon;
grant execute on function public.voetbal(text,text,jsonb) to authenticated;
commit;
