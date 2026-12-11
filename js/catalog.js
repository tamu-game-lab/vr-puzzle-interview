/**
 * Participant Preference Interview — v2.0 Unified Catalog
 *
 * - 109 visually audited, authentic FREE downloadable 3D models (Poly Haven CC0 + Sketchfab CC)
 * - 32 high-contrast 3D Reading Banner / Plaque presets for Section 2 (Texas teams, colleges, clubs, brands, flags)
 * - ONE consistent UX pattern across all 18 verbatim Appendix A1 questions:
 *     flat visual decks of 3 cards + "Not here →" (= always 4 big tiles on screen!)
 */

import { CATALOG_3D } from "./catalog-3d-data.js";

export const PROTOCOL_META = {
  version: "0.9.1",
  formName: "Participant Preference Interview (Appendix A1)",
  introScript:
    "\"Thank you for meeting with me today. We are going to make a puzzle that you will play in a virtual reality headset, and we want it to be about things you enjoy and care about. I will ask you about your favorite foods, places, hobbies, and symbols that mean something to you, like a team logo. You can skip any question, and we can take a break whenever you like. Do you have any questions before we begin?\"",
  bgIntroScript:
    "\"These questions help us understand your puzzle experience and prepare objects you would like to use. You can skip a question, take a break or stop. There are no right or wrong answers to these preference questions.\"",
  p01Text: "Of the things we discussed, which two or three would you most like us to turn into a puzzle?"
};

export function buildFabSearchUrl(query) {
  return `https://www.fab.com/search?q=${encodeURIComponent(query)}&listing_types=3d-model&asset_formats=fbx&asset_formats=glb&asset_formats=converted-files&styles=realistic`;
}

export function buildSketchfabSearchUrl(query) {
  return `https://sketchfab.com/search?q=${encodeURIComponent(query)}&type=models&features=downloadable&sort_by=-likeCount`;
}

export function buildPolyHavenSearchUrl(query) {
  return `https://polyhaven.com/models?s=${encodeURIComponent(query)}`;
}

export function buildNanoBananaPrompt(label, extraDetails = "") {
  const detail = extraDetails ? ` Details: ${extraDetails}.` : "";
  return `Photorealistic 3D turntable reference render of a single chunky, recognizable ${label} on a plain neutral background, even soft daylight, clean closed silhouette suitable for 3D reconstruction (Image-to-3D / VR puzzle slicing), high-detail PBR materials, no text.${detail}`;
}

const SFX_BY_TYPE = {
  edible_dish: "food",
  edible_dessert: "oven",
  vessel_drink: "drink",
  sports_equipment: "sports",
  reading_banner_plaque: "emblem",
  emblem_symbol: "emblem",
  musical_instrument: "object",
  everyday_object: "object",
  keepsake_jewelry: "object",
  vehicle: "vehicle",
  animal_pet: "nature",
  animal_wildlife: "nature",
  botanical: "nature",
  landscape_diorama: "nature",
  architecture_landmark: "place",
  architecture_place: "place"
};

/**
 * 1. Hydrate all 109 audited real 3D models from auto-generated CATALOG_3D.
 */
export const ITEMS = {};
for (const [id, entry] of Object.entries(CATALOG_3D.items || {})) {
  const m = entry.meta;
  const d = entry.model3d;
  ITEMS[id] = {
    id,
    kind: "model3d",
    label: entry.label,
    image: d.thumbnailLocal || d.studioFallbackImage,
    fallbackImage: d.studioFallbackImage,
    sfx: SFX_BY_TYPE[m.object_type] || "object",
    status: d.status,
    bestPlatform: d.platform,
    assetUid: d.uid || "",
    assetTitle: d.title || entry.label,
    assetAuthor: d.author || "",
    assetLicense: d.license || "",
    faceCount: d.faceCount || null,
    assetUrl: d.assetUrl || buildSketchfabSearchUrl(entry.label),
    embedUrl: d.embedUrl || "",
    fabUrl: buildFabSearchUrl(entry.label),
    sketchfabUrl: d.platform.includes("Sketchfab") && d.assetUrl ? d.assetUrl : buildSketchfabSearchUrl(entry.label),
    polyHavenUrl: d.platform.includes("Poly Haven") && d.assetUrl ? d.assetUrl : buildPolyHavenSearchUrl(entry.label),
    nanoBananaPrompt: buildNanoBananaPrompt(entry.label),
    meta: {
      domain: m.domain,
      category: m.category,
      subcategory: m.subcategory,
      object_type: m.object_type,
      puzzle_complexity: m.puzzle_complexity,
      keywords: [...new Set([...(m.word_tags || []), ...(m.source_tags || []).slice(0, 6)])],
      visual_attributes: []
    }
  };
}

