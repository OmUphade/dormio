# Dormio Free Online Deployment Guide (Tasks 15.7–15.9 / P-07)

Dormio is commercial software, so **do not use Vercel Hobby** (non-commercial license terms). Both options below run the full production Docker Compose stack (`postgres` + PostGIS + `pgvector`, `valkey`, `minio`, `api`, `web`, `caddy`, `backup`) at zero hosting cost.

---

## Option A — Oracle Cloud Always Free ARM VM (Primary Recommended)

### Owner Account, Signup & Click-by-Click Setup

1. **Create Oracle Cloud Free Tier Account**
   - Go to `https://www.oracle.com/cloud/free/` → click **Start for free**.
   - Choose Home Region closest to Pune (**India West (Mumbai)** or **India South (Hyderabad)**).
   - Complete debit/credit card verification (INR 1–2 temporary authorization only; zero charges if you stay strictly inside **Always Free** shapes).
2. **Create SSH Key Pair & Launch Always Free VM**
   - In Oracle Console top-left hamburger menu → **Compute → Instances → Create instance**.
   - **Name:** `dormio-prod`.
   - **Image:** click **Change image** → select **Canonical Ubuntu 22.04** (or **24.04 LTS**).
   - **Shape:** click **Change shape** → **Ampere (ARM)** → `VM.Standard.A1.Flex` (**Always Free-eligible**) → slide to **2–4 OCPUs** and **12–24 GB RAM**.
   - **Networking:** choose **Create new VCN** + **Assign a public IPv4 address**.
   - **Add SSH keys:** click **Save private key** and **Save public key** (or paste your `~/.ssh/id_ed25519.pub`).
   - Click **Create** and wait until status turns **RUNNING**; copy the **Public IPv4 address**.
3. **Open Ports 80 & 443 in Oracle VCN Security List**
   - On Instance details page → click your **Subnet** → click **Default Security List** → **Add Ingress Rules**:
     - Rule 1: Source Type `CIDR`, Source CIDR `0.0.0.0/0`, IP Protocol `TCP`, Destination Port Range `80`.
     - Rule 2: Source Type `CIDR`, Source CIDR `0.0.0.0/0`, IP Protocol `TCP`, Destination Port Range `443`.
4. **Point Free Domain / Subdomain to VM IP**
   - Either use **DuckDNS** (`https://www.duckdns.org` → sign in → add subdomain e.g. `dormio-pune` → paste VM Public IPv4 → **update ip**), **or** register a custom domain and add an **A record** `@` → `<YOUR_VM_PUBLIC_IP>` in Cloudflare DNS (**Proxy OFF / DNS Only** during initial Caddy Let's Encrypt certificate issuance).

### Server Bootstrap & Deploy Commands (Run After SSH)

```bash
ssh -i <your-private-key.key> ubuntu@<YOUR_VM_PUBLIC_IP>

# Open ports 80/443 inside Ubuntu iptables (Oracle images reject 80/443 by default)
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save

# Install Docker + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker

# Clone repo & create hardened production env
git clone <YOUR_GITHUB_REPO_URL> dormio && cd dormio
cp .env.prod.example .env.prod
```

Generate secrets and fill `.env.prod`:

- `openssl rand -hex 32` → `JWT_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `openssl rand -base64 24` → `POSTGRES_PASSWORD`, `S3_SECRET_KEY`
- `npx web-push generate-vapid-keys` → `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`

Boot stack, run DB migrations, seed Pune pilot listings, and check health:

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
docker compose --env-file .env.prod -f docker-compose.prod.yml exec api pnpm --filter @dormio/api db:migrate
docker compose --env-file .env.prod -f docker-compose.prod.yml exec api node apps/api/src/db/seed-pilot.js
bash infra/scripts/uptime-check.sh https://<YOUR_DOMAIN>
```

---

## Option B — Spare PC / College Server + Cloudflare Tunnel (Zero Open Ports)

Use when Oracle ARM capacity is out of stock or you host on a college Linux box behind NAT.

1. **Create Free Cloudflare Account & Tunnel**
   - Sign up at `https://dash.cloudflare.com`.
   - Open **Zero Trust** (left sidebar) → **Networks → Tunnels → Create a tunnel** → select **Cloudflared** → name it `dormio` → click **Save tunnel**.
   - Copy the `cloudflared` install/token command shown on screen.
2. **Map Public Hostname in Cloudflare Tunnel**
   - Under **Public Hostname → Add a public hostname**:
     - Subdomain/Domain: pick your domain (e.g., `app.<your-domain>`) or Cloudflare-managed hostname.
     - Service Type: `HTTP`
     - URL: `localhost:80`
   - Click **Save hostname**.
3. **Configure `.env.prod` & Boot Locally**
   - Set `SITE_ADDRESS=:80`, `APP_URL=https://<your-tunnel-domain>`, and `COOKIE_DOMAIN=<your-tunnel-domain>` in `.env.prod` (Cloudflare handles public HTTPS/TLS and forwards HTTP internally to Caddy `:80`).
   - Run `docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build`, run `db:migrate`, run `seed-pilot.js`, and start the `cloudflared` service with your copied tunnel token.

---

## Free Add-On Accounts (Email, Backups, Error Tracking, Uptime)

1. **Transactional Email (Free SMTP):** Sign up at **Brevo** (`https://www.brevo.com`, 300 free emails/day) or **Resend** (`https://resend.com`), generate an SMTP credential, and fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.
2. **Off-Site Object Backups (Free Tier):** Create a **Cloudflare R2** bucket (`dormio-backups`, 10 GB free/mo) → generate an R2 API Token → fill `BACKUP_S3_URI=s3://dormio-backups`, `BACKUP_S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`.
3. **Error Monitoring (Optional Free):** Sign up at **Sentry** (`https://sentry.io`, Developer free plan) → create a Node.js project → copy the **DSN** into `SENTRY_DSN`.
4. **Uptime Alerts (Optional Free):** Sign up at **UptimeRobot** (`https://uptimerobot.com`) → add HTTP monitors for `https://<YOUR_DOMAIN>/health` and `/ready` every 5 minutes (or run `infra/scripts/uptime-check.sh` via cron).

---

## Monthly Restore Drill & Daily Backup Verification

- Automated daily `pg_dump --format=custom` runs at `02:00 UTC` inside the `backup` container (`infra/scripts/backup.sh`, 14-day retention + SHA-256 checksum).
- Test restore monthly into an isolated scratch DB (auto-cleaned via `trap`):

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml exec backup /bin/sh /usr/local/bin/restore-drill.sh
```

---

## What to Paste Back When Ready to Go Live

Reply with:

1. Chosen hosting path (`Option A: Oracle VM` + Public IP, or `Option B: Cloudflare Tunnel` + Hostname)
2. Your target domain/subdomain (`SITE_ADDRESS` / `APP_URL`)
3. Confirmation that `.env.prod` secrets (`JWT_*`, `POSTGRES_PASSWORD`, `VAPID_*`, SMTP, optional `SENTRY_DSN` / `BACKUP_S3_*`) are populated on the server (never paste raw secrets into chat)
