# 13 - Pack Demo V1

Objectif : preparer une version montrable de Zeta pour un partenaire, investisseur ou testeur.

## Positionnement simple
Zeta permet :
- a un eleveur de publier un animal
- a un acheteur de le reserver
- de payer un acompte ou le total
- de suivre la commande jusqu'a la remise

## Ce qu'il faut preparer avant la demo

### 1. Comptes de test
Preparer 3 comptes :
- `Compte mixte`
  - sert a montrer qu'un meme compte peut acheter et vendre
- `Compte vendeur`
  - sert a montrer la publication et le suivi vendeur
- `Compte acheteur`
  - sert a montrer la reservation et le suivi acheteur

### 2. Donnees minimales
Preparer au moins :
- 3 annonces `publiees`
  - 1 bovin
  - 1 ovin
  - 1 caprin ou volaille
- 1 commande `en attente paiement`
- 1 commande `payee`
- 1 commande `reservee / echelonnee`

### 3. Moyens de paiement vendeur
Configurer au moins :
- Orange Money

### 4. Script de demo
Utiliser un chemin simple et repetable.

## Script de demo recommande

### Sequence 1 - Vision produit
1. Ouvrir l'accueil
2. Montrer les categories
3. Ouvrir le catalogue
4. Ouvrir une fiche produit

Message :
`Zeta est une marketplace de betail simple : on trouve un animal, on le reserve, on paie et on suit la commande.`

### Sequence 2 - Publication vendeur
1. Ouvrir `Mes animaux`
2. Cliquer `Ajouter un animal`
3. Choisir une photo
4. Remplir quelques champs
5. Publier
6. Revenir sur `Mes animaux`
7. Montrer l'annonce dans le `Catalogue`

Message :
`L'eleveur publie rapidement sans se perdre dans un formulaire complexe.`

### Sequence 3 - Reservation acheteur
1. Ouvrir l'annonce
2. Cliquer `Reserver`
3. Renseigner les infos minimales
4. Continuer vers le paiement

Message :
`L'acheteur transforme l'interet produit en vraie commande suivie.`

### Sequence 4 - Paiement
1. Payer l'etape
2. Ouvrir le detail commande acheteur

Message :
`La commande existe maintenant dans un suivi clair, avec statuts et etapes.`

### Sequence 5 - Reflet cote vendeur
1. Ouvrir `Mes ventes`
2. Ouvrir `Commandes recues`
3. Ouvrir `Paiements`

Message :
`La meme reservation remonte automatiquement cote vendeur, cote execution et cote argent.`

## Ce qu'il faut dire honnêtement en demo

### Dire clairement
- la logique produit est en place
- le compte est unique achat + vente
- les donnees principales sont synchronisees

### Dire aussi
- le paiement est encore en mode V1 simule / interne si aucun provider reel n'est branche
- la liberation finale des fonds n'est pas encore un workflow terrain complet

## Checklist avant rendez-vous
- serveur demarre
- connexion Google testee
- comptes de test prets
- au moins 1 annonce visible dans le catalogue
- au moins 1 commande deja payee pour eviter la demo a vide
- images produit propres
- pas de page avec contenu vide inattendu

## Scenario de secours
Si une action live echoue :
- montrer une annonce deja publiee
- montrer une commande deja payee
- montrer le reflet dans :
  - `Mes achats`
  - `Mes ventes`
  - `Commandes recues`
  - `Paiements`

## Definition d'une V1 testable
On considere la V1 testable si :
- publier fonctionne
- reserver fonctionne
- payer fonctionne
- la commande apparait cote acheteur
- la vente / commande recue / paiement apparaissent cote vendeur
- les statuts racontent la meme histoire partout
