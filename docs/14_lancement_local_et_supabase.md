# Lancement local et Supabase

Ce document sert de mode operatoire rapide pour relancer Zeta proprement.

## 1. Installation

Depuis `betail-market-bf/` :

```bash
npm install
```

## 2. Variables d'environnement

Copier `.env.example` vers `.env.local` puis remplir au minimum :

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=product-photos
ZETA_SESSION_SECRET=
ZETA_PUBLIC_APP_URL=http://localhost:3000
```

Selon les modules actives :

```env
ZETA_REMINDER_RUNNER_SECRET=
ZETA_REMINDER_WEBHOOK_TOKEN=
ZETA_REMINDER_EMAIL_WEBHOOK_URL=
ZETA_REMINDER_SMS_WEBHOOK_URL=
ZETA_REMINDER_WHATSAPP_WEBHOOK_URL=
```

## 3. Dev local

### PC uniquement

```bash
npm run dev:web
```

### PC + telephone sur le meme Wi-Fi

```bash
npm run dev:web:lan
```

Puis ouvrir :

```text
http://IP_DU_PC:3000
```

## 4. Preview apres build

```bash
npm run build:web
npm run start:web
```

## 5. Si le telephone ne charge pas

Verifier :

- le PC et le telephone sont sur le meme reseau
- le port `3000` est autorise par le pare-feu
- l'IP locale du PC est la bonne
- aucun autre process ne bloque le port

Commande utile Windows :

```powershell
ipconfig
```

## 6. Supabase minimal

Les fichiers SQL sont dans :

- `supabase/migrations/`

Pour le keep-alive, la table dediee est :

- `supabase/migrations/0002_keepalive_probe.sql`

Le workflow GitHub attend :

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_KEEPALIVE_TABLE=keepalive_probe`

## 7. Keep-alive GitHub

Workflow :

- `.github/workflows/supabase-keepalive.yml`

Script :

- `scripts/keep-supabase-alive.mjs`

Run manuel :

1. GitHub
2. `Actions`
3. `Supabase Keep Alive`
4. `Run workflow`
5. branche `main`

## 8. Commandes utiles

```bash
npm run typecheck
npm run lint:web
npm run keepalive:supabase
```

## 9. Checklist avant demo

- `npm install`
- variables remplies
- `npm run typecheck`
- `npm run build:web`
- `npm run start:web`
- test PC
- test telephone
- verifier le dernier run GitHub du keep-alive
