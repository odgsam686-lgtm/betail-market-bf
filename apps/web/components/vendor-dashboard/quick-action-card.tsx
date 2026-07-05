import Link from "next/link";

type QuickActionCardProps = {
  href: string;
  icon: string;
  title: string;
};

export function QuickActionCard({
  href,
  icon,
  title
}: QuickActionCardProps) {
  return (
    <Link
      className="group flex min-h-[124px] flex-col justify-between rounded-[20px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#CFE3D5] hover:shadow-[0_22px_50px_rgba(11,93,53,0.08)]"
      href={href}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9F5EE] text-xl text-[#0B5D35] transition duration-200 group-hover:bg-[#0B5D35] group-hover:text-white">
        <span aria-hidden="true">{icon}</span>
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-[#101820]">{title}</h3>
        <p className="text-sm text-[#667085]">Acces direct</p>
      </div>
    </Link>
  );
}
