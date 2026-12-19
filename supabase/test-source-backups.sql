begin;
insert into auth.users(id,aud,role,email) values ('b45bc342-4afd-4bcb-ad48-16887f7f1901','authenticated','authenticated','footnotes-rls-a@example.invalid'),('b45bc342-4afd-4bcb-ad48-16887f7f1902','authenticated','authenticated','footnotes-rls-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','b45bc342-4afd-4bcb-ad48-16887f7f1901',true);
do $$ begin
insert into public.footnotes_source_backups(snapshot) values ('{"sources":[]}');
if (select count(*) from public.footnotes_source_backups) <> 1 then raise exception 'owner read failed'; end if;
update public.footnotes_source_backups set snapshot='{"sources":[],"privacy":{}}'; if not found then raise exception 'owner update failed'; end if;
begin update public.footnotes_source_backups set owner_id='b45bc342-4afd-4bcb-ad48-16887f7f1902'; raise exception 'owner reassignment allowed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','b45bc342-4afd-4bcb-ad48-16887f7f1902',true);
do $$ begin
if exists(select from public.footnotes_source_backups) then raise exception 'cross read allowed';end if;
update public.footnotes_source_backups set snapshot='{}';if found then raise exception 'cross update allowed';end if;
delete from public.footnotes_source_backups;if found then raise exception 'cross delete allowed';end if;
begin insert into public.footnotes_source_backups(owner_id,snapshot) values('b45bc342-4afd-4bcb-ad48-16887f7f1901','{}');raise exception 'cross insert allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','b45bc342-4afd-4bcb-ad48-16887f7f1901',true);
do $$begin delete from public.footnotes_source_backups;if not found then raise exception 'owner delete failed';end if;end $$;
reset role;
set local role anon;
do $$begin begin perform * from public.footnotes_source_backups;raise exception 'anon read allowed';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'PASS: owner CRUD, cross-owner CRUD denied, anon access denied' as result;
rollback;
