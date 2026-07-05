export type PaymentMilestoneStatus = "paid" | "pending" | "locked" | "cancelled";

export type BuyerType = "ceremonie" | "professionnel";

export type PaymentMode = "installment" | "full";

export type SellerListingCategory = "bovins" | "ovins" | "caprins" | "volailles";

export type SellerListingSaleMode = "unit" | "lot";

export type SellerListingStatus = "draft" | "published" | "paused";

export type OrderStatus =
  | "reservation_pending"
  | "deposit_paid"
  | "partially_paid"
  | "fully_paid"
  | "completed"
  | "cancelled";

export type EscrowStatus =
  | "awaiting_deposit"
  | "funds_blocked"
  | "awaiting_release"
  | "released"
  | "disputed"
  | "refunded";

export type PaymentMilestone = {
  label: string;
  amount: number;
  dueDate: string;
  dueAt?: string | null;
  status: PaymentMilestoneStatus;
};

export type ProductPhoto = {
  url: string;
  isCover: boolean;
};

export type Product = {
  id: string;
  sellerId: string;
  slug: string;
  title: string;
  category: "Bovins" | "Ovins" | "Caprins" | "Volailles";
  species: string;
  location: string;
  sellerName: string;
  sellerVerified: boolean;
  price: number;
  depositAmount: number;
  paymentEligible: boolean;
  maxInstallments: number;
  paymentPlan: PaymentMilestone[];
  saleMode: string;
  quantityLabel: string;
  ageEstimate: string;
  weightEstimate: string;
  summary: string;
  description: string;
  isReserved: boolean;
  isPublished: boolean;
  coverPhotoUrl: string | null;
  photoUrls: string[];
  createdAt: string;
};

export type Order = {
  id: string;
  productId: string;
  productSlug: string;
  productTitle: string;
  productSummary: string;
  buyerType: BuyerType;
  paymentMode: PaymentMode;
  totalAmount: number;
  depositAmount: number;
  escrowStatus: EscrowStatus;
  orderStatus: OrderStatus;
  sellerName: string;
  location: string;
  createdAt: string;
  buyerName: string;
  buyerPhone: string;
  eventDate: string;
  notes: string;
  sellerReady: boolean;
  milestones: PaymentMilestone[];
};

export type SellerListing = {
  id: string;
  slug: string;
  title: string;
  price: number;
  location: string;
  saleMode: string;
  depositAmount: number;
  activeReservationCount: number;
  status: string;
  coverPhotoUrl: string | null;
  photoCount: number;
};

export type SellerInventoryStatus = "available" | "reserved" | "paused" | "sold";

export type SellerInventoryCategory =
  | "Bovins"
  | "Ovins"
  | "Caprins"
  | "Volailles";

export type SellerInventoryItem = {
  id: string;
  slug: string;
  name: string;
  price: string;
  weight: string;
  age: string;
  location: string;
  category: SellerInventoryCategory;
  status: SellerInventoryStatus;
  photoUrl: string | null;
  activeReservationCount: number;
  canToggleAvailability: boolean;
  criticalFieldsLocked: boolean;
};

export type SellerInventoryData = {
  sellerName: string;
  activeCount: number;
  reservedCount: number;
  soldCount: number;
  items: SellerInventoryItem[];
};

export type SellerSaleStatus =
  | "in_progress"
  | "paid"
  | "delivery_scheduled"
  | "delivered"
  | "cancelled";

export type SellerSaleItem = {
  id: string;
  orderRef: string;
  createdAt: string;
  animal: string;
  client: string;
  clientPhone: string;
  amount: string;
  paymentLabel: string;
  deliveryLabel: string;
  status: SellerSaleStatus;
};

export type SellerSalesData = {
  inProgressCount: number;
  paidCount: number;
  scheduledDeliveryCount: number;
  totalCollected: string;
  sales: SellerSaleItem[];
  recentActivity: string[];
};

export type SellerOrderStatus =
  | "new"
  | "confirmed"
  | "to_prepare"
  | "delivery_scheduled"
  | "delivered"
  | "cancelled";

export type SellerOrderItem = {
  id: string;
  orderRef: string;
  animal: string;
  client: string;
  clientPhone: string;
  deliveryLabel: string;
  paymentLabel: string;
  status: SellerOrderStatus;
  createdAt: string;
  canMarkReady: boolean;
  canCancel: boolean;
};

export type SellerOrdersData = {
  newCount: number;
  toPrepareCount: number;
  scheduledDeliveryCount: number;
  completedCount: number;
  orders: SellerOrderItem[];
  priorities: string[];
};

