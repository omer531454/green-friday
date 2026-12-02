-- Add your first administrator (replace with a real address).
insert into public.admin_users (email, role) values ('admin@example.com', 'admin')
on conflict do nothing;
