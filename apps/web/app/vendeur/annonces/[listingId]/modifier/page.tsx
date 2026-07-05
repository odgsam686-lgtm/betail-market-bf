import Link from "next/link";
import { notFound } from "next/navigation";

import { SellerListingForm } from "@/components/seller-listing-form";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import { getSellerListingEditorContext } from "@/lib/sellers/store";

type EditSellerListingPageProps = {
  params: Promise<{
    listingId: string;
  }>;
  searchParams: Promise<{
    error?: string;
    photo?: string;
    photoError?: string;
  }>;
};

export default async function EditSellerListingPage({
  params,
  searchParams
}: EditSellerListingPageProps) {
  const { listingId } = await params;
  const query = await searchParams;
  const context = await getSellerListingEditorContext(listingId);

  if (!context) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-8 pb-16 pt-6 lg:gap-10">
      <SellerPageHero
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            {context.values.slug ? (
              <Link
                className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F4FBF6] hover:text-[#0B5D35]"
                href={`/catalogue/${context.values.slug}`}
              >
                Voir la fiche publique
              </Link>
            ) : null}
            <Link
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F4FBF6] hover:text-[#0B5D35]"
              href="/vendeur/animaux"
            >
              Retour a mes animaux
            </Link>
          </div>
        }
        description="Mettez a jour les photos et les details utiles sans perdre la lisibilite de l'annonce."
        title="Modifier un animal"
      >
        {query.photo === "removed" ? (
          <SellerFeedbackBanner
            message="La photo a ete retiree tout de suite, sans repasser par tout le formulaire."
            title="Photo supprimee"
            tone="success"
          />
        ) : query.photoError ? (
          <SellerFeedbackBanner
            message="La suppression de la photo n'a pas abouti. On peut retenter juste apres."
            title="Suppression impossible"
            tone="error"
          />
        ) : (
          <SellerFeedbackBanner
            message="Si vous changez les photos, le bouton ouvre la galerie du telephone pour remplacer l'image de couverture ou enrichir la galerie."
            title="Photos et galerie"
            tone="success"
          />
        )}
      </SellerPageHero>

      <SellerListingForm
        context={context}
        errorCode={query.error}
        mode="edit"
        redirectTo={`/vendeur/annonces/${listingId}/modifier`}
      />
    </main>
  );
}
