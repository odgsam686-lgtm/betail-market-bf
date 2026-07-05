import type { Order, Product, SellerListing } from "@/lib/types";

const MARKETPLACE_LIVESTOCK_HERO_IMAGE = "/images/mock/zeta-livestock-hero.png";

function createMockPhoto(label: string, tone: string) {
  void label;
  void tone;

  return MARKETPLACE_LIVESTOCK_HERO_IMAGE;
}

export const featuredProducts: Product[] = [
  {
    id: "prod-001",
    sellerId: "seller-001",
    slug: "boeuf-reservation-koubri",
    title: "Boeuf de reservation",
    category: "Bovins",
    species: "Zebu croise",
    location: "Koubri, Ouagadougou",
    sellerName: "Ferme Sahel Elevage",
    sellerVerified: true,
    price: 600000,
    depositAmount: 200000,
    paymentEligible: true,
    maxInstallments: 6,
    paymentPlan: [
      {
        label: "Acompte minimum",
        amount: 200000,
        dueDate: "Reservation",
        dueAt: null,
        status: "paid"
      },
      {
        label: "Tranches flexibles",
        amount: 400000,
        dueDate: "Dates choisies a la reservation",
        dueAt: null,
        status: "pending"
      }
    ],
    saleMode: "A l'unite",
    quantityLabel: "1 animal",
    ageEstimate: "3 a 4 ans",
    weightEstimate: "380 a 420 kg",
    summary: "Offre claire avec acompte et echeancier deja cadres.",
    description:
      "Offre de reference pour reservation serieuse. La fiche donne ce qu'il faut pour reserver vite, payer proprement et garder la transaction sous controle.",
    isReserved: false,
    isPublished: true,
    coverPhotoUrl: createMockPhoto("Boeuf de reservation", "#486b54"),
    photoUrls: [
      createMockPhoto("Boeuf de reservation", "#486b54"),
      createMockPhoto("Vue laterale du boeuf", "#8f6d3f"),
      createMockPhoto("Zone de retrait a Koubri", "#6b7f45")
    ],
    createdAt: "2026-05-14T09:30:00.000Z"
  },
  {
    id: "prod-002",
    sellerId: "seller-002",
    slug: "lot-moutons-bousse",
    title: "Lot de moutons",
    category: "Ovins",
    species: "Mouton du Sahel",
    location: "Bousse",
    sellerName: "Parc Elevage Centre",
    sellerVerified: true,
    price: 420000,
    depositAmount: 140000,
    paymentEligible: true,
    maxInstallments: 6,
    paymentPlan: [
      {
        label: "Acompte minimum",
        amount: 140000,
        dueDate: "Reservation",
        dueAt: null,
        status: "paid"
      },
      {
        label: "Tranches flexibles",
        amount: 280000,
        dueDate: "Dates choisies a la reservation",
        dueAt: null,
        status: "pending"
      }
    ],
    saleMode: "Par lot",
    quantityLabel: "6 moutons",
    ageEstimate: "18 a 24 mois",
    weightEstimate: "45 a 55 kg",
    summary: "Lot pret a reserver avec suivi de commande plus propre.",
    description:
      "Exemple de lot ovin avec prix, quantite et echeancier lisibles des le depart.",
    isReserved: false,
    isPublished: true,
    coverPhotoUrl: createMockPhoto("Lot de moutons", "#7a6244"),
    photoUrls: [
      createMockPhoto("Lot de moutons", "#7a6244"),
      createMockPhoto("Moutons prets a reserver", "#556a47")
    ],
    createdAt: "2026-05-12T14:15:00.000Z"
  },
  {
    id: "prod-003",
    sellerId: "seller-003",
    slug: "poulets-chair-ouaga",
    title: "Poulets de chair",
    category: "Volailles",
    species: "Poulet de chair",
    location: "Ouagadougou",
    sellerName: "Avi Plus BF",
    sellerVerified: true,
    price: 185000,
    depositAmount: 92500,
    paymentEligible: false,
    maxInstallments: 1,
    paymentPlan: [
      {
        label: "Paiement unique",
        amount: 185000,
        dueDate: "Reservation",
        dueAt: null,
        status: "pending"
      }
    ],
    saleMode: "Par lot",
    quantityLabel: "50 poulets",
    ageEstimate: "Pret a la vente",
    weightEstimate: "2 a 2.5 kg",
    summary: "Offre rapide pour commandes en volume ou besoins recurrents.",
    description:
      "Reference volaille pour les commandes plus rapides et plus recurrentes. Ici, la plateforme prouve qu'elle peut couvrir autre chose que le gros betail.",
    isReserved: false,
    isPublished: true,
    coverPhotoUrl: createMockPhoto("Lot de poulets de chair", "#c47e3d"),
    photoUrls: [
      createMockPhoto("Lot de poulets de chair", "#c47e3d"),
      createMockPhoto("Preparation de commande", "#476752")
    ],
    createdAt: "2026-05-10T08:00:00.000Z"
  }
];

