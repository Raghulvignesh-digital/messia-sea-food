# Messia Sea Food

Online fish ordering platform for Messia Sea Food, Chennai. Fresh Fish. Fresh Delivery.

## Status: Feature-complete for initial launch

Built: Supabase catalog and admin management; storefront, cart and checkout; order placement and tracking;
admin orders, customers, dashboard, delivery areas and shop settings; WhatsApp confirmations; and PWA/mobile install support.

Before production: run all Supabase migrations, test end-to-end, create a client deployment, and verify the custom domain and HTTPS.

## Latest database migrations

Run all files in `supabase/migrations/` once, in numeric order. If an admin order update reports that
`public.admin_update_order` cannot be found, run `supabase/migrations/004_admin_orders_repair.sql`.

## Run it

```
npm install
npm run dev
```

The `.env` file holds the Supabase URL and the publishable key. Only ever use the publishable key in this project.

## One-time Supabase setup

1. Supabase dashboard > SQL Editor > New query. Paste all of `supabase/migrations/001_schema.sql` and click Run.
2. New query again. Paste `supabase/seed.sql` and Run (adds demo categories and demo products).
3. Authentication > Users > Add user > Create new user. Enter your admin email and a strong password, and tick Auto Confirm User.
4. SQL Editor, run this with your admin email:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'YOUR_ADMIN_EMAIL';
```

5. Authentication > Sign In / Providers (or Settings): switch OFF "Allow new users to sign up", so only you can have an account.
6. Open http://localhost:5173/admin/login and sign in.
