import Link from "next/link";
import { notFound } from "next/navigation";

import { FallbackImage } from "@/components/fallback-image";
import { getCurrentSession } from "@/lib/auth/session";
import { formatCurrency } from "@/lib/format";
import { getProductBySlug } from "@/lib/products/store";

type ProductPageProps = {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{
    reserved?: string;
    paused?: string;
  }>;
};

export default async function ProductDetailPage({
  params,
  searchParams
}: ProductPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const product = await getProductBySlug(slug);
  const session = await getCurrentSession();

  if (!product) {
    notFound();
  }

  const reservationHref = session ? `/commande/nouvelle?product=${product.slug}` : "/connexion";
  const catalogueHref = "/catalogue";
  const isUnavailable = product.isReserved || !product.isPublished;

  const gallery = product.photoUrls.length > 0
    ? product.photoUrls
    : product.coverPhotoUrl
      ? [product.coverPhotoUrl]
      : [];

  return (
    <main className="container stack-xl">
      <nav className="breadcrumb-row" aria-label="Fil d'ariane">
        <Link href="/">Accueil</Link>
        <span>/</span>
        <Link href="/catalogue">Catalogue</Link>
        <span>/</span>
        <strong>{product.title}</strong>
      </nav>

      <section className="product-showcase">
        <div className="stack-lg">
          <div className="product-summary-block stack-sm">
            <span className="eyebrow">Offre detaillee</span>
            <div className="product-title-row">
              <h1 className="page-title product-page-title">{product.title}</h1>
              <div className="chip-row">
                <span className="chip">{product.category}</span>
                <span className="chip">{product.saleMode}</span>
                {product.paymentEligible ? (
                  <span className="chip">
                    Jusqu&apos;a {product.maxInstallments} tranche
                    {product.maxInstallments > 1 ? "s" : ""}
                  </span>
                ) : null}
              </div>
            </div>
            <p className="body-copy">{product.summary}</p>
            {query.reserved === "1" || product.isReserved ? (
              <div className="rounded-[18px] border border-[#FEC84B] bg-[#FFF7E8] px-4 py-3 text-sm text-[#B54708]">
                Cette annonce est deja reservee. Elle n'apparait plus dans le catalogue public.
              </div>
            ) : query.paused === "1" || !product.isPublished ? (
              <div className="rounded-[18px] border border-[#D5D9F5] bg-[#F5F7FF] px-4 py-3 text-sm text-[#3538CD]">
                {query.paused === "1"
                  ? "Cette annonce est actuellement en pause. Elle ne peut pas etre reservee pour le moment."
                  : "Cette annonce n'est plus disponible pour une nouvelle reservation."}
              </div>
            ) : null}
          </div>

          <div className="showcase-main-frame">
            <FallbackImage
              alt={product.title}
              imageClassName="product-detail-image"
              src={product.coverPhotoUrl}
            />
          </div>

          {gallery.length > 1 ? (
            <div className="showcase-thumb-grid">
              {gallery.map((photoUrl, index) => (
                <div className="showcase-thumb-card" key={`${photoUrl}-${index}`}>
                  <FallbackImage
                    alt={`${product.title} - photo ${index + 1}`}
                    imageClassName="product-gallery-image"
                    src={photoUrl}
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <aside className="product-buybox">
          <div className="stack-md">
            <div className="buybox-price-row">
              <div>
                <span className="metric-label">Prix vendeur</span>
                <strong className="price">{formatCurrency(product.price)}</strong>
              </div>
              <span className="pill">{product.sellerVerified ? "Vendeur verifie" : "Verification en attente"}</span>
            </div>

            <div className="buybox-facts">
              <div>
                <span>Acompte</span>
                <strong>{formatCurrency(product.depositAmount)}</strong>
              </div>
              <div>
                <span>Localisation</span>
                <strong>{product.location}</strong>
              </div>
              <div>
                <span>Quantite</span>
                <strong>{product.quantityLabel}</strong>
              </div>
              <div>
                <span>Espece</span>
                <strong>{product.species}</strong>
              </div>
            </div>

            <div className="stack-md">
              {isUnavailable ? (
                <div className="rounded-[18px] border border-[#E4E7EC] bg-[#F7F9F8] px-4 py-3 text-sm text-[#475467]">
                  {product.isReserved
                    ? "Cette offre est deja prise pour le moment."
                    : query.paused === "1"
                      ? "Cette offre est en pause pour le moment."
                      : "Cette offre n'est plus disponible pour le moment."}
                </div>
              ) : (
                <Link className="button button-primary" href={reservationHref}>
                  Reserver cette offre
                </Link>
              )}
              <Link className="button button-secondary" href={catalogueHref}>
                Voir d'autres annonces
              </Link>
            </div>
          </div>
        </aside>
      </section>

      <section className="product-detail-lane">
        <article className="surface stack-md product-info-card">
          <span className="eyebrow">Description</span>
          <p className="body-copy">{product.description}</p>
        </article>

        <article className="surface stack-md product-info-card">
          <span className="eyebrow">Fiche rapide</span>
          <div className="detail-stat-grid">
            <div className="fact-card">
              <span>Age estime</span>
              <strong>{product.ageEstimate}</strong>
            </div>
            <div className="fact-card">
              <span>Poids estime</span>
              <strong>{product.weightEstimate}</strong>
            </div>
            <div className="fact-card">
              <span>Mode de vente</span>
              <strong>{product.saleMode}</strong>
            </div>
            <div className="fact-card">
              <span>Vendeur</span>
              <strong>{product.sellerName}</strong>
            </div>
          </div>
        </article>

        <article className="surface stack-md product-info-card">
          <div className="section-head">
            <span className="eyebrow">Paiement</span>
            <h2 className="section-title">Repere avant de reserver</h2>
          </div>
          <div className="payment-schedule-list">
            {product.paymentPlan.map((milestone) => (
              <article className="payment-schedule-item" key={milestone.label}>
                <div>
                  <span className="metric-label">{milestone.label}</span>
                  <strong>{formatCurrency(milestone.amount)}</strong>
                </div>
                <div className="payment-schedule-meta">
                  <span>{milestone.dueDate}</span>
                  <span className={`schedule-status schedule-${milestone.status}`}>
                    {milestone.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
