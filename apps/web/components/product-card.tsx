import Link from "next/link";

import { FallbackImage } from "@/components/fallback-image";
import { formatCurrency } from "@/lib/format";
import type { Product } from "@/lib/types";

type ProductCardProps = {
  product: Product;
  variant?: "default" | "dense";
};

export function ProductCard({
  product,
  variant = "default"
}: ProductCardProps) {
  const isDense = variant === "dense";

  return (
    <article className={`product-card ${isDense ? "product-card--dense" : ""}`}>
      <div className={`product-frame ${isDense ? "product-frame--dense" : ""}`}>
        <FallbackImage
          alt={product.title}
          imageClassName="product-frame-image"
          src={product.coverPhotoUrl}
          wrapperClassName={`product-frame-media ${isDense ? "product-frame-media--dense" : ""}`}
        />
      </div>
      <div className="product-meta">
        <Link className="product-card-title-link" href={`/catalogue/${product.slug}`}>
          <h3 className="card-title">{product.title}</h3>
        </Link>
        <div className="product-card-footer">
          <div className="stack-sm">
            <strong className="price price-compact">{formatCurrency(product.price)}</strong>
          </div>
          <div className="product-card-actions">
            <Link className="button button-primary" href={`/catalogue/${product.slug}`}>
              Reserver
            </Link>
            <Link className="button button-secondary" href={`/catalogue/${product.slug}`}>
              Voir details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
