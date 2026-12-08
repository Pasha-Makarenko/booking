\set ON_ERROR_STOP on
\pset footer off
\echo
\echo '== кількість рядків'
select (select count(*) from accounts) as accounts, (select count(*) from resources) as resources,
       (select count(*) from bookings) as bookings;

\echo
\echo '== 1. список ресурсів: сторінка і count'
explain (analyze, buffers, costs off, timing off) select * from resources limit 20 offset 500;
explain (analyze, buffers, costs off, timing off) select count(*) from resources;

\echo
\echo '== 2a. вільні ресурси у вікні, було: два порівняння дат, seq scan по bookings'
explain (analyze, buffers, costs off, timing off)
select r.* from resources r
where not exists (
  select 1 from bookings b
  where b.resource_id = r.id and b.cancelled_at is null
    and b.start_date < timestamptz '2031-03-01 11:00+00' and b.end_date > timestamptz '2031-03-01 10:00+00'
)
limit 20;

\echo
\echo '== 2b. стало: оператор && на діапазонах, gist індекс bookings_no_overlap'
explain (analyze, buffers, costs off, timing off)
select r.* from resources r
where not exists (
  select 1 from bookings b
  where b.resource_id = r.id and b.cancelled_at is null
    and tstzrange(b.start_date, b.end_date) && tstzrange(timestamptz '2031-03-01 10:00+00', timestamptz '2031-03-01 11:00+00')
)
limit 20;
explain (analyze, buffers, costs off, timing off)
select count(*) from resources r
where not exists (
  select 1 from bookings b
  where b.resource_id = r.id and b.cancelled_at is null
    and tstzrange(b.start_date, b.end_date) && tstzrange(timestamptz '2031-03-01 10:00+00', timestamptz '2031-03-01 11:00+00')
);

\echo
\echo '== 3. мої бронювання: фільтр по account_id'
select id as load_account from accounts where email = 'load-7@example.com' \gset
explain (analyze, buffers, costs off, timing off)
select * from bookings where account_id = :'load_account' limit 20;
explain (analyze, buffers, costs off, timing off)
select count(*) from bookings where account_id = :'load_account';

\echo
\echo '== 4. вставка броні: exclusion constraint'
begin;
explain (analyze, buffers, costs off, timing off)
insert into bookings (id, created_at, updated_at, account_id, resource_id, start_date, end_date)
select uuidv7(), now(), now(), :'load_account', id, timestamptz '2045-01-01 10:00+00', timestamptz '2045-01-01 11:00+00'
from resources where name = 'Load room 1';
rollback;
