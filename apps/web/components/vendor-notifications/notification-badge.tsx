import type {
  SellerNotificationCategory,
  SellerNotificationState
} from "@/lib/types";

type NotificationBadgeProps =
  | {
      variant: "category";
      value: SellerNotificationCategory;
    }
  | {
      variant: "state";
      value: SellerNotificationState;
    }
  | {
      variant: "attention";
      value: "important";
    };

const categoryConfig: Record<
  SellerNotificationCategory,
  { label: string; tone: string }
> = {
  order: {
    label: "Commande",
    tone: "bg-[#EAF4FF] text-[#175CD3]"
  },
  payment: {
    label: "Paiement",
    tone: "bg-[#EAF7EF] text-[#0B5D35]"
  },
  delivery: {
    label: "Livraison",
    tone: "bg-[#F4F0FF] text-[#6941C6]"
  },
  animal: {
    label: "Animal",
    tone: "bg-[#FFF4E5] text-[#B54708]"
  },
  system: {
    label: "Systeme",
    tone: "bg-[#F2F4F7] text-[#475467]"
  }
};

const stateConfig: Record<SellerNotificationState, { label: string; tone: string }> = {
  unread: {
    label: "Non lu",
    tone: "bg-[#ECFDF3] text-[#027A48]"
  },
  read: {
    label: "Lu",
    tone: "bg-[#F2F4F7] text-[#475467]"
  }
};

export function NotificationBadge(props: NotificationBadgeProps) {
  if (props.variant === "attention") {
    return (
      <span className="inline-flex rounded-full bg-[#FEECEE] px-3 py-1 text-xs font-semibold text-[#B42318]">
        Important
      </span>
    );
  }

  const config =
    props.variant === "category"
      ? categoryConfig[props.value]
      : stateConfig[props.value];

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.tone}`}
    >
      {config.label}
    </span>
  );
}
