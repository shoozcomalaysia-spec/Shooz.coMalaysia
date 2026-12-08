# Shooz.coMalaysia storefront

A responsive footwear storefront with a premium sports-retail feel, product catalogue, size selection, shopping bag, Kajang order requests, WhatsApp follow-up, and an administrator studio. It uses Shooz's own identity and does not use Adidas branding or assets.

## Important: backend setup is required

The site currently shows a preview catalogue until connected to Supabase. The administrator dashboard, shared product edits/photos, and order inbox require a Supabase project. This is intentionally not simulated with browser-only storage: the admin tools are protected by Supabase Auth and row-level security (RLS).

### 1. Create and configure Supabase

1. Create a project at [supabase.com](https://supabase.com/) and keep its database password private.
2. In the project's **SQL Editor**, run the full contents of [`supabase/schema.sql`](supabase/schema.sql).
3. In **Project Settings → API**, copy the Project URL and the public `anon` key. Do not copy or publish the `service_role` key.
4. Put the URL and `anon` key in `config.js` as `supabaseUrl` and `supabaseAnonKey`.
5. In **Authentication → Users**, create the owner's user with a strong password. Disable public sign-ups in Authentication settings.
6. Copy that user's UUID and run this in the SQL Editor, replacing the placeholder with the UUID:

   ```sql
   insert into public.admin_users (user_id) values ('YOUR_AUTH_USER_UUID');
   ```

7. Deploy the repository with GitHub Pages or another static host. Use HTTPS. The admin signs in with the account created above. Visitors can browse products and submit order requests; order follow-up opens WhatsApp **+60 11-6392 328**.

### 2. Administrator controls

Open **ADMIN** on the website and sign in. The administrator can add, edit, publish/hide, and delete products; set MYR prices, categories, sizes, badges, descriptions, and upload photos; and view incoming order requests and update their status. Catalogue and order changes are stored centrally, so they are not limited to one browser.

### 3. Payments and privacy

The checkout is an **order request**, not a card payment gateway. It never asks customers to enter a card number or security code. The customer selects a preferred option (Visa/card, QR, or discuss) and the store confirms availability, delivery fees, and a secure payment route separately. To accept online card payments, integrate a supported payment provider on a trusted server/edge function; never put payment secret keys in `config.js` or browser JavaScript. QR collection can be handled by sharing the merchant's verified QR after the order is confirmed.

The order form stores customer name, phone, address, selected items, and order status in the configured Supabase project. Restrict project access, use a privacy notice appropriate to your business, and periodically remove records you no longer need. Public order submission can attract spam; before broad launch, add CAPTCHA/rate limiting or submit orders through a server-side function.

### Files

- `index.html` — storefront structure
- `styles.css` — responsive visual design
- `app.js` — catalogue, bag, order requests, and authenticated admin dashboard
- `config.js` — public Supabase URL/key and WhatsApp number
- `supabase/schema.sql` — database, RLS policies, and product-image storage setup
