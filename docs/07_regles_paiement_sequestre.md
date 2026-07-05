# Regles Paiement Sequestre

## Principe V1

Le paiement ne doit pas etre considere comme definitivement acquis au vendeur avant la validation de la remise ou la decision admin.

## Etats paiement / escrow
- pending
- deposit_paid
- partially_paid
- fully_paid
- escrow_blocked
- release_pending
- released
- disputed
- refunded
- cancelled

## Regles de base
- sans acompte valide, pas de reservation fermee
- une commande echelonnee doit avoir un echeancier defini
- si le solde n'est pas paye avant la limite, la remise peut etre bloquee
- si un litige est ouvert, la liberation est suspendue
- seule la validation finale ou l'arbitrage admin autorise la liberation

## Donnees a tracer
- montant total
- montant d'acompte
- montant restant
- echeances
- references prestataire
- preuves de paiement
- journal d'actions admin