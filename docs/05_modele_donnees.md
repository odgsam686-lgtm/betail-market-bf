# Modele De Donnees V1

## users
- id
- role
- phone
- email
- password_hash ou auth_provider
- status
- created_at

## seller_profiles
- id
- user_id
- display_name
- phone
- city
- address
- verification_status
- verification_notes
- created_at

## buyer_profiles
- id
- user_id
- full_name
- phone
- city
- buyer_type
- created_at

## products
- id
- seller_id
- category
- title
- description
- animal_type
- breed
- sex
- age_estimate
- weight_estimate
- quantity_available
- city
- location_note
- health_note
- sale_mode
- price
- deposit_amount
- installment_allowed
- availability_status
- status
- created_at

## product_photos
- id
- product_id
- image_url
- sort_order
- created_at

## orders
- id
- buyer_id
- seller_id
- order_number
- order_type
- total_amount
- deposit_amount
- balance_amount
- payment_mode
- order_status
- escrow_status
- event_date
- created_at

## order_items
- id
- order_id
- product_id
- quantity
- unit_price
- subtotal

## payment_plans
- id
- order_id
- installment_number
- amount_due
- due_date
- status
- paid_at

## payments
- id
- order_id
- payment_plan_id
- amount
- provider
- provider_reference
- status
- paid_at

## escrow_releases
- id
- order_id
- amount
- release_status
- released_at
- released_by

## disputes
- id
- order_id
- opened_by
- reason
- details
- status
- resolution_note
- resolved_by
- resolved_at

## notifications
- id
- user_id
- type
- title
- body
- status
- sent_at