/**
 * 2. Crisp 3D Reading Banner / Wooden Plaque Presets (Section 2 & Food Spots).
 * In Unity VR, these map cleanly to a single beveled 3D Reading Plaque prefab with bold text + icon texture!
 */
function banner(id, label, { bg, accent, text = "#FFFFFF", icon, subtitle = "", domain, category, subcategory, sfx = "emblem", tags = [] }) {
  ITEMS[id] = {
    id,
    kind: "banner",
    label,
    banner: { bg, accent, text, icon, subtitle },
    image: "",
    fallbackImage: "",
    sfx,
    status: "banner_plaque",
    bestPlatform: "Unity 3D Reading Banner Plaque",
    assetUid: `plaque_${id}`,
    assetTitle: `3D Reading Banner: ${label}`,
    assetAuthor: "Study Plaque Template",
    assetLicense: "Internal Study Asset",
    faceCount: null,
    assetUrl: "",
    embedUrl: "",
    fabUrl: buildFabSearchUrl(label),
    sketchfabUrl: buildSketchfabSearchUrl(label),
    polyHavenUrl: buildPolyHavenSearchUrl(label),
    nanoBananaPrompt: `Chunky beveled 3D wooden-and-enamel wall plaque reading "${label}" in large high-contrast lettering with a crisp ${icon} emblem, color palette ${bg} and ${accent}, clean solid silhouette for VR 3D puzzle slicing.`,
    meta: {
      domain,
      category,
      subcategory,
      object_type: "reading_banner_plaque",
      puzzle_complexity: "simple",
      keywords: [...new Set([label.toLowerCase(), "banner", "plaque", "reading", ...tags])],
      visual_attributes: [`banner_bg:${bg}`, `banner_accent:${accent}`]
    }
  };
}

// Q5 — Favorite Restaurant / Classic Food Spot Banners
banner("spot_diner", "Classic Diner", { bg: "#8F221B", accent: "#F2C14E", icon: "🍔", subtitle: "Burgers & Shakes", domain: "Food & Drink", category: "Restaurants & Brands", subcategory: "Food Spots", sfx: "food", tags: ["diner", "restaurant", "burgers"] });
banner("spot_bbq", "BBQ Smokehouse", { bg: "#5A2A14", accent: "#E8A438", icon: "🔥", subtitle: "Texas Barbecue", domain: "Food & Drink", category: "Restaurants & Brands", subcategory: "Food Spots", sfx: "food", tags: ["bbq", "smokehouse", "texas", "restaurant"] });
banner("spot_bakery", "Bakery & Café", { bg: "#6E4325", accent: "#F8DFB0", icon: "🥐", subtitle: "Coffee & Pastries", domain: "Food & Drink", category: "Restaurants & Brands", subcategory: "Food Spots", sfx: "oven", tags: ["bakery", "cafe", "coffee", "pastries"] });
banner("spot_texmex", "Tex-Mex Grill", { bg: "#1E5C3A", accent: "#F4B43A", icon: "🌮", subtitle: "Tacos & Enchiladas", domain: "Food & Drink", category: "Restaurants & Brands", subcategory: "Food Spots", sfx: "food", tags: ["tex-mex", "mexican", "restaurant"] });
banner("spot_steakhouse", "Steakhouse", { bg: "#3B1E14", accent: "#D9951E", icon: "🥩", subtitle: "Steaks & Grill", domain: "Food & Drink", category: "Restaurants & Brands", subcategory: "Food Spots", sfx: "food", tags: ["steakhouse", "steak", "restaurant"] });
banner("spot_icecream", "Ice Cream Shop", { bg: "#2B5B84", accent: "#FFD6E0", icon: "🍦", subtitle: "Cones & Sundaes", domain: "Food & Drink", category: "Restaurants & Brands", subcategory: "Food Spots", sfx: "oven", tags: ["ice cream", "parlor", "blue bell"] });

