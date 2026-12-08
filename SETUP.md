# CodeWrapped setup

## Run the visual preview

```sh
npm install
npm run dev
```

Open `http://localhost:3000/preview`. Preview routes use clearly labeled sample values and do not call GitHub collection or OAuth. The normal application routes keep their live backend behavior.

## Configure GitHub OAuth for live recaps

1. On GitHub, open **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Use the local URL printed by `npm run dev` (this workspace is currently on `http://localhost:3003`; if yours starts on port 3000, use that instead). Set **Application name** to `CodeWrapped` and use that same URL as the **Homepage URL**.
3. Set **Authorization callback URL** to `<your-local-url>/api/auth/github/callback`, then register the app. The URL and port must match the one in `NEXT_PUBLIC_APP_URL`.
4. Copy its **Client ID** and create/copy a **Client Secret**.
5. Create a local `.env.local` from `.env.example`, and set:

   ```env
   NEXT_PUBLIC_APP_URL=http://localhost:3003
   GITHUB_CLIENT_ID=your-client-id
   GITHUB_CLIENT_SECRET=your-client-secret
   TOKEN_ENCRYPTION_KEY=your-generated-key
   ```

6. Generate the encryption key locally with Node.js (it must remain private):

   ```sh
   node -e 'console.log(require("node:crypto").randomBytes(32).toString("base64url"))'
   ```

   Paste that output into `TOKEN_ENCRYPTION_KEY` in `.env.local`. Never send the Client Secret or encryption key in chat or commit `.env.local`.

7. Restart `npm run dev`, enter a GitHub profile URL, and authorize the `read:user` scope. CodeWrapped does not request repository write access.

OAuth secrets are required to test the real authorization redirect and callback. A real GitHub account is required for a live collection run.

For a fresh setup that starts on port 3000, use `http://localhost:3000` in both GitHub fields and `NEXT_PUBLIC_APP_URL`.

## Share-link storage

Local development uses the `.data/shares` file store. For a multi-instance production deployment, create a Redis REST database (for example, Upstash) and configure:

```env
SHARE_KV_REST_API_URL=https://your-redis-rest-endpoint
SHARE_KV_REST_API_TOKEN=your-private-token
```

### Upstash + Vercel setup

1. Sign in to the [Upstash Console](https://console.upstash.com/) and open **Redis**.
2. Choose **Create Database**. Name it something like `codewrapped-staging` and choose a region near the Vercel function region you plan to use. The database can be dedicated to this app/environment.
3. Open the new database's **Details** or **Connect** section, choose the **REST API** connection details, and copy the REST URL and standard REST token. The standard token is secret because it can read and write the database.
4. In Vercel, open the CodeWrapped project → **Settings → Environment Variables**. Add:
   - `SHARE_KV_REST_API_URL` = the Upstash REST URL
   - `SHARE_KV_REST_API_TOKEN` = the Upstash standard REST token
5. Apply both variables to **Preview** and, if Vercel offers branch targeting, select the `staging` branch. Add separate Production-scoped variables only when configuring production.
6. Save the variables and redeploy the `staging` deployment. Vercel only provides changed environment variables to new deployments.

This project calls Upstash's REST endpoint directly, so you do not need to install the Upstash SDK. The same Redis database backs two small data sets:

- Share records: a story snapshot, owner ID, creation time, active state, and optional expiry. Share records are fetched by their random link ID; Redis expires records with a configured TTL.
- Rate-limit counters: short-lived counters shared by Vercel instances so requests do not get separate per-instance limits.

This is not a relational database, and it does not store a user's GitHub repository collection or OAuth token. Share records contain the recap story that the user explicitly chooses to publish by creating a share link. The local file fallback is for development only; using it across Vercel instances would make records inconsistent. If Redis is unavailable, rate limiting currently falls back to in-memory limits per instance; it is not deployment-wide during that outage.

See [Upstash's Vercel integration guide](https://upstash.com/docs/redis/howto/vercelintegration) or [Redis REST API guide](https://upstash.com/docs/redis/features/restapi) for current dashboard steps and REST credentials.

## Disconnect and delete data

On the final recap export screen, **GitHub connection & data** provides separate actions to disconnect GitHub or delete the account's CodeWrapped data. Disconnect clears the local session and cached collections while leaving public share links available. Delete data removes the owner's share records, clears cached collections, attempts to revoke the OAuth grant, and clears the session cookie. Durable deletion of deployed share links requires the Redis REST credentials above.

## Current data scope

The collector uses GitHub's contribution calendar, public owned repository metadata/languages, and bounded authored activity searches. Private repository metadata and source code are excluded. Repository language totals describe current public repository composition, not code authored during the selected year. Coverage is attached to calculated metrics so partial results are labeled.