export const catalogueCategories = [
  {
    name: "Bovins",
    count: "12+",
    description: "Animaux a l'unite ou en selection premium pour achats serieux."
  },
  {
    name: "Ovins",
    count: "20+",
    description: "Lots et unites pour commandes frequentes et besoins immediats."
  },
  {
    name: "Caprins",
    count: "9+",
    description: "Offres completes avec prix, zone et mode de reservation plus clairs."
  },
  {
    name: "Volailles",
    count: "30+",
    description: "Canal rapide pour volumes reguliers et petite restauration."
  }
];

export const landingStats = [
  {
    label: "Produit",
    value: "Web app",
    description: "Application structuree avec pages, composants, donnees et routes API."
  },
  {
    label: "Media",
    value: "Photos",
    description: "Pas de videos en V1 pour garder la performance et la simplicite operationnelle."
  },
  {
    label: "Paiement",
    value: "Echelonne",
    description: "Acompte, jalons, fonds bloques et validation finale avant liberation."
  },
  {
    label: "Ecosysteme",
    value: "Evolutif",
    description: "Admin separe et app livraison plus tard, sans casser le coeur produit."
  }
];

export const routeGroups = [
  {
    tag: "Public",
    title: "Catalogue et fiches",
    description: "Le front principal qui vend, rassure et transforme la visite en commande.",
    routes: ["/", "/catalogue", "/catalogue/[slug]"]
  },
  {
    tag: "Acheteur",
    title: "Commandes et paiements",
    description: "Le tunnel de reservation, d'acompte, d'echeancier et de suivi.",
    routes: ["/commande/nouvelle", "/commande/[orderId]/paiement", "/dashboard/commandes/[orderId]"]
  },
  {
    tag: "Vendeur",
    title: "Pilotage de l'offre",
    description: "Annonces, disponibilite, commandes recues et fonds bloques.",
    routes: [
      "/vendeur/dashboard",
      "/vendeur/annonces/nouvelle",
      "/vendeur/annonces/[listingId]/modifier"
    ]
  }
];

export const roadmapPhases = [
  {
    stage: "Phase 1",
    title: "Base applicative",
    description: "Routes, composants, donnees mockees, catalogue, fiches et dashboards de reference."
  },
  {
    stage: "Phase 2",
    title: "Noyau metier",
    description: "Auth, base de donnees, reservations, paiements, echeanciers et logique sequestre."
  },
  {
    stage: "Phase 3",
    title: "Extension ecosysteme",
    description: "Admin separe, logistique, livraison et operations terrain connectees."
  }
];