// Q6 — Texas Sports Team 3D Reading Banners (paired with 9 real 3D sports models!)
banner("team_cowboys", "Dallas Cowboys", { bg: "#041E42", accent: "#B0B7BC", icon: "★", subtitle: "Football", domain: "Logos & Symbols", category: "Sports", subcategory: "Football Teams", sfx: "sports", tags: ["cowboys", "dallas", "nfl", "football"] });
banner("team_texans", "Houston Texans", { bg: "#03202F", accent: "#A71930", icon: "★", subtitle: "Football", domain: "Logos & Symbols", category: "Sports", subcategory: "Football Teams", sfx: "sports", tags: ["texans", "houston", "nfl", "football"] });
banner("team_astros", "Houston Astros", { bg: "#002D62", accent: "#EB6E1F", icon: "⚾", subtitle: "Baseball", domain: "Logos & Symbols", category: "Sports", subcategory: "Baseball Teams", sfx: "sports", tags: ["astros", "houston", "mlb", "baseball"] });
banner("team_rangers", "Texas Rangers", { bg: "#003278", accent: "#C0111F", icon: "⚾", subtitle: "Baseball", domain: "Logos & Symbols", category: "Sports", subcategory: "Baseball Teams", sfx: "sports", tags: ["rangers", "texas", "mlb", "baseball"] });
banner("team_spurs", "San Antonio Spurs", { bg: "#1B1E21", accent: "#C4CED4", icon: "🏀", subtitle: "Basketball", domain: "Logos & Symbols", category: "Sports", subcategory: "Basketball Teams", sfx: "sports", tags: ["spurs", "san antonio", "nba", "basketball"] });
banner("team_mavs", "Dallas Mavericks", { bg: "#00538C", accent: "#B8C4CA", icon: "🏀", subtitle: "Basketball", domain: "Logos & Symbols", category: "Sports", subcategory: "Basketball Teams", sfx: "sports", tags: ["mavericks", "dallas", "nba", "basketball"] });
banner("team_rockets", "Houston Rockets", { bg: "#CE1141", accent: "#F2C94C", icon: "🏀", subtitle: "Basketball", domain: "Logos & Symbols", category: "Sports", subcategory: "Basketball Teams", sfx: "sports", tags: ["rockets", "houston", "nba", "basketball"] });

// Q7 — School, College & University 3D Reading Banners
banner("school_tamu", "Texas A&M", { bg: "#500000", accent: "#F4E8D1", icon: "🏛", subtitle: "Aggies", domain: "Logos & Symbols", category: "School & College", subcategory: "Texas Universities", sfx: "emblem", tags: ["texas a&m", "tamu", "aggies", "college station"] });
banner("school_ut", "UT Austin", { bg: "#BF5700", accent: "#FFFFFF", icon: "🏛", subtitle: "Longhorns", domain: "Logos & Symbols", category: "School & College", subcategory: "Texas Universities", sfx: "emblem", tags: ["ut", "texas", "longhorns", "austin"] });
banner("school_baylor", "Baylor", { bg: "#154734", accent: "#FFB81C", icon: "🏛", subtitle: "Bears", domain: "Logos & Symbols", category: "School & College", subcategory: "Texas Universities", sfx: "emblem", tags: ["baylor", "bears", "waco"] });
banner("school_ttu", "Texas Tech", { bg: "#CC0000", accent: "#1A1A1A", icon: "🏛", subtitle: "Red Raiders", domain: "Logos & Symbols", category: "School & College", subcategory: "Texas Universities", sfx: "emblem", tags: ["texas tech", "red raiders", "lubbock"] });
banner("school_uh", "Univ. of Houston", { bg: "#C8102E", accent: "#FFFFFF", icon: "🏛", subtitle: "Cougars", domain: "Logos & Symbols", category: "School & College", subcategory: "Texas Universities", sfx: "emblem", tags: ["houston", "cougars", "uh"] });
banner("school_tcu", "TCU", { bg: "#4D1979", accent: "#E8E2F0", icon: "🏛", subtitle: "Horned Frogs", domain: "Logos & Symbols", category: "School & College", subcategory: "Texas Universities", sfx: "emblem", tags: ["tcu", "horned frogs", "fort worth"] });
banner("school_lsu", "LSU", { bg: "#461D7C", accent: "#FDD023", icon: "🏛", subtitle: "Tigers", domain: "Logos & Symbols", category: "School & College", subcategory: "Regional Universities", sfx: "emblem", tags: ["lsu", "tigers", "louisiana"] });
banner("school_high", "Hometown High School", { bg: "#2B4A3C", accent: "#F2B13A", icon: "🎓", subtitle: "Alma Mater", domain: "Logos & Symbols", category: "School & College", subcategory: "High School", sfx: "emblem", tags: ["high school", "alma mater", "graduation"] });

