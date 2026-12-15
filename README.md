# PHIRLO — Full Marketplace Starter

A mobile-responsive marketplace starter built with React + Vite + Supabase. It includes:
- Buyer and seller email/password sign-up and login
- Seller product submission with multiple image uploads
- Product listings held as `pending` until admin approval
- Public browse/search/category filters for approved listings
- Seller dashboard for own listings and statuses
- Admin dashboard to approve, reject and mark products sold
- WhatsApp buyer enquiries to **+91 77570 35206**\n- Job board: employers can post vacancies; candidates browse and enquire/apply via employer WhatsApp\n- Admin approval/rejection workflow for job posts
- Row Level Security (RLS) policies in `supabase/setup.sql`

## Important limitations / launch requirements

This is a deployable MVP, not a fully audited commercial platform. The job board is an introductory listing feature; verify employers and vacancies carefully. Never allow job posts that demand registration fees, deposits, OTPs or bank credentials. It does not include payments, shipping, chat inbox, automated dispute handling, KYC, refund workflow, or moderation automation. Buyers and sellers transact directly. Before public launch, add proper Terms, Privacy Policy, grievance contact, prohibited-items rules, and verify applicable Indian marketplace/e-commerce obligations. Never add a Supabase `service_role` key to frontend environment variables.

The site currently supports separate buyer and seller accounts. For the first admin account, sign up normally, then promote your own profile to `admin` using the SQL instruction below. Do not expose admin credentials.

## Mobile-friendly setup

You can do the setup from an Android phone using Chrome with **Desktop site** enabled where needed. Easiest flow:
1. Download and extract this ZIP using your phone's Files app.
2. Create a GitHub account at https://github.com and create a new repository named `phirlo-marketplace`.
3. Upload the extracted project files/folders to that repository. Ensure `package.json`, `index.html`, `src/`, and `supabase/` are at the repository root (not nested inside another folder).
4. Create a Supabase project at https://supabase.com/dashboard.
5. In Supabase, open **SQL Editor → New query**, paste all contents of `supabase/setup.sql`, and Run.
6. In Supabase **Storage → New bucket**, create bucket named `product-images`, and turn **Public bucket** ON. The SQL file adds upload/delete policies. Public read is needed to show approved product photos.
7. In Supabase **Authentication → URL Configuration**, set Site URL to your Vercel deployment URL after deployment. Add that URL to Redirect URLs. For testing, email/password auth can be used. If email confirmation is enabled, users must confirm their email before login.
8. In Supabase **Project Settings → API** (or API Keys), copy the Project URL and the publishable key / anon public key. Do NOT use the `service_role` / secret key.
9. Create a Vercel account at https://vercel.com and import the GitHub repository.
10. In Vercel project settings → Environment Variables, add:
    - `VITE_SUPABASE_URL` = Supabase Project URL
    - `VITE_SUPABASE_ANON_KEY` = Supabase publishable/anon public key
    - `VITE_WHATSAPP_NUMBER` = `917757035206`
11. Deploy (or redeploy after adding variables). Vercel builds using `npm run build` and output directory `dist`.
12. Open your deployed website and create your own account with your email.
13. In Supabase **SQL Editor**, run this statement after replacing the email:
    ```sql
    update public.profiles
    set role = 'admin'
    where id = (select id from auth.users where email = 'YOUR_LOGIN_EMAIL');
    ```
14. Sign out and sign in again on the website. The Admin link should appear. Test seller sign-up, product upload, pending status, admin approval, public listing, and WhatsApp enquiry.

## Local development (optional)
```bash
npm install
cp .env.example .env
# Fill .env with Supabase values
npm run dev
```

## Database and security notes
- RLS is enabled on profiles and products.
- Public visitors can read approved products only.
- Sellers can create pending listings and read their own listings.
- Admin role is assigned manually by the project owner in Supabase SQL.
- Product image bucket is public so public product images can render; uploads are restricted to a folder matching the authenticated user's UUID.
- Never paste secret/service-role keys into Vercel `VITE_` variables or browser code.
- This MVP has no automated phone OTP verification. A seller-provided phone number is profile data and is not publicly displayed in the catalogue.
- The first version uses WhatsApp enquiry to the platform number. It does not automatically disclose seller phone numbers to buyers.
- Ensure all listing photos are authorized and products are lawful, genuine, and not stolen or recalled.

## Brand note
“PHIRLO” is a proposed working brand. Trademark and domain availability have not been verified. Search similar marks in the relevant classes before investing in branding or launching commercially.
