# Mawj (موج) - Marsa Matrouh yacht seats

Static site (GitHub Pages) + free Supabase backend. Shared trips, price per person, InstaPay transfer proof, owner dashboard.

- `index.html` customer site. `admin.html` owner dashboard (mobile first, Arabic).
- `config.js` settings. Empty `supabaseUrl` = offline demo saved in the browser only (dashboard password: demo).
- `supabase/schema.sql` database, security rules, private bucket for transfer screenshots, demo yachts.
- `data.js` demo yachts used only by the offline demo.

## Go live (about 10 minutes)
1. supabase.com > New project (free).
2. SQL Editor > paste `supabase/schema.sql` > Run.
3. Authentication > Users > Add user (owner email + password). Then Sign In / Providers > turn OFF "Allow new users to sign up".
4. Project Settings > API: copy Project URL and the `anon public` key into `config.js`. Nothing else goes in `config.js`.
5. Commit. Open `/admin.html`, sign in, and fill the Settings tab (company name, WhatsApp, InstaPay handle/number/name). Yacht photos: upload your own from the phone in the Trips tab, or pick a bundled one.

If you already ran an older `schema.sql`, run the new one again: it only adds the settings table and the yacht photo bucket.

Notes: seats are held 2 hours for an unpaid booking, and until the owner decides once a transfer screenshot is uploaded. Free Supabase projects pause after 7 days with no activity.
