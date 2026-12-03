export type ArticleCategory =
  | "Architecture & Temples"
  | "Lost Civilizations"
  | "Manuscripts & Scripts"
  | "Natural Anomalies"
  | "Maritime & Trade"
  | "Astronomical Heritage";

export interface MysteryArticle {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: ArticleCategory;
  region: string;
  era: string;
  author: string;
  publishedAt: string;
  readTimeMinutes: number;
  summary: string;
  sections: string[];
  fieldNotes: string[];
}

export const INDIAN_MYSTERY_ARTICLES: MysteryArticle[] = [
  {
    id: "art_01",
    slug: "kailasa-temple-ellora-monolithic-excavation",
    title: "The Top-Down Excavation of Kailasa Temple at Ellora",
    subtitle: "How Rashtrakuta stoneworkers carved a multi-storey shrine out of a single basalt cliff from the summit downward.",
    category: "Architecture & Temples",
    region: "Aurangabad, Maharashtra",
    era: "8th Century CE",
    author: "Dr. Meenakshi Deshpande",
    publishedAt: "2026-11-02",
    readTimeMinutes: 6,
    summary:
      "Unlike conventional masonry where stones are stacked upward, Cave 16 at Ellora required removing nearly 200,000 tons of Deccan Trap basalt before a single pillar could emerge.",
    sections: [
      "Standing inside the courtyard of Kailasa Temple, the eye naturally reads pillars, bridges, and upper galleries as assembled blocks. Yet every cornice, elephant frieze, and two-storey pavilion belongs to the living Sahyadri basalt ridge behind it.",
      "Archaeological tool-mark surveys indicate quarrymen first sunk three deep vertical trenches around a rectangular monolith, isolating the rock core while leaving strategic scaffolding ledges untouched. Any fracture miscalculation on an upper finial could not be patched with spare stone—each chamber had to be pre-visualized in three dimensions before chisels descended.",
      "Where did the excavated basalt go? Geomorphologists still debate whether crushed rock was hauled down the valley to terrace agricultural bunds and nearby fortifications. Modern LiDAR scans continue to reveal faint survey grid lines along the cliff rim that guided Rashtrakuta master masons."
    ],
    fieldNotes: [
      "Carved vertically downward out of Deccan Trap flood basalt during the reign of Krishna I.",
      "Contains interconnected multi-level bridges, drainage channels, and monolithic stambhas.",
      "Chisel striations reveal sequential rough-blocking followed by fine point-tool detailing."
    ]
  },
  {
    id: "art_02",
    slug: "rakhigarhi-unreadable-indus-script",
    title: "Rakhigarhi and the Unread Script of the Indus Valley",
    subtitle: "Across urban Harappan grids in Haryana, brief seal inscriptions continue to resist statistical decipherment.",
    category: "Lost Civilizations",
    region: "Hisar District, Haryana",
    era: "c. 2600–1900 BCE",
    author: "Prof. Arvind Narayanan",
    publishedAt: "2026-11-04",
    readTimeMinutes: 7,
    summary:
      "Excavations across Rakhigarhi's mounds confirm one of the largest Mature Harappan cities, yet its steatite seals rarely exceed five glyphs on average.",
    sections: [
      "Urban planning at Rakhigarhi rivals Mohenjo-daro in brick standardization, covered terracotta drains, and craft specialization. What remains elusive is the spoken language encoded on over four thousand surviving Indus seals and copper tablets found across the civilization.",
      "Because no bilingual Rosetta-style monument has surfaced, computational epigraphers apply conditional entropy and Markov chain modeling to the corpus. Those analyses confirm patterned sign ordering—suggesting linguistic syntax rather than random heraldry—yet the ultra-short inscription length limits n-gram certainty.",
      "Recent excavations of lapidary workshops and cemetery contexts at Rakhigarhi continue to expand stratigraphic clarity, offering fresh contextual clues on whether glyphs denote clan titles, commodity ledgers, or administrative guilds."
    ],
    fieldNotes: [
      "Average Indus inscription length is roughly 4.6 signs, with the longest known sequence around 26 signs.",
      "Standardized cubical chert weights follow strict binary and decimal ratios across distant towns.",
      "High-resolution 3D RTI imaging is clarifying eroded micro-strokes on steatite seals."
    ]
  },
  {
    id: "art_03",
    slug: "konark-sun-temple-sundials-and-magnet-legends",
    title: "Konark Sun Temple: Sundials, Iron Clamps, and Maritime Legends",
    subtitle: "Separating 13th-century Kalinga structural engineering from colonial-era tales of suspended lodestones.",
    category: "Astronomical Heritage",
    region: "Puri Coast, Odisha",
    era: "13th Century CE",
    author: "Subhasis Mohanty",
    publishedAt: "2026-11-05",
    readTimeMinutes: 6,
    summary:
      "Built as a twelve-paired chariot of Surya overlooking the Bay of Bengal, Konark's carved stone wheels double as precision solar timekeepers.",
    sections: [
      "Early maritime lore along the Odisha coast spoke of the Black Pagoda drawing passing wooden ships off course through a massive magnet wedged atop its shikhara. While no archaeomagnetic evidence confirms a floating idol, forged wrought-iron beams and dowel clamps truly were embedded throughout the khondalite masonry.",
      "The temple's twenty-four sandstone wheels preserve an unmistakable astronomical discipline. Each wheel spans nearly three meters with eight major spokes representing three-hour praharas and eight thinner interstitial spokes dividing time down to roughly ninety-minute intervals, with finely beaded rims marking minutes.",
      "Why the great rekha-deul tower collapsed remains tied to a mix of foundation settlement over coastal sand, corroding iron cramps expanding inside salt air, and cyclones battering the Bay of Bengal shoreline."
    ],
    fieldNotes: [
      "Carved khondalite masonry reinforced with massive low-corrosion forge-welded iron beams.",
      "Chariot wheel axles cast shadows calibrated to solar azimuth across seasonal shifts.",
      "Jagamohana assembly hall was filled with sand in the early 1900s to arrest structural buckling."
    ]
  },
  {
    id: "art_04",
    slug: "lonar-crater-hypervelocity-basalt-lake",
    title: "Lonar Crater: The Hypervelocity Basalt Lake in Buldhana",
    subtitle: "Why one of Earth's rare craters excavated directly into volcanic basalt hosts twin ecosystems in a single saline bowl.",
    category: "Natural Anomalies",
    region: "Buldhana, Maharashtra",
    era: "c. 50,000 Years BP",
    author: "Dr. Kavita Gokhale",
    publishedAt: "2026-11-07",
    readTimeMinutes: 5,
    summary:
      "Formed when an extraterrestrial impactor struck Deccan Trap basalt at cosmic speed, Lonar Lake sustains both neutral spring margins and hyper-alkaline waters.",
    sections: [
      "For centuries pilgrims built shrines along the rim of Lonar without knowing an asteroid excavated the 1.8-kilometer basin. Unlike sandy craters elsewhere, Lonar punctured hard flood basalt—giving planetary geologists a rare terrestrial analog for lunar and Martian impact mechanics.",
      "Equally puzzling is the lake's chemistry: waters near freshwater feeder springs remain near-neutral while the central basin maintains high salinity and alkalinity around pH 10.5. During 2020, Haloarchaea blooms abruptly shifted the entire lake crimson within days before settling back into jade green.",
      "Compass anomalies reported along the crater floor correlate with shock-remnant magnetization baked into brecciated basalt blocks during the initial impact thermal spike."
    ],
    fieldNotes: [
      "Shocked plagioclase feldspar (maskelynite) confirmed meteoritic hypervelocity impact origin.",
      "Sustains two non-mixing stratified geochemical zones inside a closed endorheic basin.",
      "Medieval Yadav-era stone temples ring the crater's inner rim and freshwater springs."
    ]
  },
  {
    id: "art_05",
    slug: "hampi-vittala-musical-pillars-granite-resonance",
    title: "Hampi's Vittala Musical Pillars and Granite Acoustic Engineering",
    subtitle: "Exploring how Vijayanagara sculptors tuned solid monolithic granite columns into distinct percussive frequencies.",
    category: "Architecture & Temples",
    region: "Vijayanagara, Karnataka",
    era: "15th–16th Century CE",
    author: "Raghavendra Hegde",
    publishedAt: "2026-11-08",
    readTimeMinutes: 6,
    summary:
      "Inside the Ranga Mantapa of Vittala Temple, slender colonnettes grouped around a central shaft ring with clear pitch variation when gently tapped.",
    sections: [
      "Carved from coarse-grained Bellary granite, the 56 musical colonnettes of Hampi's Vittala complex appear uniform at casual glance. Acoustic measurements show each slender shaft acts like a tuned fixed-end flexural bar whose resonant frequency depends on cross-sectional geometry, length, and mineral density.",
      "Non-destructive ultrasonic testing indicates the columns are completely solid—dispelling persistent myths of hollow internal metal pipes. Instead, masons carefully tapered the flutes and carved decorative lotus collars that subtly alter stiffness and vibrational nodes.",
      "Conservation authorities now prohibit physical tapping to preserve crystal boundaries in the ancient granite, relying instead on laser vibrometry to archive the acoustic signatures of Vijayanagara stonework."
    ],
    fieldNotes: [
      "Monolithic pillars carved from a single granite block alongside flanking main load shafts.",
      "Laser vibrometry maps resonant modes corresponding to classical percussion timbres.",
      "Vijayanagara inscriptions document courtly music performances inside pillared mandapas."
    ]
  },
  {
    id: "art_06",
    slug: "dwarka-submerged-sandstone-walls-arabian-sea",
    title: "Dwarka's Submerged Sandstone Structures Off the Gujarat Coast",
    subtitle: "What marine archaeology at Bet Dwarka reveals about shifting sea levels, ancient anchor stones, and coastal trade.",
    category: "Maritime & Trade",
    region: "Devbhumi Dwarka, Gujarat",
    era: "Late Bronze Age to Early Historic",
    author: "Capt. Vikramjit Chauhan",
    publishedAt: "2026-11-10",
    readTimeMinutes: 7,
    summary:
      "Side-scan sonar and diver surveys along the Gomati mouth uncovered dressed sandstone blocks, triangular stone anchors, and tidal harbour jetties beneath coastal currents.",
    sections: [
      "Marine archaeologists working off modern Dwarka and Bet Dwarka have mapped submerged stone bastions, paved channels, and over a hundred heavy three-holed sandstone anchors resting between three and ten meters below current tide lines.",
      "High-energy Arabian Sea tides and calcareous marine growth make stratigraphic dating difficult. Sediment cores and thermoluminescence tests on excavated pottery place multiple phases of coastal habitation—from Late Harappan shell-bangle workshops to Indo-Roman port activity—along shorelines later drowned by eustatic sea-level rise and tectonic subsidence.",
      "These submerged jetties demonstrate that ancient mariners along the Saurashtra coast built sophisticated stone mooring infrastructure engineered to handle shifting monsoon swells."
    ],
    fieldNotes: [
      "Three-holed triangular anchors match stone maritime typologies found across the Western Indian Ocean.",
      "Submerged dressed sandstone courses align parallel to paleoshoreline river channels.",
      "Chank shell working debris confirms specialized coastal craft exchange since the second millennium BCE."
    ]
  },
  {
    id: "art_07",
    slug: "jatinga-monsoon-mist-avian-phenomenon",
    title: "Jatinga's Monsoon Mist and the Nocturnal Flight Puzzle",
    subtitle: "Ornithological insights into why fog, wind shears, and artificial lights disorient migrating birds on a single Assam ridge.",
    category: "Natural Anomalies",
    region: "Dima Hasao, Assam",
    era: "Observed Since Early 1900s",
    author: "Anindita Baruah",
    publishedAt: "2026-11-11",
    readTimeMinutes: 5,
    summary:
      "On late-monsoon foggy nights between August and October, dozens of local bird species become phototactically drawn toward lights on Jatinga's narrow hill spur.",
    sections: [
      "Long shrouded in sensational folklore, Jatinga's avian phenomenon occurs under strikingly specific meteorological conditions: moonless evenings, dense valley fog, south-to-north wind gusts sweeping through the Barail range saddle, and bright lights perched along the ridge.",
      "Field ornithologists documented that the majority of affected birds are resident or short-distance altitudinal migrants—such as kingfishers, bitterns, and hill partridges—rather than high-altitude transcontinental flocks. Sudden weather drops over wooded ravines push them out of roosts into disorienting mist.",
      "Conservation programs run alongside local village councils have largely eliminated mist-netting and switched streetlights toward shielded fixtures, transforming a mystery into community-led nocturnal wildlife protection."
    ],
    fieldNotes: [
      "Occurs strictly along a 1.5 km ridge corridor during specific late-monsoon wind reversals.",
      "Low-visibility fog alters horizon cues, amplifying phototaxis toward unshielded lamps.",
      "Community awareness drives significantly reduced nocturnal bird mortality over the past decade."
    ]
  },
  {
    id: "art_08",
    slug: "sinauli-copper-chariots-bronze-age-burials",
    title: "Sinauli's Copper-Clad Chariots and Gangetic Plain Burials",
    subtitle: "How agricultural field finds in Baghpat reshaped archaeological timelines of Late Bronze Age craftsmanship.",
    category: "Lost Civilizations",
    region: "Baghpat, Uttar Pradesh",
    era: "c. 2000–1800 BCE",
    author: "Dr. Prateek Sharma",
    publishedAt: "2026-11-13",
    readTimeMinutes: 7,
    summary:
      "Archaeological excavations at Sinauli uncovered wooden coffins inlaid with copper, solid-wheel vehicles, antenna-hilted swords, and steatite beads.",
    sections: [
      "When farmers near Sinauli struck oxidized copper fragments in the Upper Ganga-Yamuna Doab, follow-up trenches revealed a cemetery horizon marked by Ochre Coloured Pottery (OCP) and copper hoard traditions dated via radiocarbon around 1900 BCE.",
      "Among the burials lay three wood-and-copper vehicles featuring solid disk wheels strengthened by radial copper triangles, curved chassis poles, and bronze ornaments. Metallurgists note the high purity and cold-hammered precision of the copper inlays.",
      "Debate continues among scholars regarding whether the vehicles represent equine-drawn war chariots or ceremonial bull-drawn carts, spurring deeper comparative study of Doab metallurgy alongside late Harappan craft networks."
    ],
    fieldNotes: [
      "Wooden leg-supported coffins preserved impressions reinforced with triangular copper plates.",
      "Includes antennae swords, copper helmets, shields, and richly ornamented pottery.",
      "Radiocarbon assays cluster in the transition phase near 2000–1800 BCE."
    ]
  },
  {
    id: "art_09",
    slug: "bakhshali-manuscript-carbon-dating-zero",
    title: "The Bakhshali Manuscript and Carbon Dating the Dot of Zero",
    subtitle: "What birch-bark folios from Gandhara reveal about positional decimal arithmetic and placeholder zero.",
    category: "Manuscripts & Scripts",
    region: "Northwestern Subcontinent (Bodleian Archive)",
    era: "3rd–10th Century CE Folios",
    author: "Neha Chaturvedi",
    publishedAt: "2026-11-15",
    readTimeMinutes: 6,
    summary:
      "Discovered buried in a stone enclosure in 1881, seventy fragile birch-bark leaves contain Sarada-script mathematical rules written across multiple centuries.",
    sections: [
      "Unlike stone temple inscriptions such as Gwalior's Chaturbhuja temple from 876 CE, ancient South Asian mathematical manuscripts rarely survived monsoon humidity. The Bakhshali birch-bark leaves preserved hundreds of worked algebraic problems involving fractions, square-root approximations, and merchant profit ratios.",
      "When researchers performed micro-sample accelerator mass spectrometry (AMS) radiocarbon dating on three distinct leaves, they uncovered a surprise: the birch bark spans three separate eras, stretching from the 3rd–4th century CE up to the 10th century CE.",
      "Across those folios appears the heavy black dot—shunya-bindu—serving as an explicit positional placeholder zero, demonstrating a living mathematical tradition centuries before European positional notation."
    ],
    fieldNotes: [
      "Written in early Sarada script across thin layered Himalayan birch bark (Betula utilis).",
      "AMS radiocarbon dating revealed composite folios assembled over several centuries.",
      "Documents iterative rational approximation algorithms for non-square integers."
    ]
  },
  {
    id: "art_10",
    slug: "lepakshi-hanging-pillar-vijayanagara-joinery",
    title: "Lepakshi's Hanging Pillar and Vijayanagara Seismic Joinery",
    subtitle: "Inspecting the load paths behind the Veerabhadra Temple's corner column that clears the stone floor by millimeters.",
    category: "Architecture & Temples",
    region: "Sri Sathya Sai District, Andhra Pradesh",
    era: "16th Century CE",
    author: "Srinivasulu Reddy",
    publishedAt: "2026-11-16",
    readTimeMinutes: 5,
    summary:
      "Built in the 1530s under Virupanna Nayaka, Veerabhadra Temple's Ardha Mandapa hides an engineering curiosity where a carved granite pillar hovers clear of its plinth.",
    sections: [
      "Visitors slip thin sheets of cloth or paper beneath the famous corner pillar inside Lepakshi's hall, confirming a genuine gap along most of its base. Rather than defying gravity, structural engineers observe the column is suspended from massive interlocked granite roof beams above.",
      "During Vijayanagara mandapa construction, builders notched horizontal stone lintels using mortise-and-tenon joints calibrated to shift dead load onto adjacent multi-pillar bays. Whether the slight uplift resulted from deliberate craftsman bravado or subtle foundation settlement tested by a colonial engineer, the roof grid absorbs the torsion safely.",
      "Similar flexible dry-stone joinery across Deccan temples helped heavy granite pavilions dissipate moderate seismic tremors without brittle mortar cracking."
    ],
    fieldNotes: [
      "Corner edge still bears faint contact stress while three quadrants hang free above the floor slab.",
      "Dry granite corbeling and tongue-in-groove beams redistribute ceiling loads laterally.",
      "Temple ceilings also preserve rare 16th-century mineral-pigment Vijayanagara murals."
    ]
  },
  {
    id: "art_11",
    slug: "rani-ki-vav-subterranean-stepwell-hydraulics",
    title: "Rani ki Vav: Subterranean Stepwell Hydraulics of Patan",
    subtitle: "Reading seven underground levels as both an engineered monsoon reservoir and an inverted sacred monument.",
    category: "Architecture & Temples",
    region: "Patan, Gujarat",
    era: "11th Century CE",
    author: "Komal Parikh",
    publishedAt: "2026-11-18",
    readTimeMinutes: 6,
    summary:
      "Silted over by the Saraswati river for centuries before modern excavation, Patan's Queen's Stepwell drops twenty-seven meters through terraced stone pavilions.",
    sections: [
      "In semi-arid northern Gujarat, surviving dry-season droughts meant chasing falling water tables deep underground without sacrificing structural stability against lateral soil pressure. Solanki engineers stepped Rani ki Vav across seven narrowing terraces braced by pillared cross-galleries.",
      "Each descending pavilion acts simultaneously as shade shelter, ritual gallery, and subterranean retaining buttress. Because open wells collapse under saturated monsoon clay forces, cross-beams lock the opposing masonry walls in continuous horizontal compression.",
      "Nearly five hundred principal sandstone sculptures remained remarkably sharp beneath river silt until Archaeological Survey teams carefully cleared the buried storeys in the mid-20th century."
    ],
    fieldNotes: [
      "Stepped corridor ends in a circular vertical shaft reaching historic Saraswati aquifers.",
      "Layered cross-corridors resist inward earth pressure across seven subterranean storeys.",
      "Features delicate Maru-Gurjara stone filigree preserved by centuries of alluvial silt."
    ]
  },
  {
    id: "art_12",
    slug: "loktak-lake-floating-phumdis-manipur",
    title: "Keibul Lamjao and the Floating Phumdis of Loktak Lake",
    subtitle: "How buoyant mats of woven roots and organic peat formed the world's only floating national park.",
    category: "Natural Anomalies",
    region: "Bishnupur, Manipur",
    era: "Holocene Wetland Ecosystem",
    author: "Dr. Thangjam Singh",
    publishedAt: "2026-11-19",
    readTimeMinutes: 5,
    summary:
      "Thick heterogeneous masses of vegetation, soil, and entangled roots drift across Loktak Lake—thick enough to support bamboo huts and Manipur's brow-antlered Sangai deer.",
    sections: [
      "Known locally as phumdis, these spongy biomass islands vary from a few centimeters to more than two meters thick. Nearly eighty percent of a mature phumdi sits submerged beneath the surface like a biological iceberg, anchoring buoyant grasses above.",
      "Historically, monsoon floods rose and receded, allowing phumdis to touch the lake bed during dry winters so plant roots could draw fresh minerals before floating again with the rains. Modern barrage water-level regulation disrupted that seasonal grounding cycle, thinning natural mats.",
      "Ecologists and local fishing communities now monitor water balance and nutrient runoff closely to keep Keibul Lamjao's floating habitat resilient for the endangered Sangai."
    ],
    fieldNotes: [
      "Biomass mats are composed of decomposing peat, sedges, and dense interlocking root fibers.",
      "Seasonal contact with the lake bed is vital for natural phumdi nutrient regeneration.",
      "Home to traditional circular athaphum fishing enclosures documented by aerial imagery."
    ]
  },
  {
    id: "art_13",
    slug: "kuldhara-abandoned-villages-hydrology-jaisalmer",
    title: "Kuldhara: Stone Masonry, Khadin Farming, and Abandoned Wells",
    subtitle: "Looking past ghost legends at groundwater salinity, khadin bunds, and socio-economic causes behind the Paliwal exodus.",
    category: "Lost Civilizations",
    region: "Jaisalmer, Rajasthan",
    era: "13th–Early 19th Century CE",
    author: "Devika Rathore",
    publishedAt: "2026-11-21",
    readTimeMinutes: 6,
    summary:
      "Walking through Kuldhara's roofless yellow sandstone lanes reveals grid-aligned desert architecture designed by Paliwal agriculturists who mastered arid-zone rainwater harvesting.",
    sections: [
      "Popular lore blames a single night's evacuation on coercive taxation by a local minister, yet geoarchaeological surveys across the 84 deserted Paliwal settlements show a multi-factor picture. These clans transformed hyper-arid Thar plains using khadins—low earthen check-dams capturing ephemeral monsoon sheet wash.",
      "Excavated soil cores and abandoned stepwells point toward gradual aquifer salinization, shifting Kakni river drainage patterns, and recurring late-18th-century droughts alongside political turmoil.",
      "Even in ruin, Kuldhara's dry-fitted sandstone houses preserve deep shady streets, raised thresholds against windblown sand, and recessed wall niches engineered to keep interiors passively cool."
    ],
    fieldNotes: [
      "Orthogonal street layouts channel desert breezes while shielding courtyards from afternoon glare.",
      "Khadin agricultural embankments trapped silt and moisture behind rocky catchment slopes.",
      "Seismic fissures in some masonry walls also align with early 19th-century regional quake records."
    ]
  },
  {
    id: "art_14",
    slug: "brihadeeswarar-interlocking-granite-without-mortar",
    title: "Brihadeeswarar Temple: Lifting 80-Ton Granite Without Mortar",
    subtitle: "How Chola builders engineered a 66-meter hollow vimana out of precision-ground dry masonry.",
    category: "Architecture & Temples",
    region: "Thanjavur, Tamil Nadu",
    era: "1010 CE",
    author: "Sundararajan Iyer",
    publishedAt: "2026-11-22",
    readTimeMinutes: 6,
    summary:
      "Sitting atop Thanjavur's alluvial Kaveri delta—miles from the nearest granite quarry—stands one of medieval Asia's boldest gravity-interlocked stone towers.",
    sections: [
      "Because Thanjavur sits on fertile river alluvium, every block of pink-grey gneiss in Rajaraja Chola's temple had to be hauled from quarries roughly fifty kilometers away. Even more remarkable is the absence of lime mortar between primary structural blocks.",
      "Instead, Chola engineers used tongue-and-groove jigsaw locks, stepped corbeling that leaves the upper shikhara core hollow rather than solid, and counterbalanced stone wedges that tighten under gravity.",
      "How the monumental octagonal shikhara cap stones reached over sixty meters remains a triumph of logistics: long inclined earthen embankments allowed teams of elephants and wooden rollers to edge massive stones upward degree by degree."
    ],
    fieldNotes: [
      "Dry-joint granite masonry eliminates mortar deterioration in humid tropical climates.",
      "Hollow stepped corbelled interior dramatically reduces upper tower dead weight.",
      "Outer plinth walls carry extensive Tamil inscriptions functioning as an audited royal archive."
    ]
  },
  {
    id: "art_15",
    slug: "iron-pillar-of-mehrauli-phosphorus-metallurgy",
    title: "The Iron Pillar of Mehrauli: Metallurgy Ahead of Its Century",
    subtitle: "Examining the crystalline protective film that shielded a 1,600-year-old forged iron shaft from Delhi monsoons.",
    category: "Manuscripts & Scripts",
    region: "Mehrauli, New Delhi",
    era: "4th–5th Century CE",
    author: "Dr. Ashwin Kulkarni",
    publishedAt: "2026-11-24",
    readTimeMinutes: 5,
    summary:
      "Standing over seven meters tall and weighing six metric tons, the Gupta-era Gupta-Brahmi inscribed pillar resists progressive rust through forge-welded phosphorus chemistry.",
    sections: [
      "Rather than a single mysterious alloy, metallurgical microscopy shows the Mehrauli pillar was built by hammer-forging hundreds of small heated wrought-iron blooms together—observable from subtle circumferential hammer marks along the shaft.",
      "Modern Indian archaeometallurgists identified why corrosion stays negligible: charcoal-smelted ores with zero lime flux left roughly 0.25% phosphorus distributed through the iron along with unreduced slag inclusions.",
      "In alternating wet and dry seasons, that phosphorus catalyzes a dense, insoluble, amorphous crystalline layer of misawite (iron hydrogen phosphate hydrate) that seals microscopic cracks like natural ceramic armor."
    ],
    fieldNotes: [
      "Six-line Sanskrit inscription in Gupta Brahmi honors a ruler named Chandra.",
      "Protective passive film stabilizes within decades of outdoor atmospheric exposure.",
      "Demonstrates sophisticated bloomery temperature and slag-inclusion control in ancient India."
    ]
  },
  {
    id: "art_16",
    slug: "bhimbetka-rock-shelters-mineral-pigments",
    title: "Bhimbetka Rock Shelters: Thirty Millennia of Mineral Pigments",
    subtitle: "How natural hematite, manganese, and quartzite overhangs preserved South Asia's longest continuous art archive.",
    category: "Lost Civilizations",
    region: "Raisen District, Madhya Pradesh",
    era: "Paleolithic to Historic",
    author: "Ananya Chatterjee",
    publishedAt: "2026-11-25",
    readTimeMinutes: 6,
    summary:
      "Across more than seven hundred Vindhyan sandstone shelters, overlapping white kaolin and red ochre layers capture shifting fauna, tools, and human rituals across ages.",
    sections: [
      "When archaeologist V.S. Wakankar spotted sandstone crags rising above the Narmada basin from a passing train window in 1957, few imagined the hills concealed rock paintings spanning Mesolithic hunts up through early historic processions.",
      "Micro-spectroscopy of pigment flakes reveals binders derived from plant resins and mineral iron oxides (hematite for crimson, manganese oxide for charcoal blacks, calcined lime for chalky whites) reacting gently with silica in the quartzite ceiling to resist monsoon wash.",
      "Because later artists painted directly atop faint prehistoric silhouettes, Bhimbetka offers a vertical visual stratigraphy of shifting wildlife—from vanished gaur and rhinoceros scenes to domesticated riders."
    ],
    fieldNotes: [
      "Over 400 painted shelters distributed across sculpted Vindhyan quartzite ridges.",
      "Mineral pigments chemically bonded with silica skins in sheltered rock recesses.",
      "Excavated Acheulian stone tools on shelter floors predate the oldest visible paintings."
    ]
  },
  {
    id: "art_17",
    slug: "muziris-kerala-lost-indo-roman-port",
    title: "Muziris: Tracing Kerala's Lost Port Through Pattanam Trenches",
    subtitle: "Rediscovering black pepper routes, Roman amphorae, and teak-hulled riverboats along the Periyar delta.",
    category: "Maritime & Trade",
    region: "Ernakulam District, Kerala",
    era: "1st Century BCE – 5th Century CE",
    author: "Fathima Latheef",
    publishedAt: "2026-11-27",
    readTimeMinutes: 6,
    summary:
      "Mentioned in Sangam poetry and the Periplus of the Erythraean Sea, Muziris vanished from maps after massive 14th-century river shifts—until Pattanam revealed its wharf.",
    sections: [
      "For centuries, classical references described Roman merchant vessels sailing across monsoon winds to Muziris in exchange for black pepper, pearls, and fine steel. Yet urban expansion along the Malabar coast left no obvious port ruins standing.",
      "Everything changed when excavations at Pattanam uncovered a waterlogged wooden canoe carved from a single Anjili trunk alongside turquoise Mesopotamian jars, Roman terra sigillata sherds, and brick wharf bollards buried beneath paddy soil.",
      "Geo-archaeologists confirm the catastrophic Periyar flood of 1341 CE silted old river channels and opened Kochi's modern harbor, sealing ancient Muziris beneath protective anaerobic clay."
    ],
    fieldNotes: [
      "Excavated brick wharf foundations align with a paleochannel tributary of the Periyar.",
      "Glass bead workshops show simultaneous Mediterranean, Red Sea, and East Asian connections.",
      "Organic botanical remains preserve charred black peppercorn seeds from early historic strata."
    ]
  },
  {
    id: "art_18",
    slug: "roopkund-high-altitude-skeleton-lake-dna",
    title: "Roopkund's High-Altitude Lake and Ancient DNA Revelations",
    subtitle: "How genomic sequencing uncovered separate travelers arriving at a Himalayan glacial tarn centuries apart.",
    category: "Natural Anomalies",
    region: "Chamoli, Uttarakhand",
    era: "c. 800 CE & c. 1800 CE",
    author: "Dr. Siddharth Rawat",
    publishedAt: "2026-11-29",
    readTimeMinutes: 7,
    summary:
      "Resting at 5,029 meters below Trisul peak, Roopkund reveals human remains every summer thaw—yet paleogenomics proved they did not perish in one single disaster.",
    sections: [
      "For decades after forest rangers stumbled upon skeletal remains ring-fencing Roopkund in 1942, folk songs about a cursed royal procession or lost army trapped in hailstorms dominated explanations.",
      "A landmark 2019 ancient DNA and radiocarbon study stunned historians: skeletal samples clustered into completely distinct genetic ancestries separated by nearly a thousand years. One large South Asian cohort dates around 7th–10th centuries CE; another group matching eastern Mediterranean ancestry arrived around the 18th–19th centuries.",
      "Why unrelated travelers repeatedly reached this remote glacial bowl along the Nanda Devi Raj Jat trail—and succumbed to sudden high-altitude storms—remains one of Himalayan archaeology's most intriguing open puzzles."
    ],
    fieldNotes: [
      "Sub-zero glacial conditions preserved wooden artifacts, bamboo staves, and leather slippers.",
      "Distinct radiocarbon pulses negate any single-event catastrophe hypothesis.",
      "Cranial trauma marks on several individuals align with severe hailstone impact hypotheses."
    ]
  },
  {
    id: "art_19",
    slug: "jantar-mantar-jaipur-stone-astronomy-instruments",
    title: "Jantar Mantar: Jaipur's Monumental Stone Astronomy Instruments",
    subtitle: "Why Sawai Jai Singh II scaled brass astrolabes into twenty-seven-meter marble and masonry sundials.",
    category: "Astronomical Heritage",
    region: "Jaipur, Rajasthan",
    era: "1728–1734 CE",
    author: "Vikramaditya Rathore",
    publishedAt: "2026-12-01",
    readTimeMinutes: 6,
    summary:
      "Built after handheld brass astrolabes proved prone to gear backlash and thermal warp, Jaipur's Brihat Samrat Yantra tracks local solar time to two-second resolution.",
    sections: [
      "Handheld brass instruments of the early 18th century suffered from worn axles and cramped degree scales where minor engraving errors skewed eclipse predictions. Sawai Jai Singh II realized enlarging the instrument fixed angular resolution directly in architecture.",
      "The centerpiece Samrat Yantra rises twenty-seven meters at an exact 27-degree inclination aligned with Jaipur's latitude toward Polaris. Along its sweeping marble quadrants, the sharp shadow edge sweeps nearly four meters every hour—making individual seconds visually readable.",
      "Nineteen interconnected yantras translate between equatorial, ecliptic, and horizon coordinate frames without lenses, blending Sanskrit Siddhanta astronomy, Islamic Zij tables, and European logarithmic tables."
    ],
    fieldNotes: [
      "Samrat Yantra gnomon matches local terrestrial latitude within fractions of an arcminute.",
      "Jai Prakash Yantra uses recessed hemispherical bowls mapped with mirrored celestial grids.",
      "Still calibrated annually during Guru Purnima shadow observations."
    ]
  },
  {
    id: "art_20",
    slug: "multimodal-ai-agents-epigraphy-palm-leaf-manuscripts",
    title: "Multimodal AI Agents for Fragile Epigraphy and Palm-Leaf Archives",
    subtitle: "Building human-verified transcription pipelines across Grantha, Modi, and weathered stone inscriptions.",
    category: "Manuscripts & Scripts",
    region: "Pan-India Digital Archives",
    era: "Contemporary Research",
    author: "Indian Mystery Editorial Desk",
    publishedAt: "2026-12-03",
    readTimeMinutes: 6,
    summary:
      "Millions of palm-leaf pothis and temple wall inscriptions sit unindexed in regional collections; structured multi-agent AI tools now assist scholars without inventing missing glyphs.",
    sections: [
      "Unlike modern printed books, weathered granite inscriptions and soot-darkened palm-leaf manuscripts break conventional OCR immediately. Ligatures shift regionally, scribal abbreviations drop vowel markers, and insect damage splits stanzas mid-word.",
      "Promising architectures built by Indian Mystery cohort engineers separate visual glyph detection from philological reasoning: first, contrast-normalized line segmenters isolate candidate characters; next, citation-bound lexicon tools propose candidate readings with explicit confidence intervals rather than silently guessing blurred lines.",
      "Crucially, every uncertain damaged character stays highlighted for epigraphists to adjudicate—turning AI from an opaque black box into a fast indexing assistant for India's historical mysteries."
    ],
    fieldNotes: [
      "Reflectance Transformation Imaging (RTI) illuminates faint chiseling under raking light.",
      "Separates character segmentation uncertainty from Sanskrit/Tamil/Prakrit dictionary lookup.",
      "Preserves open provenance logs so historians can audit every machine-suggested reading."
    ]
  }
];
