type ZetaLogoMarkProps = {
  className?: string;
  title?: string;
};

export function ZetaLogoMark({
  className,
  title = "Logo Zeta Betail"
}: ZetaLogoMarkProps) {
  return (
    <img
      alt={title}
      className={className}
      draggable={false}
      src="/branding/zeta-logo-mark.png"
    />
  );
}
