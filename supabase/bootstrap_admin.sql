-- First-admin bootstrap. Run in Supabase Dashboard > SQL Editor, in two steps. No secrets are stored in this file.

-- STEP 1 (run once): creates a one-time invite for Fred and shows the code in the results. Give that code to Fred privately.
insert into public.invites (code, note, created_by)
values (upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 4) || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 4)), 'Founder', null)
returning code;

-- STEP 2 (after Fred has entered the code and created his account on the site):
-- replace FRED_EMAIL_HERE with the email Fred signed up with, then run.
update public.members set role = 'admin', status = 'approved'
where id = (select id from auth.users where email = lower('FRED_EMAIL_HERE'));
select name, handle, role, status from public.members;
