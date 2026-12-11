# Deploying CarePanel

The easiest free setup: **MongoDB Atlas** (database) + **Render** (runs the website). About 20 minutes total.
Docker and VPS options are further down.

---

## Step 1 — Create the database (MongoDB Atlas)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a **free (M0) cluster**. For users in India, pick the **AWS Mumbai (ap-south-1)** region.
2. **Database Access** → *Add New Database User* → pick a username and a strong password. Note both down.
3. **Network Access** → *Add IP Address* → `0.0.0.0/0` (allow from anywhere). Render's free tier has no fixed IP, so this is needed. Your database password is what protects it.
4. **Database** → *Connect* → *Drivers* → copy the connection string. It looks like:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   Put your password in, and add a database name after `.net/`:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/carepanel?retryWrites=true&w=majority
   ```
   If your password contains `@ : / ? #`, URL-encode those characters (for example `@` → `%40`).

## Step 2 — Put the code on GitHub

```bash
cd carepanel
git init
git add .
git commit -m "CarePanel MERN app"
# create an empty repository on github.com, then:
git remote add origin https://github.com/YOUR-USERNAME/carepanel.git
git branch -M main
git push -u origin main
```
The `.gitignore` already keeps `node_modules` and `.env` files out of Git. Never commit your `.env`.

## Step 3 — Deploy on Render

1. Sign up at https://render.com with your GitHub account.
2. Click **New → Blueprint** and pick your `carepanel` repository. Render reads `render.yaml` automatically.
3. Render asks for the secret values:
   - `MONGODB_URI` — the Atlas string from Step 1
   - `ADMIN_EMAIL` — your login email
   - `ADMIN_PASSWORD` — a strong password (at least 10 characters)

   `JWT_SECRET` is generated for you.
4. Click **Apply**. The first build takes 3–5 minutes.
5. Open the URL Render gives you (like `https://carepanel-xxxx.onrender.com`) and sign in with your admin email and password.

**Prefer to set it up by hand instead of a Blueprint?** Use *New → Web Service*, then:
- Build command: `npm run build`
- Start command: `npm start`
- Environment variables: `MONGODB_URI`, `JWT_SECRET` (a random string of 32+ characters), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NODE_ENV=production`

**Note on the free plan:** the site sleeps after about 15 minutes of no traffic. The next visit then takes 30–60 seconds to wake it. A paid instance stays awake.

### Custom domain (optional)
In Render, go to *Settings → Custom Domains → Add*, then add the CNAME record it shows at your domain registrar. HTTPS is set up automatically.

---

## Alternative: Docker (any VPS, Railway, Fly.io, AWS, etc.)

```bash
docker build -t carepanel .
docker run -d -p 5000:5000 \
  -e MONGODB_URI="mongodb+srv://..." \
  -e JWT_SECRET="$(openssl rand -hex 48)" \
  -e ADMIN_EMAIL="you@example.com" \
  -e ADMIN_PASSWORD="a-strong-password" \
  --name carepanel --restart unless-stopped carepanel
```
Put it behind HTTPS (Nginx/Caddy, or your platform's load balancer).

## Alternative: plain VPS without Docker (Ubuntu)

```bash
# Install Node 22, then:
git clone https://github.com/YOUR-USERNAME/carepanel.git && cd carepanel
cp server/.env.example server/.env && nano server/.env     # fill in the values
npm run build
sudo npm i -g pm2
pm2 start "npm start" --name carepanel && pm2 save && pm2 startup
```
Then point Nginx (or Caddy) at `localhost:5000` and enable HTTPS with Let's Encrypt.

---

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Random string, 32+ characters. Signs login tokens. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | first run | Creates the first admin account if it doesn't exist yet |
| `ADMIN_NAME` | no | Display name for that admin |
| `PORT` | no | Defaults to 5000. Render sets this automatically. |
| `CLIENT_ORIGIN` | no | Only needed if you host the React app on a different domain from the API |

Changing `ADMIN_PASSWORD` later does **not** change an existing account's password. It is only used to create the account the first time.

## Troubleshooting
- **"Startup failed: MONGODB_URI is not set" / "JWT_SECRET must be…"** — set the missing environment variable in your host's settings.
- **"Startup failed: … authentication failed"** — the Atlas username or password in `MONGODB_URI` is wrong, or a special character isn't URL-encoded.
- **"Startup failed: … timed out" / "Server selection"** — in Atlas Network Access, allow `0.0.0.0/0` (or your server's IP).
- **Can't sign in** — check that `ADMIN_EMAIL` matches what you type. Render's *Logs* tab shows "Created admin account …" on the first start.
- **Health check:** `https://YOUR-SITE/api/health` should return `{"status":"ok"}`.
