# 12 - Checklist QA V1

Objectif : verifier rapidement que la V1 Zeta reste coherente avant une demo ou un test externe.

## Regles
- Tester sur desktop puis mobile.
- Utiliser au moins 1 compte mixte achat/vente.
- Faire un `Ctrl + F5` avant une session de verification.
- Quand un test cree une vraie commande, verifier aussi le reflet cote vendeur.

## 1. Connexion
- Ouvrir `/connexion`
- Verifier que la page est courte et lisible
- Tester `Se connecter`
- Tester `Creer un compte`
- Tester `Mot de passe oublie`
- Tester `Connexion Google`

Resultat attendu :
- l'utilisateur arrive sur `/dashboard`
- aucun message technique n'apparait

## 2. Accueil
- Ouvrir `/`
- Verifier :
  - header visible
  - hero stable avec image de betail fixe
  - categories cliquables
  - annonces recentes visibles
  - bloc `Comment ca marche` compact

Resultat attendu :
- l'accueil pousse vite vers les animaux
- pas de grands blocs pedagogiques inutiles

## 3. Catalogue
- Ouvrir `/catalogue`
- Tester :
  - recherche
  - filtre categorie
  - filtre paiement echelonne
  - filtre vendeurs verifies
  - reset des filtres

Resultat attendu :
- les cartes se filtrent correctement
- les cartes restent lisibles
- `Reserver` et `Voir details` restent toujours visibles

## 4. Fiche produit
- Ouvrir une annonce
- Verifier :
  - image
  - titre
  - prix
  - acompte
  - bouton `Reserver`

Resultat attendu :
- l'essentiel est visible vite
- la fiche pousse clairement vers la reservation

## 5. Publication vendeur
- Aller dans `Mes animaux`
- Cliquer `Ajouter un animal`
- Choisir une photo
- Passer a l'etape details
- Remplir seulement :
  - categorie
  - localisation
  - quantite
  - prix
  - acompte
- Publier

Resultat attendu :
- retour sur `Mes animaux`
- l'animal apparait dans la liste
- l'annonce apparait aussi dans le `Catalogue`

## 6. Reservation acheteur
- Depuis le catalogue, ouvrir l'annonce publiee
- Cliquer `Reserver`
- Remplir le formulaire
- Mettre une vraie date pour le test
- Continuer vers le paiement

Resultat attendu :
- la commande est creee
- la page de paiement s'ouvre

## 7. Paiement reservation
- Cliquer `Payer cette etape maintenant`

Resultat attendu :
- redirection vers le detail commande acheteur
- statut commande mis a jour
- progression cohérente

## 8. Mes achats
- Ouvrir `/dashboard/commandes`
- Verifier :
  - la commande apparait
  - la reference commande est visible
  - le montant est correct
  - le statut commande est correct
  - le statut fonds est correct

## 9. Mes ventes
- Ouvrir `/vendeur/ventes`
- Verifier :
  - la vente apparait
  - meme animal / meme client / meme montant
  - la reference commande aide a distinguer les lignes

## 10. Commandes recues
- Ouvrir `/vendeur/commandes`
- Verifier :
  - la commande apparait
  - le statut est logique
  - les KPI collent a la liste

## 11. Paiements vendeur
- Ouvrir `/vendeur/paiements`
- Verifier :
  - le paiement apparait dans la liste
  - les montants encaisses sont corrects
  - `Paiements par tranche` ne montre pas une commande deja totalement soldee
  - `Historique des retraits` est vide s'il n'y a aucun retrait reel

## 12. Mes animaux
- Revenir sur `/vendeur/animaux`
- Verifier :
  - l'animal existe toujours
  - son statut est coherent
  - `Voir` et `Modifier` fonctionnent

## 13. Notifications
- Ouvrir `Notifications`
- Verifier :
  - aucune fausse notification de demo dans l'espace prive
  - les alertes visibles ont du sens

## 14. Parametres
- Ouvrir `Parametres`
- Verifier :
  - profil visible
  - moyens de paiement visibles
  - preferences modifiables

## 15. Coherence finale
- Prendre 1 commande test
- Comparer dans :
  - `Mes achats`
  - `Mes ventes`
  - `Commandes recues`
  - `Paiements`

Resultat attendu :
- meme histoire partout :
  - meme animal
  - meme client
  - meme montant
  - statuts compatibles

## Incidents a noter si observes
- page non trouvee apres reservation
- paiement visible d'un cote mais pas de l'autre
- statut different pour une meme commande
- montant incoherent entre pages
- image d'annonce cassée
- lenteur anormale sur une page precise
