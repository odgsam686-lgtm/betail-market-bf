# Web app

La web app est maintenant scaffoldee comme une vraie application `Next.js + TypeScript`.

## Ce qui existe deja

- `app/` avec App Router
- pages publiques
- page catalogue
- fiche produit dynamique par slug
- dashboard acheteur
- dashboard vendeur
- creation et edition d'annonces vendeur
- photos de couverture et galerie vendeur
- session cookie V1 avec roles `buyer` et `seller`
- protection des routes acheteur et vendeur
- deconnexion serveur
- tunnel `reservation -> paiement -> suivi commande`
- lecture produits et commandes sur Supabase si les variables sont presentes
- fallback local si la base n'est pas encore branchee
- routes API de base pour produits et commandes
- composants et donnees mockees pour coder vite

## Lancer plus tard

Depuis `betail-market-bf/` :

```bash
npm install
npm run dev:web
```

## Mockups conserves

Les anciennes maquettes statiques ont ete gardees dans :

- `apps/web/mockups/landing.html`
- `apps/web/mockups/product-detail.html`

Elles servent de reference visuelle, mais le vrai produit vit maintenant dans :

- `apps/web/app/`
- `apps/web/components/`
- `apps/web/lib/`

## Auth V1

La base d'auth actuelle est volontairement simple :

- cookie de session
- deux roles : `buyer` et `seller`
- redirection si le role n'a pas acces a la zone demandee
- base ideale pour brancher plus tard une authentification definitive

## Donnees V1

Le projet est maintenant pret a parler a Supabase pour :

- `products`
- `orders`
- `order_milestones`
- `payments`
- `seller_profiles`
- `product_photos`
- `seller_payment_methods`
- `seller_notification_preferences`
- `withdrawal_requests`
- `seller_account_requests`

Strategie V1 de lecture :

- les lectures serveur peuvent utiliser la `service role key` quand elle est disponible
- cela permet au catalogue et aux fiches produit de fonctionner sans ouvrir trop tot les tables publiques
- la vraie separation fine par roles sera renforcee quand on branchera l'auth Supabase

Parcours vendeur deja poses :

- `/vendeur/dashboard`
- `/vendeur/animaux`
- `/vendeur/ventes`
- `/vendeur/commandes`
- `/vendeur/paiements`
- `/vendeur/notifications`
- `/vendeur/parametres`
- `/vendeur/annonces/nouvelle`
- `/vendeur/annonces/[listingId]/modifier`

Actions vendeur deja branchees :

- export CSV des ventes depuis `/vendeur/ventes`
- demande de retrait depuis `/vendeur/paiements`
- mise a jour du profil vendeur depuis `/vendeur/parametres`
- mise a jour des infos ferme depuis `/vendeur/parametres`
- edition des moyens de paiement et preferences via la migration `0002`
- verification du numero, invalidation des sessions et zone danger via la migration `0003`

Variables attendues :

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`

Comportement photo V1 :

- si Supabase est configure, la couverture et la galerie vendeur peuvent etre uploadees vers le bucket Storage
- le bucket par defaut est `product-photos`
- les champs URL manuels restent disponibles comme fallback de developpement
- sans configuration Supabase, l'app garde le fallback local pour continuer a avancer

Verification locale quand les dependances seront installees :

```bash
npm run typecheck
```
