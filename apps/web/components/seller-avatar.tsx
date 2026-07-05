type SellerAvatarProps = {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
};

function getInitials(name: string) {
  const parts = name
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return "ZT";
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function getSizeClasses(size: NonNullable<SellerAvatarProps["size"]>) {
  switch (size) {
    case "sm":
      return "h-9 w-9 rounded-[12px] text-xs";
    case "md":
      return "h-14 w-14 rounded-[18px] text-base";
    case "lg":
    default:
      return "h-16 w-16 rounded-[20px] text-xl";
  }
}

export function SellerAvatar({
  name,
  src,
  size = "lg",
  className = ""
}: SellerAvatarProps) {
  const sizeClasses = getSizeClasses(size);

  return (
    <span
      aria-hidden="true"
      className={[
        "inline-flex overflow-hidden items-center justify-center bg-[#0B5D35]/10 text-[#0B5D35] font-semibold shadow-[0_10px_24px_rgba(11,93,53,0.08)]",
        sizeClasses,
        className
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {src ? (
        <img
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
          src={src}
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
