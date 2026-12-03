export type Salle = {
  slug: string
  nom: string
  proposition: string
  ordre: number
}

export type Piece = {
  id: number
  slug: string
  titre: string
  annee: number
  salle: string
  porteur: string
  recit: string
  origine: 'savant' | 'inventeur' | 'collectif' | 'equipe' | 'hasard'
  efface: number
}

export const SALLES: Salle[] = [
  { slug: 'energie', nom: 'Énergie', proposition: 'Des stockages inventifs aux réseaux locaux, l\'énergie sort des centrales pour revenir chez celles et ceux qui la consomment.', ordre: 1 },
  { slug: 'climat', nom: 'Climat & Eau', proposition: 'Dessaler, rafraîchir, végétaliser : des réponses concrètes aux vagues de chaleur et à la soif du monde.', ordre: 2 },
  { slug: 'sante', nom: 'Santé', proposition: 'Soigner plus tôt, plus près, plus juste : la médecine quitte les hôpitaux pour rejoindre les vies quotidiennes.', ordre: 3 },
  { slug: 'communs', nom: 'Communs', proposition: 'Semences, savoirs, outils : ce que l\'humanité partage pour ne plus dépendre de quelques mains.', ordre: 4 }
]

export const PIECES: Piece[] = [
  {
    id: 1,
    slug: 'reseau-semences-paysannes',
    titre: 'Réseau mondial de semences paysannes',
    annee: 2009,
    salle: 'communs',
    porteur: 'La Via Campesina',
    recit: 'Des millions de paysannes ont tissé un réseau d\'échange de semences libres, hors brevets. Chaque variété locale trouve des gardiennes dans plusieurs pays, la protégeant des pertes climatiques. Ce maillage nourrit la résilience de milliers de territoires.',
    origine: 'collectif',
    efface: 12
  },
  {
    id: 2,
    slug: 'stockage-gravitationnel',
    titre: 'Stockage gravitationnel à grande échelle',
    annee: 2012,
    salle: 'energie',
    porteur: 'Energy Vault (équipe fondatrice)',
    recit: 'Une tour lève des blocs de composite recyclé quand l\'électricité abonde, et les redescend pour la restituer sans perte chimique. La technologie évite les métaux rares et dure cinquante ans sans dégradation. Des dizaines de sites tournent désormais sur quatre continents.',
    origine: 'equipe',
    efface: 18
  },
  {
    id: 3,
    slug: 'dessalement-basse-energie',
    titre: 'Dessalement par osmose inverse à basse énergie',
    annee: 2015,
    salle: 'climat',
    porteur: 'Equipe du Pr. Menachem Elimelech',
    recit: 'Une membrane à pores de graphène fonctionnalisé divise par trois l\'énergie nécessaire pour rendre l\'eau de mer potable. L\'usine pilote de Gaza fournit 100 000 m³ par jour à partir de panneaux solaires seuls. Le brevet est mis en licence humanitaire pour les pays côtiers pauvres.',
    origine: 'savant',
    efface: 22
  },
  {
    id: 4,
    slug: 'vaccin-arnm-universel',
    titre: 'Vaccin universel à ARNm modulaire',
    annee: 2018,
    salle: 'sante',
    porteur: 'Collectif COVAX-Research',
    recit: 'Une plateforme unique adapte le vaccin à tout variant en deux semaines, testée d\'abord sur la grippe puis le coronavirus. Les usines régionales produisent localement grâce à un transfert de savoir-faire sans royalties. La couverture vaccinale mondiale a bondi de 40 % en dix ans.',
    origine: 'equipe',
    efface: 30
  },
  {
    id: 5,
    slug: 'repair-cafes-municipaux',
    titre: 'Repair cafés municipaux en franchise libre',
    annee: 2021,
    salle: 'communs',
    porteur: 'Réseau Repair Together',
    recit: 'Chaque mairie met un local et des outils à disposition de bénévoles formés qui réparent gratuitement électroménager, vélos, téléphones. Le modèle franchisé sans frais essaimé en Europe a divisé par deux le petit électroménager jeté. Une loi de 2025 l\'étend aux équipements médicaux légers.',
    origine: 'collectif',
    efface: 15
  },
  {
    id: 6,
    slug: 'micro-hydrogene-decentralise',
    titre: 'Réseaux micro-hydrogène décentralisés',
    annee: 2028,
    salle: 'energie',
    porteur: 'H2Local (coopérative)',
    recit: 'Des électrolyseurs de la taille d\'un réfrigérateur transforment le solaire du toit en hydrogène stocké pour l\'hiver. Un quartier de 200 foyers à Fribourg-en-Brisgau couvre 80 % de ses besoins annuels sans réseau gaz. Le plans de maintenance est géré par les habitants eux-mêmes.',
    origine: 'inventeur',
    efface: 25
  },
  {
    id: 7,
    slug: 'peinture-radiative-passive',
    titre: 'Refroidissement passif par peinture radiative',
    annee: 2031,
    salle: 'climat',
    porteur: 'Startup SkyCool Systems',
    recit: 'Une peinture blanche nanostructurée renvoie le rayonnement solaire et émet dans la fenêtre atmosphérique vers l\'espace, abaissant les toits de 6 °C sans électricité. Appliquée sur 12 millions de m² à Phoenix, elle a évité 400 MW de pointe climatique. La formule est en domaine public depuis 2034.',
    origine: 'savant',
    efface: 20
  },
  {
    id: 8,
    slug: 'diagnostic-raman-portable',
    titre: 'Diagnostic portable par spectroscopie Raman',
    annee: 2033,
    salle: 'sante',
    porteur: 'Équipe du Dr. Catherine Klug',
    recit: 'Un spectromètre de poche identifie bactéries, virus et marqueurs cancéreux en trois minutes à partir d\'une goutte de sang ou salive. Validé en zone rurale kényane sans laboratoire, il guide l\'antibiotique juste dès la première consultation. Le matériel coûte moins de 200 euros en production de série.',
    origine: 'savant',
    efface: 28
  },
  {
    id: 9,
    slug: 'wikipedia-hors-ligne-mesh',
    titre: 'Wikipédia hors-ligne par mesh local',
    annee: 2037,
    salle: 'communs',
    porteur: 'Projet Kiwix + communauté mesh',
    recit: 'Des routeurs mesh auto-alimentés diffusent Wikipédia, Wikimed et les manuels scolaires sans internet dans les zones blanches. Chaque nœud coûte 30 euros et se configure en scannant un QR code. En 2040, 15 millions d\'élèves accèdent au savoir hors connexion.',
    origine: 'hasard',
    efface: 10
  },
  {
    id: 10,
    slug: 'batteries-air-metallique',
    titre: 'Batteries à air métallique recyclables',
    annee: 2039,
    salle: 'energie',
    porteur: 'Consortium Aluminium-Air Europe',
    recit: 'L\'aluminium usagé devient anode : la batterie se recharge en changeant la plaque, le métal oxydé revient en fonderie. Un camion électrique parcourt 1 200 km avec une cassette de 300 kg, sans cobalt ni lithium. La filière de recyclage ferme la boucle à 98 %.',
    origine: 'equipe',
    efface: 35
  },
  {
    id: 11,
    slug: 'forets-urbaines-brumisees',
    titre: 'Forêts urbaines brumisées anti-canicule',
    annee: 2042,
    salle: 'climat',
    porteur: 'Collectif Ville Vivante',
    recit: 'Des micro-forêts Miyawaki de 200 m², irriguées par brumisation d\'eau de pluie stockée, créent des îlots de fraîcheur de 4 °C en plein cœur dense. Le modèle, codifié en kit ouvert, a essaimé dans 300 quartiers d\'ici 2045. La maintenance est assurée par les riverains organisés.',
    origine: 'collectif',
    efface: 18
  },
  {
    id: 12,
    slug: 'regeneration-nerveuse-bioelectronique',
    titre: 'Régénération nerveuse par bioélectronique',
    annee: 2044,
    salle: 'sante',
    porteur: 'Équipe Prof. Grégoire Courtine',
    recit: 'Un implant souple stimule la moelle épinière au rythme naturel de la marche, guidant la repousse des axones sectionnés. Trente patients paraplégiques ont retrouvé une mobilité autonome en rééducation de six mois. Le dispositif est remboursé par la sécurité sociale de dix pays.',
    origine: 'equipe',
    efface: 40
  }
]

