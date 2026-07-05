import { getCurrentSession } from "@/lib/auth/session";
import { getSellerPaymentById } from "@/lib/sellers/store";

type RouteContext = {
  params: Promise<{
    paymentId: string;
  }>;
};

export async function GET(_: Request, context: RouteContext) {
  const session = await getCurrentSession();

  if (!session) {
    return new Response("Acces refuse", { status: 403 });
  }

  const { paymentId } = await context.params;
  const payment = await getSellerPaymentById(paymentId);

  if (!payment) {
    return new Response("Paiement introuvable", { status: 404 });
  }

  const content = [
    "Zeta Betail - Recu vendeur",
    `Transaction : ${payment.transactionRef}`,
    `Animal : ${payment.animal}`,
    `Client : ${payment.client}`,
    `Montant : ${payment.amount}`,
    `Methode : ${payment.method}`,
    `Statut : ${payment.status}`,
    `Date : ${payment.dateLabel}`
  ].join("\n");

  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename=\"recu-${payment.id}.txt\"`
    }
  });
}
