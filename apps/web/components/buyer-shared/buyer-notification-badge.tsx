import type { BuyerNotificationCategory } from "@/lib/types";

type BuyerNotificationBadgeProps = {
  category: BuyerNotificationCategory;
  important?: boolean;
};

function getLabel(category: BuyerNotificationCategory) {
  switch (category) {
    case "order":
      return "Commande";
    case "payment":
      return "Paiement";
    case "delivery":
      return "Livraison";
    case "system":
    default:
      return "Systeme";
  }
}

function getTone(category: BuyerNotificationCategory, important?: boolean) {
  if (important) {
    return "border-[#F7D7D9] bg-[#FFF5F4] text-[#B42318]";
  }

  switch (category) {
    case "order":
      return "border-[#B2DDFF] bg-[#EFF8FF] text-[#175CD3]";
    case "payment":
      return "border-[#CFE3D5] bg-[#F4FBF6] text-[#0B5D35]";
    case "delivery":
      return "border-[#D9D6FE] bg-[#F4F3FF] text-[#5925DC]";
    case "system":
    default:
      return "border-[#D0D5DD] bg-[#F8FAFC] text-[#475467]";
  }
}

export function BuyerNotificationBadge({
  category,
  important
}: BuyerNotificationBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getTone(
        category,
        important
      )}`}
    >
      {important ? "Important" : getLabel(category)}
    </span>
  );
}
