export function SiteFooter() {
  return (
    <footer className="container footer">
      <div className="footer-card footer-card-secondary">
        <div className="stack-md">
          <strong>Zeta Betail</strong>
          <span className="muted-copy">
            Achetez et vendez vos animaux avec une experience plus claire,
            plus fiable et plus adaptee au terrain.
          </span>
        </div>

        <div className="footer-support-grid" aria-label="Reassurance Zeta">
          <div className="footer-support-block">
            <span className="footer-support-label">Parcours</span>
            <p className="muted-copy">
              Catalogue simple, reservation guidee et paiement progressif.
            </p>
          </div>

          <div className="footer-support-block">
            <span className="footer-support-label">Confiance</span>
            <p className="muted-copy">
              Vendeurs verifies, fonds bloques puis liberation apres validation.
            </p>
          </div>

          <div className="footer-support-block">
            <span className="footer-support-label">Suivi</span>
            <p className="muted-copy">
              Un seul compte pour suivre ses ventes, ses achats et ses paiements.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
