import Link from "next/link";
import { notFound } from "next/navigation";

import { SellerListingForm } from "@/components/seller-listing-form";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import { getSellerListingEditorContext } from "@/lib/sellers/store";

type NewSellerListingPageProps = {
  searchParams: Promise<{
    error?: string;
    openGallery?: string;
  }>;
};

export default async function NewSellerListingPage({
  searchParams
}: NewSellerListingPageProps) {
  const params = await searchParams;
  const context = await getSellerListingEditorContext();

  if (!context) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-8 pb-16 pt-6 lg:gap-10">
      <SellerPageHero
        action={
          <Link
            className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F4FBF6] hover:text-[#0B5D35]"
            href="/vendeur/animaux"
          >
            Retour a mes animaux
          </Link>
        }
        description="Publiez un animal avec des photos claires, un prix simple a comprendre et un acompte bien defini."
        title="Publier un animal"
      />

      <SellerListingForm
        autoOpenGallery={params.openGallery === "1"}
        context={context}
        errorCode={params.error}
        mode="create"
        redirectTo="/vendeur/annonces/nouvelle"
      />
    </main>
  );
}
