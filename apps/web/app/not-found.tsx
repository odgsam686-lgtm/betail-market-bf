import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container stack-xl">
      <section className="surface stack-lg" style={{ padding: "28px" }}>
        <span className="eyebrow">Page non trouvee</span>
        <h1 className="display-title">La route demandee n'existe pas encore dans la V1.</h1>
        <p className="body-copy">
          Ce n'est pas grave, on construit l'application morceau par morceau et
          on garde deja une navigation propre.
        </p>
        <Link className="button button-primary" href="/">
          Revenir a l'accueil
        </Link>
      </section>
    </main>
  );
}

