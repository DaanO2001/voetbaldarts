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
alter table voetbal.rooms enable row level security;
revoke all on voetbal.rooms from public, anon, authenticated;
create or replace function public.voetbal(action text, pin text default '', payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); r voetbal.rooms; host boolean; seat int; n int; i int;
 nickname text; val int; idx int; goal int; darts boolean; bust boolean:=false;
begin
 if u is null then raise exception 'Meld je eerst aan.'; end if;
 if action='create' then
   delete from voetbal.rooms where expires<=now();
   if (select count(*) from voetbal.rooms where owner_id=u)>=12 then raise exception 'Sluit eerst een kamer.'; end if;
   if octet_length(payload::text)>1000000 or coalesce(jsonb_array_length(payload->'scores'),0) not between 2 and 30000
     or coalesce((payload->>'goal')::int,0) not between 1 and 100000 then raise exception 'Ongeldige instellingen.'; end if;
   loop
     pin:=(100000+floor(random()*900000))::int::text;
     exit when not exists(select from voetbal.rooms where code=pin);
   end loop;
   insert into voetbal.rooms(code,owner_id,config,scores)
   values(pin,u,payload-'scores'-'name'-'stopped',array(select jsonb_array_elements_text(payload->'scores')::int)) returning * into r;
 elsif action='read' then
   select * into r from voetbal.rooms where code=pin and expires>now();
 else
   select * into r from voetbal.rooms where code=pin and expires>now() for update;
 end if;
 if r.code is null then raise exception 'Kamer gesloten of code onbekend.'; end if;
 host:=r.owner_id=u;
 seat:=array_position(r.members,u);
 goal:=(r.config->>'goal')::int;
 darts:=(r.config->>'darts')::boolean;
 n:=cardinality(r.names);
 if (action='join' and seat is null and not host) or (action='create' and coalesce(payload->>'name','')<>'') then
   nickname:=trim(payload->>'name');
   if n>=8 then raise exception 'De kamer zit vol (8 spelers).'; end if;
   if coalesce(length(nickname),0) not between 1 and 18 or exists(select from unnest(r.names) x where lower(x)=lower(nickname)) then raise exception 'Kies een andere naam.'; end if;
   r.members:=array_append(r.members,u); r.names:=array_append(r.names,nickname); seat:=n+1;
 elsif not host and seat is null then raise exception 'Je zit niet in deze kamer.';
 elsif action in ('read','join','create') then null;
 elsif (payload->>'rev')::int is distinct from r.rev then raise exception 'De beurt is al veranderd.';
 elsif host and action='close' then
   delete from voetbal.rooms where code=pin; return '{}';
 elsif host and action='remove' then
   i:=(payload->>'index')::int+1;
   if i is null or i not between 1 and n or r.members[i]=u then
     raise exception 'Kies een andere deelnemer.';
   end if;
   if i<=cardinality(r.remaining) then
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
     if n=0 then
       r.phase:='lobby'; r.moves:='[]';
     elsif not(false=any(r.finished)) then
       r.phase:='done';
     elsif r.phase='playing' then
       while r.finished[r.active] loop r.active:=r.active%n+1; end loop;
       if darts and not exists(
         select from unnest(r.scores) with ordinality s(v,k)
         where v>0 and v<=any(r.remaining)
           and not (r.moves @> jsonb_build_array(jsonb_build_object('idx',k-1)))
       ) then r.phase:='done'; end if;
     end if;
   end if;
   r.members:=array_remove(r.members,r.members[i]); r.names:=array_remove(r.names,r.names[i]);
 elsif host and action='stop' and r.phase='playing' then
   r.phase:='done'; r.config:=r.config||'{"stopped":true}'::jsonb;
 elsif host and action='start' and r.phase in ('lobby','done') and n>0 then
   r.phase:='playing'; r.config:=r.config-'stopped'; r.moves:='[]'; r.active:=1;
   r.remaining:=array_fill(goal,array[n]); r.finished:=array_fill(false,array[n]);
 elsif r.phase='playing' and ((seat=r.active and action in ('pick','pass','hold')) or (host and action='pass')) then
   n:=cardinality(r.remaining);
   i:=r.active;
   if action='pick' then
     idx:=(payload->>'index')::int;
     val:=r.scores[idx+1];
     if val is null or val<0 or r.moves @> jsonb_build_array(jsonb_build_object('idx',idx)) then raise exception 'Speler ongeldig of al ingezet.'; end if;
     bust:=darts and val>r.remaining[i];
     if not bust then r.remaining[i]:=r.remaining[i]-val; end if;
     r.finished[i]:=r.remaining[i]<=0;
   elsif action='hold' then
     if darts or not exists(select from jsonb_array_elements(r.moves) m where (m->>'seat')::int=i and m->>'action'='pick') then raise exception 'Stoppen kan nu niet.'; end if;
     r.finished[i]:=true;
   end if;
   r.moves:=r.moves||jsonb_build_object('action',action,'seat',i,'idx',idx,'bust',bust);
   if not(false=any(r.finished)) or (darts and r.remaining[i]=0)
     or (action='pick' and not exists(
       select from unnest(r.scores) with ordinality s(v,k)
       where (not darts or (v>0 and v<=any(r.remaining)))
       and not (r.moves @> jsonb_build_array(jsonb_build_object('idx',k-1)))
     )) then r.phase:='done';
   else
     loop r.active:=r.active%n+1; exit when not r.finished[r.active]; end loop;
   end if;
 else raise exception 'Deze actie is nu niet toegestaan.'; end if;
 if action<>'read' then
   r.rev:=r.rev+1;
   update voetbal.rooms set config=r.config,members=r.members,names=r.names,remaining=r.remaining,finished=r.finished,
     moves=r.moves,phase=r.phase,active=r.active,rev=r.rev where code=pin;
 end if;
 return jsonb_build_object('pin',pin,'host',host,'seat',array_position(r.members,u),'names',r.names,'config',r.config,
   'playingCount',cardinality(r.remaining),'moves',r.moves,'phase',r.phase,'active',r.active,'rev',r.rev);
end $$;
revoke execute on function public.voetbal(text,text,jsonb) from public,anon;
grant execute on function public.voetbal(text,text,jsonb) to authenticated;
commit;