// Q8 — Workplace, Club, Veterans & Community 3D Emblem Plaques
banner("org_veterans", "U.S. Veterans", { bg: "#1B365D", accent: "#D4AF37", icon: "🎖", subtitle: "Military Service", domain: "Logos & Symbols", category: "Organizations", subcategory: "Veterans & Military", sfx: "emblem", tags: ["veterans", "military", "army", "navy", "air force", "marines"] });
banner("org_church", "Church & Faith", { bg: "#3F4E63", accent: "#F2D184", icon: "⛪", subtitle: "Faith Community", domain: "Logos & Symbols", category: "Organizations", subcategory: "Faith Group", sfx: "emblem", tags: ["church", "faith", "chapel", "community"] });
banner("org_civic", "Civic & Service Club", { bg: "#17457B", accent: "#F7A81B", icon: "🤝", subtitle: "Rotary · Lions · Elks", domain: "Logos & Symbols", category: "Organizations", subcategory: "Civic Club", sfx: "emblem", tags: ["rotary", "lions", "elks", "civic club", "service"] });
banner("org_workplace", "Former Workplace", { bg: "#4A3423", accent: "#E2B55A", icon: "🛠", subtitle: "Career & Trade", domain: "Logos & Symbols", category: "Organizations", subcategory: "Workplace", sfx: "emblem", tags: ["workplace", "employer", "career", "trade", "company"] });
banner("org_ranch", "Farm & Ranch Club", { bg: "#3C5A2B", accent: "#E8C06A", icon: "🌾", subtitle: "4-H · FFA · Ranch", domain: "Logos & Symbols", category: "Organizations", subcategory: "Agriculture", sfx: "emblem", tags: ["farm", "ranch", "ffa", "4-h", "agriculture"] });
banner("org_hobby", "Hobby & Garden Club", { bg: "#5B3E5E", accent: "#F6D7A7", icon: "🌼", subtitle: "Local Group", domain: "Logos & Symbols", category: "Organizations", subcategory: "Community Club", sfx: "emblem", tags: ["garden club", "hobby", "quilting", "book club"] });

// Q9 — Classic Brand Sign Plaques (paired with real 3D cars/tractors/cameras/soda!)
banner("brand_heb", "Favorite Grocery", { bg: "#C8102E", accent: "#FFFFFF", icon: "🛒", subtitle: "H-E-B · Local Market", domain: "Logos & Symbols", category: "Brands & Products", subcategory: "Stores", sfx: "emblem", tags: ["heb", "grocery", "store", "market"] });
banner("brand_cereal", "Classic Breakfast Box", { bg: "#B85C14", accent: "#FFF0C2", icon: "🥣", subtitle: "Favorite Cereal", domain: "Logos & Symbols", category: "Brands & Products", subcategory: "Pantry Brands", sfx: "emblem", tags: ["cereal", "breakfast", "brand", "pantry"] });