export type SellerPaymentStatus =
  | "received"
  | "pending"
  | "partial"
  | "withdrawal_requested"
  | "refunded";

export type SellerPaymentMethodType =
  | "orange_money"
  | "moov_money"
  | "bank_account";

export type SellerNotificationSettings = {
  orders: boolean;
  payments: boolean;
  deliveries: boolean;
  messages: boolean;
};

export type SellerPaymentItem = {
  id: string;
  orderRef: string;
  transactionRef: string;
  animal: string;
  client: string;
  amount: string;
  method: string;
  status: SellerPaymentStatus;
  dateLabel: string;
  createdAt: string;
};

export type SellerInstallmentPayment = {
  id: string;
  orderRef: string;
  animal: string;
  client: string;
  totalAmount: string;
  paidAmount: string;
  remainingAmount: string;
  nextMilestoneLabel: string;
  nextMilestoneAmount: string;
  nextDueDate: string;
  nextDueAt: string | null;
  progress: number;
};

export type PaymentScheduleUrgency =
  | "overdue"
  | "today"
  | "tomorrow"
  | "soon"
  | "later"
  | "unknown";

export type PaymentScheduleEntry = {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  milestoneLabel: string;
  dueLabel: string;
  urgencyLabel: string;
  urgency: PaymentScheduleUrgency;
  dueAt: string | null;
  href: string;
};

export type SellerWithdrawalItem = {
  id: string;
  amount: string;
  status: "Traite" | "En attente" | "Refuse";
  requestedAt?: string;
};

export type SellerPaymentsData = {
  totalCollected: string;
  amountToReceive: string;
  pendingPaymentsCount: number;
  withdrawalAvailable: string;
  withdrawalAvailableAmount: number;
  canRequestWithdrawal: boolean;
  pendingWithdrawalRequest: boolean;
  payoutMethodLabel: string | null;
  payments: SellerPaymentItem[];
  installments: SellerInstallmentPayment[];
  withdrawals: SellerWithdrawalItem[];
};

export type SellerNotificationCategory =
  | "order"
  | "payment"
  | "delivery"
  | "animal"
  | "system";

export type BuyerNotificationCategory =
  | "order"
  | "payment"
  | "delivery"
  | "system";

export type BuyerNotificationState = "unread" | "read";

export type BuyerNotificationItem = {
  id: string;
  category: BuyerNotificationCategory;
  title: string;
  message: string;
  timeLabel: string;
  state: BuyerNotificationState;
  isImportant: boolean;
  actionLabel?: string;
  actionHref?: string;
};

export type SellerNotificationState = "unread" | "read";

export type SellerNotificationItem = {
  id: string;
  category: SellerNotificationCategory;
  title: string;
  message: string;
  timeLabel: string;
  createdAt: string;
  state: SellerNotificationState;
  isImportant: boolean;
  actionLabel?: string;
  actionHref?: string;
};

export type SellerNotificationPreferencesData = {
  orderNotificationsEnabled: boolean;
  paymentNotificationsEnabled: boolean;
  deliveryNotificationsEnabled: boolean;
};

export type SellerNotificationsData = {
  unreadCount: number;
  todayCount: number;
  importantCount: number;
  items: SellerNotificationItem[];
  preferences: SellerNotificationPreferencesData;
};

export type SellerSettingsData = {
  sellerName: string;
  avatarUrl: string | null;
  phone: string;
  city: string;
  verificationLabel: string;
  phoneVerified: boolean;
  farmName: string;
  farmLocation: string;
  livestockTypes: string[];
  description: string;
  pendingDeletionRequest: boolean;
  paymentMethods: {
    orangeMoney: string | null;
    moovMoney: string | null;
    bankAccount: string | null;
  };
  notificationSettings: SellerNotificationSettings;
  preferences: {
    language: string;
    currency: string;
    primaryZone: string;
  };
};

export type SellerListingFormValues = {
  id: string | null;
  slug: string | null;
  title: string;
  category: SellerListingCategory;
  species: string;
  locationLabel: string;
  saleMode: SellerListingSaleMode;
  quantityLabel: string;
  ageEstimate: string;
  weightEstimate: string;
  priceFcfa: number;
  depositAmountFcfa: number;
  paymentEligible: boolean;
  maxInstallments: number;
  status: SellerListingStatus;
  summary: string;
  description: string;
  coverPhotoUrl: string;
  galleryPhotoUrls: string[];
};
