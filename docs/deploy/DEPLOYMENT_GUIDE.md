# Dormio Free Online Deployment Guide (Tasks 15.7–15.9 / P-07)

Dormio is commercial software, so **do not use Vercel Hobby** (non-commercial license). Both options below run the full Docker stack (`postgres` + PostGIS + `pgvector`, `valkey`, `minio`, `api`, `web`, `caddy`, `backup`) at zero hosting cost.

---

## Option A — Oracle Cloud Always Free ARM VM (Primary Recommended)

### 1. Account & VM Provisioning (Owner Actions)

1. Sign up at [cloud.oracle.com](https://www.oracle.com/cloud/free/) (debit/credit card verification only; stay strictly on **Always Free** shapes).
2. In **Compute → Instances → Create Instance**:
   - **Image:** Ubuntu 22.04 LTS (or 24.04 LTS)
   - **Shape:** `VM.Standard.A1.Flex` (**Always Free Eligible**): choose up to **4 OCPUs, 24 GB RAM** (or 2 OCPUs / 12 GB RAM).
   - **SSH Keys:** Download/upload your `.pub` SSH key.
3. In **Networking → Virtual Cloud Networks → Security Lists → Default Security List → Add Ingress Rules**:
   - Source `0.0.0.0/0`, TCP port **80** (HTTP / ACME challenge)
   - Source `0.0.0.0/0`, TCP port **443** (HTTPS / Caddy auto-TLS)
4. Point your domain or free subdomain (`DuckDNS` or Cloudflare DNS **A record**) to the VM’s Public IPv4 address.

### 2. Server Setup & Deploy Commands

```bash
# SSH into the Oracle VM
ssh ubuntu@<YOUR_VM_PUBLIC_IP>

# Open Ubuntu firewall ports 80 & 443 (Oracle Ubuntu images block them by default in iptables)
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save

# Install Docker + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker

# Clone repo & configure secrets
git clone <YOUR_GITHUB_REPO_URL> dormio && cd dormio
cp .env.prod.example .env.prod
```

Generate strong secrets and fill `.env.prod`:

- `openssl rand -hex 32` → `JWT_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `openssl rand -base64 24` → `POSTGRES_PASSWORD`, `S3_SECRET_KEY`
- `npx web-push generate-vapid-keys` → `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
- Free SMTP (`Brevo` or `Resend` free tier) → `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`

Boot & initialize database:

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
docker compose --env-file .env.prod -f docker-compose.prod.yml exec api pnpm --filter @dormio/api db:migrate
docker compose --env-file .env.prod -f docker-compose.prod.yml exec api node apps/api/src/db/seed-pilot.js
bash infra/scripts/uptime-check.sh https://<YOUR_DOMAIN>
```

---

## Option B — Spare PC / College Server + Cloudflare Tunnel (Zero Open Ports)

Use when Oracle ARM capacity is unavailable in your region or you run on a local campus Ubuntu box.

1. Sign up for a free Cloudflare account (`dash.cloudflare.com`) and go to **Zero Trust → Networks → Tunnels → Create a Tunnel (`dormio`)**.
2. Set `SITE_ADDRESS=:80` and `APP_URL=https://<your-tunnel-domain>` in `.env.prod` (Cloudflare terminates external TLS and forwards HTTP to Caddy on port 80).
3. Start Dormio Docker stack (`docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build`).
4. Install `cloudflared` on the host machine and connect your tunnel service token routing public hostname `https://<your-tunnel-domain>` → `http://localhost:80`.

---

## Backups, Restore Drill & Uptime Monitoring

- **Automated daily backup:** Runs inside the `backup` container (`02:00 UTC`) via `infra/scripts/backup.sh` with 14-day retention (`pg_dump -Fc` + SHA-256 checksum + optional off-site S3/R2 upload via `BACKUP_S3_URI`).
- **Monthly restore drill:**
  ```bash
  docker compose --env-file .env.prod -f docker-compose.prod.yml exec backup /bin/sh /usr/local/bin/restore-drill.sh
  ```
- **Uptime & Sentry:** Point free UptimeRobot / BetterStack / GitHub Actions cron (`5m`) to `https://<YOUR_DOMAIN>/health` & `/ready`, or run `infra/scripts/uptime-check.sh`. Paste a free Sentry project DSN into `SENTRY_DSN` for automatic 5xx alerts.