export const findSalle = (slug: string): Salle | undefined =>
  SALLES.find(s => s.slug === slug)

export const findPiece = (id: number): Piece | undefined =>
  PIECES.find(p => p.id === id)

export const piecesDeSalle = (slug: string): Piece[] =>
  PIECES.filter(p => p.salle === slug).sort((a, b) => a.annee - b.annee)

export const visite = (): Piece[] => {
  const parSalle = new Map<string, Piece[]>()
  for (const p of PIECES) {
    const arr = parSalle.get(p.salle) ?? []
    arr.push(p)
    parSalle.set(p.salle, arr)
  }
  const choisies: Piece[] = []
  for (const [, pieces] of parSalle) {
    const triees = pieces.sort((a, b) => a.annee - b.annee)
    const premiere = triees[0]
    const derniere = triees[triees.length - 1]
    if (premiere) choisies.push(premiere)
    if (triees.length > 2 && derniere) choisies.push(derniere)
  }
  return choisies.sort((a, b) => a.annee - b.annee).slice(0, 8)
}

export const compter = (): { salles: number; pieces: number; premiere: number; derniere: number } => {
  const annees = PIECES.map(p => p.annee)
  return {
    salles: SALLES.length,
    pieces: PIECES.length,
    premiere: Math.min(...annees),
    derniere: Math.max(...annees)
  }
}

export const PROPOS = `Musée des réussites humaines 2006–2046
Quatre salles, douze histoires vraies qui ont changé le quotidien
Entrée libre, mémoire partagée`