// Q10 — Flag & State Symbol 3D Plaques (paired with real 3D American Flag, Eagle, Cowboy Hat/Boot, Bluebonnet!)
banner("flag_texas", "Texas Lone Star", { bg: "#002868", accent: "#BF0A30", icon: "★", subtitle: "State Flag Plaque", domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "State Symbols", sfx: "emblem", tags: ["texas", "texas flag", "lone star", "state symbol"] });
banner("flag_hometown", "Hometown Seal", { bg: "#3A4F41", accent: "#F2C14E", icon: "📍", subtitle: "City or State Crest", domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "Hometown", sfx: "emblem", tags: ["hometown", "city", "county", "state"] });
banner("flag_heritage", "Home-Country Flag", { bg: "#2E4057", accent: "#F2B13A", icon: "🌍", subtitle: "Family Heritage", domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "Heritage", sfx: "emblem", tags: ["heritage", "country flag", "homeland"] });

/**
 * Optional Section B (Brief Background — PDF p. 2).
 * Off by default; toggleable via the top-right "+ Pre-Content" pill on Setup OR `?include_bg=1`.
 */
export const BACKGROUND_QUESTIONS = [
  {
    id: "B-01",
    sectionNum: 0,
    sectionTitle: "Brief Background",
    text: "How often do you do puzzles, such as jigsaw puzzles, building puzzles or puzzle games?",
    probe: "Proposed background question (Section B). No score calculated.",
    sfx: "object",
    kind: "choice_single",
    options: [
      { id: "never", label: "Never" },
      { id: "less_monthly", label: "Less than monthly" },
      { id: "monthly", label: "Monthly" },
      { id: "weekly", label: "Weekly" },
      { id: "daily", label: "Daily or almost daily" },
      { id: "prefer_not", label: "Prefer not to answer" }
    ]
  },
  {
    id: "B-02",
    sectionNum: 0,
    sectionTitle: "Brief Background",
    text: "Which hand do you usually prefer for picking up and turning objects?",
    probe: "Proposed background question (Section B).",
    sfx: "object",
    kind: "choice_single",
    options: [
      { id: "left", label: "Left hand" },
      { id: "right", label: "Right hand" },
      { id: "either", label: "Either or both" },
      { id: "prefer_not", label: "Prefer not to answer" }
    ]
  },
  {
    id: "B-03",
    sectionNum: 0,
    sectionTitle: "Brief Background",
    text: "What kinds of puzzles have you tried before, if any?",
    probe: "Record written or interviewer-entered answer (jigsaw, crosswords, wooden puzzles, etc.).",
    sfx: "object",
    kind: "choice_multi",
    options: [
      { id: "jigsaw", label: "Jigsaw puzzles" },
      { id: "word_number", label: "Word or number" },
      { id: "building_3d", label: "3D or wooden" },
      { id: "none_yet", label: "None before" }
    ]
  }
];

/**
 * Verbatim Appendix A1 — All 18 Questions in ONE unified flat-deck pattern!
 * Every screen renders strictly 3 authentic items/banners + 1 "Not here →" (or "Something else" on final page).
 * `targetPicks: 2` activates dual Pick 1-or-2 feedback (upfront pill + gentle second-pick nudge after 1 pick).
 */