export const currentBuyerOrder: Order = {
  id: "ord-1001",
  productId: featuredProducts[0].id,
  productSlug: featuredProducts[0].slug,
  productTitle: "Boeuf de reservation",
  productSummary: featuredProducts[0].summary,
  buyerType: "ceremonie",
  paymentMode: "installment",
  totalAmount: 600000,
  depositAmount: 200000,
  escrowStatus: "funds_blocked",
  orderStatus: "deposit_paid",
  sellerName: featuredProducts[0].sellerName,
  location: featuredProducts[0].location,
  createdAt: "2026-05-14T09:30:00.000Z",
  buyerName: "Awa Ouedraogo",
  buyerPhone: "+226 70 00 00 00",
  eventDate: "2026-06-10",
  notes: "Retrait a confirmer avant remise finale.",
  sellerReady: false,
  milestones: [
    { label: "Acompte", amount: 200000, dueDate: "J0", dueAt: null, status: "paid" },
    {
      label: "Echeance 2",
      amount: 200000,
      dueDate: "20 juin 2026",
      dueAt: "2026-06-20",
      status: "pending"
    },
    {
      label: "Solde",
      amount: 200000,
      dueDate: "30 juin 2026",
      dueAt: "2026-06-30",
      status: "locked"
    }
  ]
};

export const buyerOrders: Order[] = [
  currentBuyerOrder,
  {
    id: "ord-1002",
    productId: featuredProducts[1].id,
    productSlug: featuredProducts[1].slug,
    productTitle: "Lot de moutons",
    productSummary: featuredProducts[1].summary,
    buyerType: "ceremonie",
    paymentMode: "installment",
    totalAmount: 420000,
    depositAmount: 140000,
    escrowStatus: "funds_blocked",
    orderStatus: "partially_paid",
    sellerName: featuredProducts[1].sellerName,
    location: featuredProducts[1].location,
    createdAt: "2026-05-12T14:15:00.000Z",
    buyerName: "Moussa Kone",
    buyerPhone: "+226 76 00 00 00",
    eventDate: "2026-05-28",
    notes: "Retrait prevu tot le matin.",
    sellerReady: false,
    milestones: [
      { label: "Acompte", amount: 140000, dueDate: "J0", dueAt: null, status: "paid" },
      {
        label: "Echeance 2",
        amount: 140000,
        dueDate: "24 juin 2026",
        dueAt: "2026-06-24",
        status: "paid"
      },
      {
        label: "Solde",
        amount: 140000,
        dueDate: "28 juin 2026",
        dueAt: "2026-06-28",
        status: "pending"
      }
    ]
  }
];

export const sellerDashboardStats = [
  {
    label: "Annonces actives",
    value: "08",
    description: "Produits actuellement visibles et commandables dans le catalogue."
  },
  {
    label: "Reservations",
    value: "05",
    description: "Commandes en cours avec paiements deja lances ou attendus."
  },
  {
    label: "Fonds bloques",
    value: "2 140 000",
    description: "Montants en attente de validation finale ou d'arbitrage."
  },
  {
    label: "Profil",
    value: "Verifie",
    description: "Le vendeur ne publie qu'apres validation manuelle de la plateforme."
  }
];

export const sellerListings: SellerListing[] = [
  {
    id: "sell-001",
    slug: featuredProducts[0].slug,
    title: "Boeuf de reservation",
    price: 600000,
    location: "Koubri, Ouagadougou",
    saleMode: "A l'unite",
    depositAmount: 200000,
    activeReservationCount: 1,
    status: "publie",
    coverPhotoUrl: featuredProducts[0].coverPhotoUrl,
    photoCount: featuredProducts[0].photoUrls.length
  },
  {
    id: "sell-002",
    slug: featuredProducts[1].slug,
    title: "Lot de moutons",
    price: 420000,
    location: "Bousse",
    saleMode: "Par lot",
    depositAmount: 140000,
    activeReservationCount: 2,
    status: "publie",
    coverPhotoUrl: featuredProducts[1].coverPhotoUrl,
    photoCount: featuredProducts[1].photoUrls.length
  }
];

export function getProductBySlug(slug: string) {
  return featuredProducts.find((product) => product.slug === slug);
}

export function getSampleOrderById(orderId: string) {
  return buyerOrders.find((order) => order.id === orderId);
}
