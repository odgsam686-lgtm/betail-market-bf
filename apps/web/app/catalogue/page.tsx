import Link from "next/link";

import { ProductCard } from "@/components/product-card";
import { rankCatalogueProducts } from "@/lib/products/ranking";
import { getCatalogueProducts } from "@/lib/products/store";

const categoryFilters = ["Bovins", "Ovins", "Caprins", "Volailles"] as const;
const quickFilters = [
  "Toutes les offres",
  "Bovins",
  "Ovins",
  "Caprins",
  "Volailles",
  "Paiement echelonne",
  "Vendeurs verifies"
];

type CataloguePageProps = {
  searchParams?: Promise<{
    q?: string;
    category?: string;
    payment?: string;
    verified?: string;
  }>;
};

function normalizeSearchValue(value: string | undefined) {
  return value?.trim() ?? "";
}

function buildCatalogueHref(params: {
  q?: string;
  category?: string;
  payment?: string;
  verified?: string;
}) {
  const query = new URLSearchParams();

  if (params.q) {
    query.set("q", params.q);
  }

  if (params.category) {
    query.set("category", params.category);
  }

  if (params.payment) {
    query.set("payment", params.payment);
  }

  if (params.verified) {
    query.set("verified", params.verified);
  }

  const serialized = query.toString();
  return serialized.length > 0 ? `/catalogue?${serialized}` : "/catalogue";
}

export default async function CataloguePage({ searchParams }: CataloguePageProps) {
  const products = await getCatalogueProducts();
  const params = (await searchParams) ?? {};
  const query = normalizeSearchValue(params.q);
  const activeCategory: string = categoryFilters.includes(
    params.category as (typeof categoryFilters)[number]
  )
    ? params.category ?? ""
    : "";
  const paymentFilter = params.payment === "installment" ? "installment" : "";
  const verifiedFilter = params.verified === "1" ? "1" : "";

  const filteredProducts = rankCatalogueProducts(products, {
    q: query,
    category: activeCategory,
    payment: paymentFilter,
    verified: verifiedFilter
  });

  const visibleCategories = categoryFilters.map((category) => ({
    name: category,
    count: products.filter((product) => product.category === category).length
  }));
  const hasActiveFilters =
    query.length > 0 ||
    activeCategory.length > 0 ||
    paymentFilter.length > 0 ||
    verifiedFilter.length > 0;

  return (
    <main className="container stack-xl">
      <section className="catalogue-hero">
        <div className="catalogue-hero-copy stack-md">
          <span className="eyebrow">Catalogue</span>
          <h1 className="display-title">Trouvez vite un animal disponible maintenant.</h1>
          <p className="body-copy hero-lead">
            Cherchez par categorie, ville ou vendeur, puis ouvrez la fiche qui vous convient.
          </p>
        </div>

        <div className="catalogue-toolbar">
          <form action="/catalogue" className="catalogue-search-form">
            {activeCategory ? (
              <input name="category" type="hidden" value={activeCategory} />
            ) : null}
            {paymentFilter ? (
              <input name="payment" type="hidden" value={paymentFilter} />
            ) : null}
            {verifiedFilter ? (
              <input name="verified" type="hidden" value={verifiedFilter} />
            ) : null}

            <label className="search-shell">
              <span className="search-icon">R</span>
              <input
                aria-label="Rechercher un animal"
                className="search-input"
                defaultValue={query}
                name="q"
                placeholder="Rechercher par categorie, ville ou vendeur"
              />
            </label>
            <button className="button button-primary search-submit" type="submit">
              Chercher
            </button>
          </form>

          <div className="toolbar-chip-row">
            {quickFilters.map((filter) => (
              <Link
                className={`filter-chip ${
                  (filter === "Toutes les offres" && !hasActiveFilters) ||
                  filter === activeCategory ||
                  (filter === "Paiement echelonne" &&
                    paymentFilter === "installment") ||
                  (filter === "Vendeurs verifies" && verifiedFilter === "1")
                    ? "active"
                    : ""
                }`}
                href={
                  filter === "Toutes les offres"
                    ? buildCatalogueHref({ q: query })
                    : filter === "Paiement echelonne"
                      ? buildCatalogueHref({
                          q: query,
                          category: activeCategory,
                          payment:
                            paymentFilter === "installment" ? "" : "installment",
                          verified: verifiedFilter
                        })
                      : filter === "Vendeurs verifies"
                        ? buildCatalogueHref({
                            q: query,
                            category: activeCategory,
                            payment: paymentFilter,
                            verified: verifiedFilter === "1" ? "" : "1"
                          })
                        : buildCatalogueHref({
                            q: query,
                            category:
                              activeCategory === filter ? "" : filter,
                            payment: paymentFilter,
                            verified: verifiedFilter
                          })
                }
                key={filter}
              >
                {filter}
              </Link>
            ))}
          </div>

          <div className="catalogue-meta-strip">
            <div className="catalogue-result-pill">
              <strong>{filteredProducts.length}</strong>
              <span>offres disponibles</span>
            </div>
            <div className="catalogue-category-pills">
              {visibleCategories.map((category) => (
                <Link
                  className="catalogue-category-pill"
                  href={buildCatalogueHref({
                    q: query,
                    category:
                      activeCategory === category.name ? "" : category.name,
                    payment: paymentFilter,
                    verified: verifiedFilter
                  })}
                  key={category.name}
                >
                  <span>{category.name}</span>
                  <strong>{category.count}</strong>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-block stack-lg" id="resultats">
        <div className="section-head marketplace-section-head">
          <div>
            <span className="eyebrow">Resultats</span>
            <h2 className="section-title">Les annonces disponibles a reserver</h2>
          </div>
          <div className="catalogue-results-tools">
            <span className="results-caption">
              {filteredProducts.length} annonce{filteredProducts.length > 1 ? "s" : ""} affichee{filteredProducts.length > 1 ? "s" : ""}
            </span>
            {hasActiveFilters ? (
              <Link className="catalogue-reset-link" href={buildCatalogueHref({ q: query })}>
                Retirer les filtres
              </Link>
            ) : null}
          </div>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="product-grid product-grid--catalogue">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} variant="dense" />
            ))}
          </div>
        ) : (
          <article className="surface stack-md" style={{ padding: "28px" }}>
            <span className="pill">Aucun resultat</span>
            <h3 className="card-title">Aucune offre ne correspond a votre recherche.</h3>
            <p className="body-copy">
              Essayez une autre ville, une autre categorie ou retirez les filtres actifs pour voir plus d'animaux.
            </p>
            <div className="catalogue-empty-actions">
              <Link className="button button-primary" href={buildCatalogueHref({})}>
                Voir toutes les offres
              </Link>
              <Link className="button button-secondary" href="/">
                Revenir a l'accueil
              </Link>
            </div>
          </article>
        )}
      </section>
    </main>
  );
}
