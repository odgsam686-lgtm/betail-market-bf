export type DbProductCategory = "bovins" | "ovins" | "caprins" | "volailles";
export type DbSaleMode = "unit" | "lot";
export type DbProductStatus = "draft" | "published" | "paused" | "sold";
export type DbVerificationStatus = "pending" | "verified" | "suspended";
export type DbBuyerType = "ceremonie" | "professionnel";
export type DbPaymentMode = "installment" | "full";
export type DbOrderStatus =
  | "reservation_pending"
  | "deposit_paid"
  | "partially_paid"
  | "fully_paid"
  | "completed"
  | "cancelled";
export type DbEscrowStatus =
  | "awaiting_deposit"
  | "funds_blocked"
  | "awaiting_release"
  | "released"
  | "disputed"
  | "refunded";
export type DbMilestoneStatus = "pending" | "paid" | "locked" | "cancelled";
export type DbPaymentStatus = "initiated" | "succeeded" | "failed" | "refunded";
export type DbPaymentMethodType = "orange_money" | "moov_money" | "bank_account";
export type DbWithdrawalRequestStatus = "pending" | "processed" | "rejected";

export type DbAppUserRow = {
  id: string;
  role: "buyer" | "seller" | "admin";
  full_name: string;
  phone: string;
  email: string | null;
  status: "active" | "pending" | "suspended";
  session_version: number;
  phone_verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DbSellerProfileRow = {
  user_id: string;
  display_name: string;
  avatar_path: string | null;
  verification_status: DbVerificationStatus;
  city: string | null;
  area: string | null;
  description: string | null;
  verified_at: string | null;
  suspended_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DbProductRow = {
  id: string;
  seller_id: string;
  slug: string;
  title: string;
  category: DbProductCategory;
  species: string;
  location_label: string;
  sale_mode: DbSaleMode;
  quantity_label: string;
  age_estimate: string | null;
  weight_estimate: string | null;
  price_fcfa: number;
  deposit_amount_fcfa: number;
  payment_eligible: boolean;
  status: DbProductStatus;
  summary: string;
  description: string;
  available_from: string | null;
  created_at: string;
  updated_at: string;
};

export type DbProductPhotoRow = {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
};

export type DbOrderRow = {
  id: string;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  buyer_type: DbBuyerType;
  payment_mode: DbPaymentMode;
  order_status: DbOrderStatus;
  escrow_status: DbEscrowStatus;
  total_amount_fcfa: number;
  deposit_amount_fcfa: number;
  event_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type DbOrderMilestoneRow = {
  id: string;
  order_id: string;
  label: string;
  amount_fcfa: number;
  due_at: string | null;
  due_label: string | null;
  status: DbMilestoneStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type DbPaymentRow = {
  id: string;
  order_id: string;
  milestone_id: string | null;
  amount_fcfa: number;
  provider: string | null;
  provider_reference: string | null;
  status: DbPaymentStatus;
  paid_at: string | null;
  created_at: string;
};

export type DbSellerPaymentMethodRow = {
  id: string;
  seller_user_id: string;
  method_type: DbPaymentMethodType;
  account_label: string | null;
  account_value: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
};

export type DbSellerNotificationPreferencesRow = {
  seller_user_id: string;
  order_notifications_enabled: boolean;
  payment_notifications_enabled: boolean;
  delivery_notifications_enabled: boolean;
  message_notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type DbWithdrawalRequestRow = {
  id: string;
  seller_user_id: string;
  amount_fcfa: number;
  payout_method_type: DbPaymentMethodType | null;
  payout_target: string | null;
  status: DbWithdrawalRequestStatus;
  note: string | null;
  requested_at: string;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DbSellerAccountRequestRow = {
  id: string;
  seller_user_id: string;
  request_type: "account_deletion";
  status: "open" | "processed" | "rejected";
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type DbUserNotificationStateRow = {
  id: string;
  user_id: string;
  notification_key: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
};

export type DbPaymentReminderDispatchRow = {
  id: string;
  order_id: string;
  milestone_id: string;
  recipient_user_id: string;
  recipient_role: "buyer" | "seller" | "admin";
  channel: "email" | "sms" | "whatsapp";
  stage: "three_days" | "tomorrow" | "today";
  provider: string | null;
  sent_to: string;
  payload: Record<string, unknown>;
  created_at: string;
};

export type DbSecurityRateLimitBucketRow = {
  subject_hash: string;
  action: string;
  scope_hash: string;
  identity_hash: string;
  window_ms: number;
  limit_count: number;
  hits: number;
  reset_at: string;
  last_seen_at: string;
  created_at: string;
};

export type DbSecurityRateLimitEventRow = {
  id: string;
  action: string;
  subject_hash: string;
  scope_hash: string;
  identity_hash: string;
  key_parts: string[];
  blocked: boolean;
  limit_count: number;
  window_ms: number;
  retry_after_seconds: number;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
};
