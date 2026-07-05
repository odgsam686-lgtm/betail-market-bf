import Link from "next/link";

import { FallbackImage } from "@/components/fallback-image";
import { ProductCard } from "@/components/product-card";
import { catalogueCategories } from "@/lib/mock-data";
import { getCatalogueProducts } from "@/lib/products/store";

const HOMEPAGE_HERO_COVER_IMAGE = "/images/mock/zeta-livestock-hero.png";

const howItWorks = [
  {
    step: "1",
    title: "Choisissez l'animal"
  },
  {
    step: "2",
    title: "Reservez avec acompte"
  },
  {
    step: "3",
    title: "Recevez votre commande"
  },
  {
    step: "4",
    title: "Validez la transaction"
  }
];

export default async function HomePage() {
  const products = await getCatalogueProducts();
  const featuredProducts = products.slice(0, 4);

  const categoryCards = catalogueCategories.map((category, index) => {
    const relatedProduct =
      products.find((product) => product.category === category.name) ??
      featuredProducts[index] ??
      null;

    return {
      ...category,
      href: `/catalogue?category=${encodeURIComponent(category.name)}`,
      coverPhotoUrl: relatedProduct?.coverPhotoUrl ?? null
    };
  });

  return (
    <main className="container stack-lg home-page">
      <section className="showcase-hero home-hero">
        <div className="showcase-copy stack-lg">
          <span className="eyebrow">Achetez et vendez en toute confiance</span>
          <div className="stack-md">
            <h1 className="page-title">
              Achetez et vendez vos animaux facilement
            </h1>
            <p className="body-copy hero-lead">
              Choisissez une categorie, ouvrez une annonce et reservez vite.
            </p>
          </div>

          <div className="hero-cta-row home-hero-cta-row">
            <Link className="button button-primary" href="/catalogue">
              Acheter un animal
            </Link>
            <Link className="button button-secondary" href="/vendeur/dashboard">
              Vendre un animal
            </Link>
          </div>

          <div className="hero-badge-row home-hero-badge-row">
            <span className="feature-badge">Betail</span>
            <span className="feature-badge">Volaille</span>
            <span className="feature-badge">Achats pros</span>
          </div>
        </div>

        <aside className="hero-visual-shell home-hero-visual-shell">
          <div className="hero-visual-frame">
            <FallbackImage
              alt="Illustration principale Zeta Betail"
              imageClassName="hero-visual-main-image"
              src={HOMEPAGE_HERO_COVER_IMAGE}
              wrapperClassName="hero-visual-main-media"
            />
            <div className="hero-floating-chip hero-floating-left">
              Vendeur verifie
            </div>
            <div className="hero-floating-chip hero-floating-right">
              Paiement securise
            </div>
          </div>
        </aside>
      </section>

      <section className="section-block stack-lg home-section">
        <div className="section-head marketplace-section-head home-section-head">
          <div>
            <span className="eyebrow">Categories</span>
            <h2 className="section-title">Commencez par une categorie</h2>
          </div>
          <Link className="text-link" href="/catalogue">
            Voir tout
          </Link>
        </div>

        <div className="category-grid home-category-grid">
          {categoryCards.map((category) => (
            <Link
              className="category-card home-category-card"
              href={category.href}
              key={category.name}
            >
              <div className="category-thumb home-category-thumb">
                <FallbackImage
                  alt={category.name}
                  imageClassName="category-thumb-image"
                  src={category.coverPhotoUrl}
                  wrapperClassName="category-thumb-media"
                />
              </div>
              <div className="category-copy">
                <strong>{category.name}</strong>
                <span>{category.count} offres</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-block home-section">
        <div className="section-head marketplace-section-head home-section-head">
          <div>
            <span className="eyebrow">Annonces recentes</span>
            <h2 className="section-title">Des animaux disponibles maintenant</h2>
          </div>
          <Link className="text-link" href="/catalogue">
            Voir le catalogue
          </Link>
        </div>

        <div className="product-grid home-product-grid">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} variant="dense" />
          ))}
        </div>
      </section>

      <section className="section-block home-section" id="how-it-works">
        <div className="compact-how-strip home-how-grid">
          {howItWorks.map((step) => (
            <article className="compact-how-card" key={step.step}>
              <span className="how-number">{step.step}</span>
              <strong>{step.title}</strong>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
