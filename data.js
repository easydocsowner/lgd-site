const CONFIG = {
  whatsappNumber: "242068257460",   // ton numéro Business
  brand: "LGD",
  brandEmoji: '<img src="images/logo-transparent.png" alt="LGD" class="logo-img">',
  slogan: "Le Goût des fruits",
  currency: "FCFA",
  social: { facebook: "", whatsapp: "" },

  deliveryFee: 1500,

  promoCodes: {},

  avis: [
    { nom: "Marie K.",        note: 5, date: "Il y a 3 jours",    texte: "Les meilleurs jus de la ville ! On sent vraiment que c'est pressé du jour." },
    { nom: "Jean-Baptiste M.", note: 5, date: "Il y a 1 semaine",  texte: "Livraison rapide et la compote de mangue est un délice pour les enfants." },
    { nom: "Sylvie N.",       note: 4, date: "Il y a 2 semaines", texte: "Très bon rapport qualité-prix. Le cocktail tropical est mon préféré." }
  ],

  faq: [
    { q: "Livrez-vous partout ?",               r: "Oui, dans toute la ville et ses environs. Livraison fixe 1500 FCFA." },
    { q: "Comment se passe la livraison ?", r: "Livraison fixe 1500 FCFA, en 30 à 60 minutes." },
    { q: "Comment payer ?",                     r: "À la livraison (espèces) ou par Mobile Money. Aucune carte requise." },
    { q: "Combien de temps se conservent vos produits ?", r: "Nos jus et compotes sont à consommer dans les 3 jours au frais. Sans conservateur, c'est normal !" },
    { q: "Peut-on commander sans sucre ?",      r: "Oui, indiquez-le dans la note lors de la commande." }
  ]
};

// cat = "jus" | "compote" | "pack"
// subcat = "classique" | "exotique" | "special" | null (affiché comme tag sur la carte)
const PRODUITS = [
  {
    id: 1,
    nom: "Jus de Mangue",
    desc: "Mangue fraîche, eau filtrée • 25 cl",
    descLongue: "Jus de mangue 100% naturel préparé par LGD (La Grâce de Dieu). Riche en vitamine A, source naturelle de fibres, renforce les défenses immunitaires, bon pour la digestion, apaise la fatigue et hydrate. Sans conservateur, sans additifs artificiels, sans sucre ajouté.",
    emoji: "🥭",
    image: "images/mangue.png",
    cat: "jus",
    subcat: "exotique",
    badge: "bestseller",
    note: 4.9,
    avis: 31,
    ingredients: ["Mangue", "Eau filtrée", "Sans sucre ajouté", "Sans conservateur"],
    tailles: [{ id: "25cl", nom: "25 cl", prix: 500 }]
  },
  {
    id: 2,
    nom: "Cocktail Naturel 242",
    desc: "Papaye, ananas, mangue, banane, fruits rouges • 25 cl",
    descLongue: "Le cocktail signature Naturel 242 : papaye, ananas, mangue, banane et fruits rouges. 100% BIO. Boost naturel d'énergie, riche en vitamine C, source d'antioxydants, renforce les défenses immunitaires. Sans conservateur, sans additifs artificiels, sans sucre ajouté.",
    emoji: "🍹",
    image: "images/cocktail.png",
    cat: "jus",
    subcat: "special",
    badge: "nouveau",
    note: 5.0,
    avis: 12,
    ingredients: ["Papaye", "Ananas", "Mangue", "Banane", "Fruits rouges"],
    tailles: [{ id: "25cl", nom: "25 cl", prix: 500 }]
  },
  {
    id: 3,
    nom: "Jus de Corosole",
    desc: "Pulpe de corossol, eau filtrée • 25 cl",
    descLongue: "Jus de corosole (corossol) 100% naturel : pulpe de corossol et eau filtrée. Riche en vitamine C, source naturelle de fibres, renforce les défenses immunitaires, apaise la fatigue. Sans conservateur, sans additifs artificiels, sans sucre ajouté.",
    emoji: "🍈",
    image: "images/corosole.png",
    cat: "jus",
    subcat: "special",
    badge: null,
    note: 4.8,
    avis: 15,
    ingredients: ["Pulpe de corossol", "Eau filtrée", "Sans sucre ajouté"],
    tailles: [{ id: "25cl", nom: "25 cl", prix: 500 }]
  },
  {
    id: 4,
    nom: "Jus de Baobab",
    desc: "Fruit de baobab, eau filtrée • 25 cl",
    descLongue: "Jus de baobab 100% BIO : fruit de baobab et eau filtrée. Source naturelle de fibres, booster d'énergie de manière saine. Sans conservateur, sans additifs artificiels, sans sucre ajouté.",
    emoji: "🌳",
    image: "images/baobab.png",
    cat: "jus",
    subcat: "exotique",
    badge: null,
    note: 4.9,
    avis: 18,
    ingredients: ["Fruit de baobab", "Eau filtrée", "Sans sucre ajouté"],
    tailles: [{ id: "25cl", nom: "25 cl", prix: 500 }]
  },
  {
    id: 5,
    nom: "Compote de Mangue",
    desc: "100% mangue, sans conservateur • Pot 250 g",
    descLongue: "Compote de mangue 100% naturelle préparée par LGD (La Grâce de Dieu). Une douceur naturelle pour toute la famille ! 100% mangue, sans conservateur, source de vitamines, goût authentique. Prix de gros : 500 FCFA (livraison à partir de 50 pots). Disponible en pot en verre ou en pot en plastique (250 g).",
    emoji: "🫙",
    image: "images/compote-duo.png",
    cat: "compote",
    subcat: "classique",
    badge: "nouveau",
    note: 4.9,
    avis: 20,
    ingredients: ["100% mangue", "Sans conservateur", "Riche en vitamines"],
    tailles: [
      { id: "verre", nom: "Pot en verre 250 g", prix: 500 },
      { id: "plastique", nom: "Pot en plastique 250 g", prix: 500 }
    ]
  }
];
