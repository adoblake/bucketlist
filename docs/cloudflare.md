# Hosting Bucketlist on Cloudflare

Cloudflare Workers serves the whole app from **one address**:

| Address | What it is |
| --- | --- |
| `/` | the court map (the same app as on GitHub Pages) |
| `/play/` | shared courts and games |
| `/community/` | Groups & chat |
| `/api/…` | the API, backed by a D1 database and an R2 bucket for court photos |
| `/legal/privacy/`, `/legal/terms/`, `/legal/delete-account/` | the legal pages |
| `/.well-known/assetlinks.json` | the file the Android app uses to prove it owns the site (added after the first Play upload) |

Everything fits Cloudflare's free tier at today's size. The **Deploy to Cloudflare** workflow builds and deploys on every push to `main` and after each monthly court refresh. It does nothing until Cloudflare is connected.

## One-time setup (about 15 minutes)

1. **Create a free Cloudflare account** at dash.cloudflare.com.
2. **Choose your workers.dev name:** open **Workers & Pages** once. Cloudflare asks you to pick a subdomain, for example `hoops`. Your first address will be `https://bucketlist.hoops.workers.dev/`.
3. **Turn on R2** (photo storage): open **R2 Object Storage** and click through the prompt. Cloudflare asks for a payment method even for the free tier (10 GB free).
4. **Create an API token:** **My Profile → API Tokens → Create Token**.
   - Start from the **Edit Cloudflare Workers** template.
   - Add the permission **Account → D1 → Edit**.
   - Under **Account Resources**, choose your account. Under **Zone Resources**, choose **All zones** (needed later for a custom domain).
   - Create the token and copy it. Cloudflare shows it only once.
5. **Find your Account ID:** it's on the **Workers & Pages** overview page, in the right-hand column (32 letters and digits).
6. **Add both to GitHub:** in the repository, open **Settings → Secrets and variables → Actions → New repository secret**, and add:
   - `CLOUDFLARE_API_TOKEN`: the token from step 4
   - `CLOUDFLARE_ACCOUNT_ID`: the ID from step 5
7. **Deploy:** open **Actions → Deploy to Cloudflare → Run workflow**.
   - The first run creates the database (`bucketlist`) and the photo bucket (`bucketlist-photos`).
   - It applies all migrations, deploys, and checks the live site.
   - The last step's log ends with `Live at https://bucketlist.<your-name>.workers.dev/`.

## Optional settings (repository variables)

Set these under **Settings → Secrets and variables → Actions → Variables**, then re-run the workflow. They're public values, not secrets.

| Variable | What it does |
| --- | --- |
| `CF_CUSTOM_DOMAIN` | Serve the app at your own domain, for example `bucketlist.app`. The domain must be on your Cloudflare account. The simplest way is to buy it through **Cloudflare Registrar**. |
| `EMAIL_AUTH_ENABLED`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Turn on email sign-in ([email-sign-in.md](email-sign-in.md)). Use the publishable key (`sb_publishable_…`), never the secret key. |
| `MODERATOR_IDS` | Comma-separated account IDs that can review reports ([moderation.md](moderation.md)). On Cloudflare they look like `email:…`. |

## What's different from ChatGPT Sites

- **Sign-in is email only.** "Continue with ChatGPT" works only on ChatGPT Sites, so the Cloudflare build hides it. It also ignores ChatGPT's identity headers, so nobody can fake them. Until email sign-in is turned on, people can browse but not sign in. The pages say sign-in is being set up.
- **Fresh database.** Groups, messages, pinned courts and games on ChatGPT Sites stay there; Cloudflare starts empty. The nationwide court directory and the map are part of the site, so they're there from the first deploy.
- **The current sites keep working.** GitHub Pages and ChatGPT Sites are unchanged until you switch over. Switching means pointing `public/site-config.js` at the new address, so the old map links people to it.

## Working on it locally

```sh
npm run dev:cloudflare     # builds for http://127.0.0.1:8787/, applies migrations to a local D1, runs wrangler dev
npm run test:cloudflare    # the same build in Cloudflare's runtime, checked in a browser (also part of npm run test:all)
```

`npm run build:cloudflare` (with `SITE_URL` set) writes `cloudflare-dist/`. It doesn't change the committed `BucketList.html` or `web-dist/`.
