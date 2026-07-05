# Zeta Betail

Projet applicatif de vente securisee de betail, volaille et produits d'elevage pour le Burkina Faso.

Nom de produit retenu :

- marque : `Zeta`
- produit : `Zeta Betail`

Note technique :

- le dossier reste provisoirement `betail-market-bf/` pour ne pas casser le chantier en cours
- la base de donnees Supabase, elle, restera totalement separee de `Nyota`

## Ce qu'on construit

- une vraie `web app`, pas un simple site vitrine
- un front public pour catalogue, fiches produits et reservation
- des espaces acheteur et vendeur
- une logique de paiement comptant ou echelonne
- un systeme de fonds bloques avec liberation controlee
- un admin separe qui viendra se brancher sur la meme base

## Choix techniques de depart

- `Next.js` avec `App Router`
- `TypeScript`
- structure monorepo simple avec `apps/` et `packages/`
- `apps/web/` pour la web app principale
- `apps/admin/` reserve pour le back-office separe
- `packages/shared/` reserve pour les schemas et modules communs

## Structure

- `docs/` : cadrage produit, fonctionnel et technique
- `apps/web/` : vraie base du front applicatif
- `apps/web/mockups/` : anciennes maquettes HTML de reference
- `apps/admin/` : notes et perimetre de l'admin separe
- `packages/shared/` : code partage plus tard

## Lancer plus tard

Depuis `betail-market-bf/` :

```bash
npm install
npm run dev:web
npm run typecheck
```

## Points importants pour la V1

- photos seulement
- vendeurs verifies uniquement
- acheteurs particuliers et professionnels
- paiement echelonne surtout pour ceremonies
- fonds bloques jusqu'a validation finale
- pas de livraison integree dans la V1

## Prochaines etapes recommandees

1. brancher la vraie authentification
2. brancher la base de donnees produit
3. coder le tunnel de reservation
4. poser les regles de paiement et de sequestre
5. sortir l'admin separe sur la meme logique de donnees

## Base de donnees V1

Le socle relationnel du projet isole commence ici :

- `supabase/migrations/0001_initial_schema.sql`
- `supabase/migrations/0002_seller_settings_and_withdrawals.sql`
- `supabase/migrations/0003_seller_security_controls.sql`
- `docs/10_schema_relationnel_v1.md`

## Variables d'environnement V1

Le projet peut maintenant basculer vers Supabase si ces variables sont renseignees :

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`

Mode actuel :

- si les variables sont presentes, les produits et commandes passent par la base
- les paiements d'echeance sont journalises dans `payments`
- le dashboard vendeur lit maintenant `seller_profiles`, `products`, `orders` et `payments`
- le vendeur peut maintenant creer et modifier ses annonces depuis la web app
- les photos vendeur peuvent maintenant etre uploadees vers `Supabase Storage`
- les photos vendeur alimentent maintenant le catalogue et la fiche produit
- l'espace vendeur peut maintenant exporter les ventes en CSV
- le profil vendeur et la fiche ferme peuvent maintenant etre mis a jour depuis `Parametres`
- les retraits et preferences avancees utilisent la migration `0002`
- la securite vendeur et la zone danger utilisent la migration `0003`
- si `SUPABASE_STORAGE_BUCKET` n'est pas renseigne, le bucket `product-photos` est utilise par defaut
- sinon, l'application garde le fallback local pour continuer le developpement
