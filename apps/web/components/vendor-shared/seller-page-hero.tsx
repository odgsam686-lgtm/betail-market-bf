import type { ReactNode } from "react";

type SellerPageHeroProps = {
  title: string;
  description: string;
  action?: ReactNode;
  children?: ReactNode;
};

export function SellerPageHero({
  title,
  description,
  action,
  children
}: SellerPageHeroProps) {
  return (
    <section className="rounded-[24px] border border-[#E4E7EC] bg-[#F7F9F8] px-5 py-5 shadow-[0_20px_50px_rgba(16,24,32,0.04)] sm:px-6 sm:py-6 lg:px-7 lg:py-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0B5D35]">
            Espace vendeur
          </p>
          <h1 className="mt-2.5 text-3xl font-semibold tracking-[-0.05em] text-[#101820] sm:text-[2.7rem]">
            {title}
          </h1>
          <p className="mt-2 text-sm text-[#667085] sm:text-base">{description}</p>
        </div>

        {action ? <div className="w-full lg:w-auto">{action}</div> : null}
      </div>

      {children ? <div className="mt-4">{children}</div> : null}
    </section>
  );
}
