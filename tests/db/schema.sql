create schema t; grant usage on schema t to public;
create function t.fails(q text, why text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm ~ why or sqlstate = why then raise notice 'ok   blocked: %', left(q,110); return; end if;
    raise exception 'WRONG ERROR % % for %', sqlstate, sqlerrm, q; end;
  raise exception 'NOT BLOCKED: %', q; end $$;
create function t.eq(what text, a numeric, b numeric) returns void language plpgsql as $$
begin if a is distinct from b then raise exception '% got % want %', what, a, b; end if; raise notice 'ok   %: %', what, a; end $$;

insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-00000000000a','{"full_name":"A"}'),('00000000-0000-0000-0000-00000000000b','{}');
select t.eq('starter categories', (select count(*) from categories where user_id='00000000-0000-0000-0000-00000000000a'), 21);
-- user A
set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select t.eq('A sees one profile', (select count(*) from profiles), 1);
select id a1 from accounts where name='Everyday' \gset
select id a2 from accounts where name='Cash' \gset
select id food from categories where name='Food' \gset
select id subc from categories where name='Subscriptions' \gset
select id wage from categories where name='Wages' \gset
update accounts set opening_balance=1000 where id=:a1;
insert into accounts(name,kind,bill_day) values('Credit card','credit_card',5) returning id cc \gset
insert into subscriptions(name,price,next_due_on,account_id,category_id) values('Family plan',400,'2026-12-14',:a1,:subc) returning id s \gset
insert into subscription_members(subscription_id,person) values(:s,'P1'),(:s,'P2'),(:s,'P3');
-- pay 400 split by four
insert into transactions(happened_on,name,kind,amount,account_id,category_id,subscription_id,due_on) values('2026-12-14','Family plan','expense',100,:a1,:subc,:s,'2026-12-14');
insert into loans(direction,person,subscription_id,subscription_due_on) select 'lent',person,:s,'2026-12-14' from subscription_members;
insert into transactions(happened_on,name,kind,amount,account_id,loan_id) select '2026-12-14','share','loan_out',100,:a1,id from loans;
select t.eq('balance after paying 400', (select balance from account_balances where account_id=:a1), 600);
select t.eq('counted as spending', (select sum(amount) from transactions where kind='expense'), 100);
select t.eq('friends owe', (select sum(still_owed) from loan_balances), 300);
insert into transactions(happened_on,name,kind,amount,account_id,loan_id) select '2026-12-15','P1 paid','loan_in',100,:a1,min(id) from loans;
select t.eq('balance after one friend pays', (select balance from account_balances where account_id=:a1), 700);
select t.eq('friends owe after', (select sum(still_owed) from loan_balances), 200);
select t.fails(format($$insert into transactions(happened_on,name,kind,amount,account_id,category_id,subscription_id,due_on) values('2026-12-14','again','expense',100,%s,%s,%s,'2026-12-14')$$,:a1,:subc,:s),'23505');
-- credit card: buy counts once, bill is a transfer
insert into transactions(happened_on,name,kind,amount,account_id,category_id) values('2026-12-16','Shoes','expense',250,:cc,:food);
insert into transactions(happened_on,name,kind,amount,account_id,to_account_id) values('2026-12-17','Card bill','transfer',250,:a1,:cc);
select t.eq('card after bill', (select balance from account_balances where account_id=:cc), 0);
select t.eq('main after bill', (select balance from account_balances where account_id=:a1), 450);
select t.eq('spending after bill', (select sum(amount) from transactions where kind='expense'), 350);
insert into transactions(happened_on,name,kind,amount,account_id) values('2026-12-18','Balance adjustment','adjustment',-50,:a1);
select t.eq('adjusted down', (select balance from account_balances where account_id=:a1), 400);
-- installment twice, borrowed
insert into installments(name,payment_amount,payment_count,paid_before,due_day,first_month,account_id,category_id) values('Laptop',1500,10,4,31,'2026-12-01',:a1,:food) returning id i \gset
insert into transactions(happened_on,name,kind,amount,account_id,category_id,installment_id,due_on) values('2026-12-20','Laptop','expense',1500,:a1,:food,:i,'2026-12-31');
select t.fails(format($$insert into transactions(happened_on,name,kind,amount,account_id,category_id,installment_id,due_on) values('2026-12-20','Laptop','expense',1500,%s,%s,%s,'2026-12-31')$$,:a1,:food,:i),'23505');
select t.eq('payments left', (select payment_count-paid_before-(select count(*) from transactions where installment_id=:i) from installments where id=:i), 5);
-- rules
select t.fails(format($$insert into transactions(happened_on,name,kind,amount,account_id,category_id) values('2026-12-01','x','expense',0,%s,%s)$$,:a1,:food),'23514');
select t.fails(format($$insert into transactions(happened_on,name,kind,amount,account_id,category_id) values('2026-12-01','x','expense',-5,%s,%s)$$,:a1,:food),'23514');
select t.fails(format($$insert into transactions(happened_on,name,kind,amount,account_id,category_id) values('2026-12-01','x','expense',5,%s,%s)$$,:a1,:wage),'23503');
select t.fails(format($$insert into transactions(happened_on,name,kind,amount,account_id,to_account_id) values('2026-12-01','x','transfer',5,%s,%s)$$,:a1,:a1),'23514');
select t.fails(format('delete from categories where id=%s',:food),'23503');
select t.fails(format('delete from accounts where id=%s',:a2),'42501');
select t.fails(format('update accounts set removed_at=now() where id=%s',:a1),'23514');
select t.fails(format('update accounts set is_main=true where id=%s',:a2),'23505');
select t.fails($$insert into cards(account_id,name,last4) select min(id),'c','12345' from accounts$$,'23514');
insert into quick_items(position,name,category_id,amount) select g,'q'||g,:food,10 from generate_series(1,5) g;
select t.fails(format($$insert into quick_items(position,name,category_id,amount) values(6,'q',%s,1)$$,:food),'23514');
insert into spending_limits(from_month,amount) values('2026-12-01',5000);
select t.fails($$insert into spending_limits(from_month,amount) values('2026-12-01',1)$$,'23505');
insert into notifications(topic,subject,period_on) values('limit_over','category:1','2026-12-01');
select t.fails($$insert into notifications(topic,subject,period_on) values('limit_over','category:1','2026-12-01')$$,'23505');
insert into feedback(kind,message,page) select 'idea','x','Goals' from generate_series(1,10);
select t.fails($$insert into feedback(kind,message,page) values('idea','x','Goals')$$,'feedback_daily_limit');
select t.fails($$update feedback set status='fixed'$$,'42501');
select t.fails($$insert into forecasts values(auth.uid(),'2026-12-01',1,'ml',90)$$,'42501');
-- import, then undo
insert into import_batches(file_name,row_count) values('old.csv',2) returning id b \gset
insert into transactions(happened_on,name,kind,amount,account_id,category_id,import_batch_id,to_check) values('2026-11-01','x','expense',5,:a2,:food,:b,true),('2026-11-01','x','expense',5,:a2,:food,:b,true);
select t.eq('cash after import', (select balance from account_balances where account_id=:a2), -10);
delete from import_batches where id=:b;
select t.eq('cash after undo', (select balance from account_balances where account_id=:a2), 0);
-- removing a subscription keeps what was spent
delete from subscriptions where id=:s;
select t.eq('history kept', (select count(*) from transactions where name='Family plan' and subscription_id is null), 1);
-- one row in every table, so the next checks look at real rows
insert into paydays(day) values(1),(20); insert into no_spend_days(day) values('2026-12-02'); insert into dismissed_suggestions(name_key) values('haircut');
insert into cards(account_id,name,last4) values(:cc,'Credit card','0937'); insert into bills(name,amount,due_day,account_id,category_id) values('Rent',1500,1,:a1,:food);
insert into subscriptions(name,price,next_due_on,account_id,category_id) values('Music',240,'2026-12-12',:a1,:subc) returning id s2 \gset
insert into subscription_members(subscription_id,person) values(:s2,'P1'); insert into import_batches(file_name,row_count) values('b.csv',1);
reset role; insert into forecasts values('00000000-0000-0000-0000-00000000000a','2026-12-01',1,'ml',90); set role authenticated;
do $$ declare t text; n int; begin for t in select tablename from pg_tables where schemaname='public' loop
  execute format('select count(*) from public.%I', t) into n; if n=0 then raise exception 'NO ROWS in %',t; end if; end loop; raise notice 'ok   A has rows in every table'; end $$;
-- user B
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
do $$ declare t text; n int; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('select count(*) from public.%I where user_id::text like ''%%a''', t) into n;
    if n>0 then raise exception 'B SEES A in %',t; end if; end loop; raise notice 'ok   B sees none of A in any table'; end $$;
select t.eq('B cannot read A balances', (select count(*) from account_balances where account_id=:a1), 0);
with u as (update transactions set amount=1 where user_id::text like '%a' returning 1) select t.eq('B cannot edit A', (select count(*) from u), 0);
with u as (delete from transactions where user_id::text like '%a' returning 1) select t.eq('B cannot delete A', (select count(*) from u), 0);
select id bf from categories where name='Food' \gset
select t.fails(format($$insert into transactions(happened_on,name,kind,amount,account_id,category_id) values('2026-12-01','x','expense',5,%s,%s)$$,:a1,:bf),'23503');
select t.fails($$insert into no_spend_days(user_id,day) values('00000000-0000-0000-0000-00000000000a','2026-12-01')$$,'42501');
-- visitor
set role anon; set request.jwt.claim.sub='';
select t.fails('select * from transactions','42501');
select t.fails('select * from account_balances','42501');
reset role;
-- delete the whole user
delete from auth.users where id::text like '%a';
do $$ declare t text; n int; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('select count(*) from public.%I where user_id::text like ''%%a''', t) into n;
    if n>0 then raise exception 'LEFT BEHIND in %',t; end if; end loop; raise notice 'ok   deleting user A removes every row'; end $$;
-- foreign keys without an index whose first columns match
select c.conrelid::regclass tbl, pg_get_constraintdef(c.oid) from pg_constraint c where contype='f' and connamespace='public'::regnamespace
 and not exists (select 1 from pg_index i where i.indrelid=c.conrelid and (i.indkey::int2[])[0:cardinality(c.conkey[1:2])-1] @> c.conkey[1:2]);
select count(*) tables from pg_tables where schemaname='public';

-- email language and summary frequency
insert into auth.users (id, raw_user_meta_data) values('00000000-0000-0000-0000-0000000000aa','{"full_name":"C"}') on conflict do nothing;

begin; set local role authenticated; set local request.jwt.claim.sub='00000000-0000-0000-0000-0000000000aa';
update public.profiles set summary_every='weekly', email_language='th', summary_at='07:05';
select t.eq('email choices saved',(select count(*) from public.profiles where summary_every='weekly' and email_language='th'),1);
select t.fails($$update public.profiles set summary_every='yearly'$$,'23514');
select t.fails($$update public.profiles set email_language='fr'$$,'23514');
rollback;
