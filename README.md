# Zeta Betail

Application web de vente securisee de betail et volaille pour le Burkina Faso.

## Resume

Zeta Betail couvre aujourd'hui :

- un front public avec accueil, catalogue et fiches produit
- un tunnel de reservation acheteur
- un espace vendeur pour publier, suivre et gerer les annonces
- un suivi commandes, paiements et echeances
- une integration Supabase pour auth, base de donnees et stockage
- un keep-alive GitHub Actions pour eviter la mise en pause automatique du projet Supabase

## Etat actuel

Le chantier actif est :

- `apps/web` : application Next.js principale

Le chantier reserve plus tard :

- `apps/admin` : futur back-office separe
- `packages/shared` : modules communs si le projet s'elargit

## Stack technique

- `Next.js 15`
- `React 19`
- `TypeScript`
- `Supabase`

## Structure du repo

- `apps/web/` : web app Zeta
- `docs/` : produit, architecture, schema et checklists
- `scripts/` : scripts utilitaires, dont keep-alive Supabase
- `supabase/migrations/` : SQL de structure et correctifs

## Prerequis

- `Node.js 22+` recommande
- `npm`
- un projet `Supabase` si on veut sortir du mode fallback local

## Installation

Depuis `betail-market-bf/` :

```bash
npm install
```

## Scripts utiles

- `npm run dev:web` : dev local standard
- `npm run dev:web:lan` : dev visible sur telephone en reseau local
- `npm run build:web` : build Next.js
- `npm run start:web` : demarrage apres build sur `0.0.0.0:3000`
- `npm run lint:web` : lint
- `npm run typecheck` : verification TypeScript
- `npm run keepalive:supabase` : ping unique Supabase
- `npm run keepalive:supabase:loop` : ping toutes les 48h en local

## Lancement rapide

### 1. Dev local

```bash
npm run dev:web
```

### 2. Test sur telephone

```bash
npm run dev:web:lan
```

Puis ouvrir sur le telephone :

```text
http://IP_DE_TON_PC:3000
```

Exemple :

```text
http://192.168.1.90:3000
```

### 3. Build + preview

```bash
npm run build:web
npm run start:web
```

## Variables d'environnement

Voir aussi :

- `docs/14_lancement_local_et_supabase.md`
- `.env.example`

### Variables principales

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `ZETA_SESSION_SECRET`
- `ZETA_PUBLIC_APP_URL`

### Variables rappels / notifications

- `ZETA_REMINDER_RUNNER_SECRET`
- `ZETA_REMINDER_WEBHOOK_TOKEN`
- `ZETA_REMINDER_EMAIL_WEBHOOK_URL`
- `ZETA_REMINDER_SMS_WEBHOOK_URL`
- `ZETA_REMINDER_WHATSAPP_WEBHOOK_URL`

## Supabase

Le projet peut tourner :

- en mode `fallback local` si Supabase n'est pas entierement branche
- ou en mode `base active` si les variables d'environnement sont remplies

Points deja relies :

- catalogue
- produits vendeur
- commandes
- paiements
- photos produit
- avatar vendeur
- notifications et rappels

## Keep-alive Supabase

Le repo contient :

- `scripts/keep-supabase-alive.mjs`
- `.github/workflows/supabase-keepalive.yml`
- `docs/supabase-keepalive.md`

Secret GitHub recommande :

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_KEEPALIVE_TABLE=keepalive_probe`

La table dediee est documentee ici :

- `supabase/migrations/0002_keepalive_probe.sql`

## Docs a lire en priorite

- `docs/03_architecture_technique.md`
- `docs/04_parcours_utilisateurs.md`
- `docs/10_schema_relationnel_v1.md`
- `docs/12_checklist_qa_v1.md`
- `docs/13_pack_demo_v1.md`
- `docs/14_lancement_local_et_supabase.md`
- `docs/supabase-keepalive.md`

## Points d'attention

- tester en priorite sur mobile
- verifier les variables avant tout build
- si le port `3000` est deja occupe, lancer Next avec un autre port
- le keep-alive GitHub n'ouvre pas les tables metier : il passe par `keepalive_probe`

## Statut

Le repo est maintenant :

- isole de Nyota
- versionne sur GitHub
- documente pour le run local
- documente pour Supabase
- equipe d'un keep-alive automatique