export const PREFERENCE_QUESTIONS = [
  // ==================== SECTION 1: FAVORITE FOODS AND DRINKS ====================
  {
    id: "Q1",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "What are some of your favorite foods or meals?",
    probe: "What does it look like? What colors? Who made it?",
    sfx: "food",
    targetPicks: 2,
    items: [
      "cheeseburger", "pizza", "steak_bbq",
      "bbq_ribs", "fried_chicken", "tacos",
      "roast_turkey", "tamales", "pancakes",
      "ramen", "sushi_plate", "sub_sandwich",
      "croissant", "fresh_apple", "bananas"
    ]
  },
  {
    id: "Q2",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "Do you have a favorite dessert, snack, or treat?",
    probe: "Pie, cookies, ice cream, candy; a flavor or topping.",
    sfx: "oven",
    targetPicks: 2,
    items: [
      "apple_pie", "ice_cream_cone", "cookies",
      "strawberry_cake", "pumpkin_pie", "glazed_donuts",
      "cheesecake", "carrot_cake", "croissant"
    ]
  },
  {
    id: "Q3",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "What do you like to drink?",
    probe: "Coffee, tea, sweet tea, soda, lemonade; a favorite mug or cup.",
    sfx: "drink",
    targetPicks: 2,
    items: [
      "coffee_mug", "iced_tea_lemonade", "tea_set",
      "classic_soda", "teapot", "vintage_kettle"
    ]
  },
  {
    id: "Q4",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "Is there a dish connected to your family, a holiday, or a tradition?",
    probe: "Thanksgiving turkey, birthday cake, tamales at Christmas, a family recipe.",
    sfx: "food",
    targetPicks: 1,
    items: [
      "roast_turkey", "tamales", "pumpkin_pie",
      "strawberry_cake", "apple_pie", "bbq_ribs",
      "fried_chicken", "cookies", "tea_set"
    ]
  },
  {
    id: "Q5",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "Is there a restaurant, food brand, or product you especially love?",
    probe: "Favorite diner, bakery, coffee shop, barbecue spot, or classic food brand.",
    sfx: "food",
    targetPicks: 1,
    items: [
      "spot_diner", "spot_bbq", "spot_bakery",
      "spot_texmex", "spot_steakhouse", "spot_icecream"
    ]
  },

  // ==================== SECTION 2: LOGOS, SYMBOLS, AND EMBLEMS ====================
  {
    id: "Q6",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Do you have a favorite sports team?",
    probe: "Which team? Team colors, mascot, or a game you remember. (Football, Baseball, Basketball, Soccer, Other)",
    sfx: "sports",
    targetPicks: 2,
    items: [
      "football_helmet", "baseball", "basketball",
      "team_cowboys", "team_astros", "team_spurs",
      "team_texans", "team_rangers", "team_mavs",
      "soccer_ball", "golf_ball", "tennis_racket",
      "american_football", "bowling_ball", "gold_trophy",
      "team_rockets"
    ]
  },
  {
    id: "Q7",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Is there a school, college, or university you feel connected to?",
    probe: "As a student, parent, fan, or employee. School colors, mascot, or a building on campus.",
    sfx: "emblem",
    targetPicks: 1,
    items: [
      "school_tamu", "school_ut", "school_baylor",
      "school_ttu", "school_uh", "school_tcu",
      "school_lsu", "school_high"
    ]
  },
  {
    id: "Q8",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Is there a company, workplace, club, or community organization whose logo or symbol means something to you?",
    probe: "A former employer, civic club, veterans' group, or community or faith organization.",
    sfx: "emblem",
    targetPicks: 1,
    items: [
      "org_veterans", "org_church", "org_civic",
      "org_workplace", "org_ranch", "org_hobby"
    ]
  },
  {
    id: "Q9",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Are there any brands or products you have always liked?",
    probe: "A car brand, tractor, soda, cereal box, or store.",
    sfx: "emblem",
    targetPicks: 1,
    items: [
      "pickup_truck", "vintage_tractor", "classic_soda",
      "brand_heb", "brand_cereal", "vintage_camera",
      "classic_mustang", "classic_chevy", "sewing_machine"
    ]
  },
  {
    id: "Q10",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Are there flags, state symbols, or other emblems you would like to include?",
    probe: "Texas flag, bluebonnet, a hometown or home-country symbol.",
    sfx: "emblem",
    targetPicks: 2,
    items: [
      "flag_texas", "american_flag", "bluebonnet",
      "bald_eagle", "cowboy_hat", "cowboy_boot",
      "flag_hometown", "flag_heritage"
    ]
  },

  // ==================== SECTION 3: MEANINGFUL OBJECTS ====================
  {
    id: "Q11",
    sectionNum: 3,
    sectionTitle: "Meaningful Objects",
    text: "What objects have been important to you over the years?",
    probe: "A musical instrument, tools, sewing machine, camera, fishing rod, jewelry, keepsakes.",
    sfx: "object",
    targetPicks: 2,
    items: [
      "acoustic_guitar", "vintage_camera", "sewing_machine",
      "fishing_rod", "pocket_watch", "grand_piano",
      "alarm_clock", "vintage_radio", "chess_set",
      "violin", "record_player", "typewriter",
      "mantel_clock", "binoculars", "oil_lantern",
      "classic_books", "ceramic_vase", "rocking_chair",
      "ukulele", "brass_trumpet"
    ]
  },
  {
    id: "Q12",
    sectionNum: 3,
    sectionTitle: "Meaningful Objects",
    text: "Is there a car, truck, motorcycle, or other vehicle you remember fondly?",
    probe: "Make, model, year, color; who drove it; where you went.",
    sfx: "vehicle",
    targetPicks: 2,
    items: [
      "pickup_truck", "classic_mustang", "classic_chevy",
      "classic_car", "classic_motorcycle", "vintage_tractor",
      "steam_train", "prop_plane"
    ]
  },

  // ==================== SECTION 4: ANIMALS AND NATURE ====================
  {
    id: "Q13",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "Have you had any pets? Tell me about them.",
    probe: "Type of animal, breed, color, size. A name is optional.",
    sfx: "nature",
    targetPicks: 2,
    items: [
      "golden_retriever", "sleeping_cat", "labrador",
      "german_shepherd", "tabby_cat", "parrot",
      "koi_fish", "horse"
    ]
  },
  {
    id: "Q14",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "What are your favorite animals or birds?",
    probe: "Ask about favorite colors, birdsong, or animals they love seeing.",
    sfx: "nature",
    targetPicks: 2,
    items: [
      "cardinal_bird", "horse", "deer",
      "bald_eagle", "mallard_duck", "sea_turtle",
      "butterfly", "parrot", "golden_retriever"
    ]
  },
  {
    id: "Q15",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "What flowers, plants, or trees do you enjoy?",
    probe: "A garden, roses, bluebonnets, oak trees, vegetables you grew.",
    sfx: "nature",
    targetPicks: 2,
    items: [
      "red_rose", "bluebonnet", "sunflower",
      "tulip", "oak_tree", "jacaranda_tree",
      "potted_plant", "succulent", "pine_tree",
      "palm_tree"
    ]
  },
  {
    id: "Q16",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "What kind of outdoor scenery do you like best?",
    probe: "Original checkboxes: Beach, Mountains, Lake/river, Countryside/farm, Forest, City, Other.",
    sfx: "nature",
    targetPicks: 1,
    items: [
      "lighthouse", "mountain_lake", "wooden_pier",
      "red_barn", "pine_tree", "golden_gate_bridge"
    ],
    itemLabelsOverride: {
      lighthouse: "Beach & Coast",
      mountain_lake: "Mountains",
      wooden_pier: "Lake or River",
      red_barn: "Countryside / Farm",
      pine_tree: "Forest",
      golden_gate_bridge: "City"
    }
  },

  // ==================== SECTION 5: PLACES ====================
  {
    id: "Q17",
    sectionNum: 5,
    sectionTitle: "Places",
    text: "What places have been special to you?",
    probe: "Home, church, a park, a vacation spot, a family gathering place.",
    sfx: "place",
    targetPicks: 1,
    items: [
      "log_cabin", "chapel_church", "park_bench",
      "lighthouse", "red_barn", "wooden_pier"
    ],
    itemLabelsOverride: {
      log_cabin: "Home / Cabin",
      chapel_church: "Church / Chapel",
      park_bench: "Park & Garden",
      lighthouse: "Coast Vacation",
      red_barn: "Family Farm",
      wooden_pier: "Lakeside Spot"
    }
  },
  {
    id: "Q18",
    sectionNum: 5,
    sectionTitle: "Places",
    text: "Have you traveled anywhere you remember well? Are there landmarks you would like to see again?",
    probe: "Buildings, bridges, monuments, or natural landmarks.",
    sfx: "place",
    targetPicks: 2,
    items: [
      "statue_of_liberty", "golden_gate_bridge", "eiffel_tower",
      "mount_rushmore", "big_ben", "colosseum",
      "leaning_tower", "taj_mahal", "sydney_opera",
      "lighthouse"
    ]
  }
];
