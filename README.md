# yajohny.com

Personal site and blog of Jonibek Yarashev. Built with [Astro](https://astro.build), running on a
Cloudflare Worker, with posts stored in a Cloudflare D1 database.

- `/` homepage: `src/pages/index.astro`, styles in `src/styles/site.css`
- `/blog` and `/blog/<address>` published posts
- `/admin` write, preview, publish, unpublish and delete posts (password protected)
- `/rss.xml`, `/sitemap.xml`

Publishing a post in `/admin` makes it live immediately. A deploy is only needed for code changes.

## Run it locally

```bash
npm install                                          # install dependencies
echo "ADMIN_PASSWORD=choose-a-local-password" > .dev.vars   # local login, at least 12 characters, not committed
npm run db:local                                     # create the local database
npm run dev                                          # http://localhost:4321
```

Local posts and live posts are separate databases.

## First deploy

```bash
npx wrangler login                                   # log in to Cloudflare in the browser
npx wrangler d1 create yajohny-blog                  # create the database; copy its database_id into wrangler.jsonc
npm run db:remote                                    # create the tables in it
npx wrangler secret put ADMIN_PASSWORD               # set the live admin password, at least 12 characters
npm run deploy                                       # build and deploy
```

Custom domain: Cloudflare dashboard → Workers & Pages → `yajohny` → Settings → Domains & Routes.

## Later

```bash
npm run deploy                                       # after code changes
npm run db:remote                                    # after adding a file to migrations/
npx wrangler secret put ADMIN_PASSWORD               # change the password; signs out every session
npx wrangler d1 export yajohny-blog --remote --output backup.sql   # back up the posts (do not commit it)
```

## Admin security

- The password is a Worker secret. It is never in this repository.
- 5 failed logins from one address block it for 15 minutes.
- Sessions last 14 days. Only a hash of the session token is stored.
- Raw HTML in posts is shown as text, not run.
