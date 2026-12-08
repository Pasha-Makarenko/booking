\set ON_ERROR_STOP on

delete from bookings where account_id in (select id from accounts where email like 'load-%@example.com');
delete from sessions where account_id in (select id from accounts where email like 'load-%@example.com');
delete from accounts where email like 'load-%@example.com';
delete from resources where name like 'Load room %';

insert into accounts (id, created_at, updated_at, email, hashed_password)
select uuidv7(), now(), now(), 'load-' || g || '@example.com', :'pwd_hash'
from generate_series(1, 5000) g;

insert into resources (id, created_at, updated_at, name, description)
select uuidv7(), now(), now(), 'Load room ' || g, 'Generated resource number ' || g
from generate_series(1, 2000) g;

insert into bookings (id, created_at, updated_at, account_id, resource_id, start_date, end_date, cancelled_at)
select uuidv7(), now(), now(), a.id, r.id,
       timestamptz '2031-01-01 00:00:00+00' + (s * interval '2 hours'),
       timestamptz '2031-01-01 00:00:00+00' + (s * interval '2 hours') + interval '1 hour',
       case when (r.n + s) % 20 = 0 then now() end
from (select id, row_number() over (order by name) as n from resources where name like 'Load room %') r
cross join generate_series(0, 149) s
join (select id, row_number() over (order by email) as n from accounts where email like 'load-%@example.com') a
  on a.n = ((r.n * 7 + s * 13) % 5000) + 1;

analyze accounts;
analyze resources;
analyze bookings;

select (select count(*) from accounts) as accounts,
       (select count(*) from resources) as resources,
       (select count(*) from bookings) as bookings;
