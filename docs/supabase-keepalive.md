# Supabase Keep Alive

Ce keep-alive evite que le projet Supabase de Zeta reste trop longtemps sans activite.

## Fichiers

- `scripts/keep-supabase-alive.mjs`
- `.github/workflows/supabase-keepalive.yml`

## Variables requises

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

## Variable optionnelle

- `SUPABASE_KEEPALIVE_TABLE`

Par defaut, le script cible la table `products`.

## Lancement local

Une requete unique :

```bash
npm run keepalive:supabase
```

Boucle locale toutes les 48h :

```bash
npm run keepalive:supabase:loop
```

## GitHub Actions

Le workflow tourne :

- tous les 2 jours
- a la demande avec `workflow_dispatch`

## Secrets GitHub a ajouter

Dans `Settings > Secrets and variables > Actions` :

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_KEEPALIVE_TABLE` (optionnel)

## Recommandation

Utiliser une table publique et lisible avec la cle `anon`.

Le plus propre pour Zeta est d'utiliser une table dediee :

- `keepalive_probe`

Migration fournie :

- `supabase/migrations/0002_keepalive_probe.sql`

Puis definir le secret GitHub :

- `SUPABASE_KEEPALIVE_TABLE=keepalive_probe`

Cette approche evite d'ouvrir une vraie table metier uniquement pour le keep-alive.
