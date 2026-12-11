/**
 * Participant Preference Interview — Verbatim Protocol Questions (v0.9.1),
 * Automated 3D Catalog Integration (Poly Haven CC0 + Sketchfab Downloadable + Fab),
 * Structured Metadata Taxonomy, and Akinator High→Low Visual Trees (strictly <= 4 cards per screen).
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

// Verified Fab.com direct listings (supplementing the automated Poly Haven + Sketchfab 3D catalog)
const FAB_OVERRIDES = {
  cheeseburger: "https://www.fab.com/listings/b8b57837-b085-41b0-a7cd-e1c9b61514ce",
  pizza: "https://www.fab.com/listings/cbe183e4-d1d1-4173-82d3-3a4792f0dfda",
  tacos: "https://www.fab.com/listings/762cbef0-8410-443a-9a23-470377fe310a",
  steak_bbq: "https://www.fab.com/listings/45727ccd-454a-438d-af23-07a2215affe8",
  bbq_ribs: "https://www.fab.com/listings/84cadf6c-5a98-4e70-b931-4c31df3a7e47",
  ramen: "https://www.fab.com/listings/c3f7d846-b48c-4d6d-a0c0-c67b875e38fa",
  sushi_plate: "https://www.fab.com/listings/c8f4e4ee-61d8-4959-82e2-1838b88ae7f6",
  roast_turkey: "https://www.fab.com/listings/560608f0-c72c-4733-a02f-aa29f63b2a54",
  fried_chicken: "https://www.fab.com/listings/b0bec4b0-8413-46ef-a8b3-d456fde4b5b5",
  apple_pie: "https://www.fab.com/listings/1ef9e4af-8ddd-4f96-b264-7f2324fd1c75",
  birthday_cake: "https://www.fab.com/listings/63ae6a93-1361-4491-87c3-08d0493fd0c8",
  chocolate_cake: "https://www.fab.com/listings/f4c3f2da-5424-4e13-bd24-205e1945d928",
  ice_cream_cone: "https://www.fab.com/listings/d332db38-2281-44ef-9ac0-0dc946a3bc1a",
  glazed_donuts: "https://www.fab.com/listings/8628067a-8ad1-418c-88f3-6c01ed6bbf68",
  coffee_mug: "https://www.fab.com/listings/91c29cec-b886-4375-9235-2e8ce9cfb6eb",
  teapot: "https://www.fab.com/listings/69c9706d-4800-46dd-872a-88b01ec0bc9b",
  football_helmet: "https://www.fab.com/listings/e5a41a25-58d9-44ce-867a-295d1fad079a",
  baseball_glove: "https://www.fab.com/listings/f4bb818a-6073-4543-a8e2-1ec4717e95e3",
  basketball: "https://www.fab.com/listings/d43c7f30-c8d9-4983-8a93-b564f2662471",
  soccer_ball: "https://www.fab.com/listings/caacd90d-fd6f-4a32-bfff-ae1df17e752a",
  american_flag: "https://www.fab.com/listings/9c77f08e-32f5-4880-8cc7-c25d68e72150",
  acoustic_guitar: "https://www.fab.com/listings/af1659ac-4789-4856-945f-0698f26b3145",
  vintage_camera: "https://www.fab.com/listings/2cd13ba2-7089-44b2-b5db-301c6edbb4c7",
  sewing_machine: "https://www.fab.com/listings/9f241467-3b17-4611-968d-79709e15c1d1",
  pickup_truck: "https://www.fab.com/listings/bd5df33f-8138-4aa8-95ea-9cb1d42319a5",
  classic_motorcycle: "https://www.fab.com/listings/8bd5019c-10f1-4559-9b23-5d931c98f189",
  golden_retriever: "https://www.fab.com/listings/ef7ff00b-de69-46c1-aec1-c343534b543a",
  tabby_cat: "https://www.fab.com/listings/f851131e-9959-4e74-932c-821940caf716",
  cardinal_bird: "https://www.fab.com/listings/27f5a7f9-4b18-41f6-b0a8-f7b522dc2e66",
  red_rose: "https://www.fab.com/listings/65c85f8d-ca11-40d8-86fd-e5f5938cc101",
  sunflower: "https://www.fab.com/listings/a8b0f3b3-4ad2-4c3f-9ea0-d4f3274c7364",
  oak_tree: "https://www.fab.com/listings/63f524ff-eb58-4034-889f-f65d5bdaa835",
  lighthouse: "https://www.fab.com/listings/6388a67e-6b26-454d-b69a-de60ba85d0ae",
  statue_of_liberty: "https://www.fab.com/listings/22579288-5fd1-4495-a46e-c5ae0bbdc88a",
  golden_gate_bridge: "https://www.fab.com/listings/b0e862f0-a377-4334-bd84-4cae1cfbf202",
  eiffel_tower: "https://www.fab.com/listings/baebab5b-5a8e-4004-8301-7c04befa4359"
};

const SFX_BY_TYPE = {
  edible_dish: "food",
  edible_dessert: "oven",
  vessel_drink: "drink",
  sports_equipment: "sports",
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
 * Hydrate the live ITEMS lookup directly from auto-generated CATALOG_3D!
 * Every card displays the real downloadable 3D model's thumbnail (with studio render fallback)
 * AND carries full structured taxonomy metadata + 360° interactive 3D embed URL.
 */
export const ITEMS = {};
for (const [id, entry] of Object.entries(CATALOG_3D.items || {})) {
  const m = entry.meta;
  const d = entry.model3d;
  ITEMS[id] = {
    id,
    label: entry.label,
    image: d.thumbnailLocal || d.studioFallbackImage,
    fallbackImage: d.studioFallbackImage,
    sfx: SFX_BY_TYPE[m.object_type] || "object",
    status: d.status, // verified_3d | nano_banana_fallback
    bestPlatform: d.platform,
    assetUid: d.uid || "",
    assetTitle: d.title || entry.label,
    assetAuthor: d.author || "",
    assetLicense: d.license || "",
    faceCount: d.faceCount || null,
    assetUrl: d.assetUrl || FAB_OVERRIDES[id] || buildSketchfabSearchUrl(entry.label),
    embedUrl: d.embedUrl || "",
    fabUrl: FAB_OVERRIDES[id] || buildFabSearchUrl(entry.label),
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
 * Optional Section B (Brief Background Questions — PDF page 2).
 * Hidden from UI by default; enable via URL `?include_bg=1` for co-investigator pitch.
 */
export const BACKGROUND_QUESTIONS = [
  {
    id: "B-01",
    sectionNum: 0,
    sectionTitle: "Brief Background",
    text: "How often do you do puzzles, such as jigsaw puzzles, building puzzles or puzzle games?",
    probe: "Proposed background question (Section B). No score calculated.",
    sfx: "object",
    kind: "choice_paged",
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
    kind: "choice_paged",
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
    kind: "choice_multi_custom",
    options: [
      { id: "jigsaw", label: "Jigsaw puzzles" },
      { id: "word_number", label: "Word or number" },
      { id: "building_3d", label: "3D or wooden" },
      { id: "none_yet", label: "None before" }
    ]
  }
];

function catThumb(itemId) {
  return (ITEMS[itemId] && ITEMS[itemId].image) || `assets/items/${itemId}.jpg`;
}

/**
 * Verbatim Appendix A1 — 18 Questions across 5 Sections.
 * Clean cards: large real 3D model picture + short title only, strictly <= 4 options per screen.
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
    mode: "funnel",
    categories: [
      { id: "cat_american", label: "American", image: catThumb("cheeseburger"), items: ["cheeseburger", "fried_chicken", "steak_bbq"] },
      { id: "cat_mexican", label: "Mexican", image: catThumb("tacos"), items: ["tacos", "tamales"] },
      { id: "cat_italian", label: "Italian", image: catThumb("pizza"), items: ["pizza", "pasta_italian"] },
      { id: "cat_bbq", label: "BBQ & Grill", image: catThumb("bbq_ribs"), items: ["bbq_ribs", "steak_bbq", "cheeseburger"] },
      { id: "cat_asian", label: "Asian", image: catThumb("ramen"), items: ["ramen", "sushi_plate"] },
      { id: "cat_roast", label: "Roast Meals", image: catThumb("roast_turkey"), items: ["roast_turkey", "fried_chicken"] }
    ]
  },
  {
    id: "Q2",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "Do you have a favorite dessert, snack, or treat?",
    probe: "Pie, cookies, ice cream, candy; a flavor or topping.",
    sfx: "oven",
    mode: "funnel",
    categories: [
      { id: "cat_pies", label: "Pies", image: catThumb("apple_pie"), items: ["apple_pie", "pecan_pie"] },
      { id: "cat_cakes", label: "Cakes", image: catThumb("birthday_cake"), items: ["birthday_cake", "chocolate_cake"] },
      { id: "cat_cold_treats", label: "Ice Cream", image: catThumb("ice_cream_cone"), items: ["ice_cream_cone"] },
      { id: "cat_bakery", label: "Donuts", image: catThumb("glazed_donuts"), items: ["glazed_donuts", "apple_pie"] }
    ]
  },
  {
    id: "Q3",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "What do you like to drink?",
    probe: "Coffee, tea, sweet tea, soda, lemonade; a favorite mug or cup.",
    sfx: "drink",
    mode: "direct",
    items: ["coffee_mug", "teapot", "iced_tea_lemonade", "classic_soda"]
  },
  {
    id: "Q4",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "Is there a dish connected to your family, a holiday, or a tradition?",
    probe: "Thanksgiving turkey, birthday cake, tamales at Christmas, a family recipe.",
    sfx: "food",
    mode: "direct",
    items: ["roast_turkey", "birthday_cake", "tamales", "apple_pie", "bbq_ribs"]
  },
  {
    id: "Q5",
    sectionNum: 1,
    sectionTitle: "Favorite Foods and Drinks",
    text: "Is there a restaurant, food brand, or product you especially love?",
    probe: "Ask about a favorite diner, coffee shop, bakery, barbecue spot, or classic food brand.",
    sfx: "food",
    mode: "direct",
    items: ["cheeseburger", "coffee_mug", "bbq_ribs", "pizza", "tacos", "glazed_donuts"]
  },

  // ==================== SECTION 2: LOGOS, SYMBOLS, AND EMBLEMS ====================
  {
    id: "Q6",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Do you have a favorite sports team?",
    probe: "Which team? Team colors, mascot, or a game you remember. (Original checkboxes: Football, Baseball, Basketball, Soccer, Other)",
    sfx: "sports",
    mode: "direct",
    items: ["football_helmet", "baseball_glove", "basketball", "soccer_ball"]
  },
  {
    id: "Q7",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Is there a school, college, or university you feel connected to?",
    probe: "As a student, parent, fan, or employee. School colors, mascot, or a building on campus.",
    sfx: "emblem",
    mode: "direct",
    items: ["football_helmet", "cozy_cottage", "pocket_watch", "texas_flag"],
    itemLabelsOverride: {
      football_helmet: { label: "Team & Mascot" },
      cozy_cottage: { label: "Campus Building" },
      pocket_watch: { label: "Class Keepsake" },
      texas_flag: { label: "School Banner" }
    }
  },
  {
    id: "Q8",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Is there a company, workplace, club, or community organization whose logo or symbol means something to you?",
    probe: "A former employer, civic club, veterans' group, or community or faith organization.",
    sfx: "emblem",
    mode: "direct",
    items: ["american_flag", "cozy_cottage", "vintage_tractor", "teapot"],
    itemLabelsOverride: {
      american_flag: { label: "Veterans Group" },
      cozy_cottage: { label: "Church / Faith" },
      vintage_tractor: { label: "Workplace / Trade" },
      teapot: { label: "Civic / Club" }
    }
  },
  {
    id: "Q9",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Are there any brands or products you have always liked?",
    probe: "A car brand, tractor, soda, cereal box, or store.",
    sfx: "emblem",
    mode: "direct",
    items: ["pickup_truck", "vintage_tractor", "classic_soda", "vintage_camera", "classic_car"]
  },
  {
    id: "Q10",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Are there flags, state symbols, or other emblems you would like to include?",
    probe: "Texas flag, bluebonnet, a hometown or home-country symbol.",
    sfx: "emblem",
    mode: "direct",
    items: ["texas_flag", "bluebonnet", "american_flag", "cardinal_bird"]
  },

  // ==================== SECTION 3: MEANINGFUL OBJECTS ====================
  {
    id: "Q11",
    sectionNum: 3,
    sectionTitle: "Meaningful Objects",
    text: "What objects have been important to you over the years?",
    probe: "A musical instrument, tools, sewing machine, camera, fishing rod, jewelry, keepsakes.",
    sfx: "object",
    mode: "funnel",
    categories: [
      { id: "cat_music_photo", label: "Music & Camera", image: catThumb("acoustic_guitar"), items: ["acoustic_guitar", "vintage_camera"] },
      { id: "cat_crafts", label: "Sewing & Home", image: catThumb("sewing_machine"), items: ["sewing_machine", "teapot", "pocket_watch"] },
      { id: "cat_outdoors", label: "Fishing", image: catThumb("fishing_rod"), items: ["fishing_rod", "vintage_camera"] },
      { id: "cat_jewelry", label: "Keepsakes", image: catThumb("pocket_watch"), items: ["pocket_watch", "teapot"] }
    ]
  },
  {
    id: "Q12",
    sectionNum: 3,
    sectionTitle: "Meaningful Objects",
    text: "Is there a car, truck, motorcycle, or other vehicle you remember fondly?",
    probe: "Make, model, year, color; who drove it; where you went.",
    sfx: "vehicle",
    mode: "direct",
    items: ["pickup_truck", "classic_car", "classic_motorcycle", "vintage_tractor"]
  },

  // ==================== SECTION 4: ANIMALS AND NATURE ====================
  {
    id: "Q13",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "Have you had any pets? Tell me about them.",
    probe: "Type of animal, breed, color, size. A name is optional.",
    sfx: "nature",
    mode: "direct",
    items: ["golden_retriever", "tabby_cat", "cardinal_bird", "horse"]
  },
  {
    id: "Q14",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "What are your favorite animals or birds?",
    probe: "Ask about favorite colors, birdsong, or animals they love seeing.",
    sfx: "nature",
    mode: "direct",
    items: ["cardinal_bird", "horse", "golden_retriever", "tabby_cat"]
  },
  {
    id: "Q15",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "What flowers, plants, or trees do you enjoy?",
    probe: "A garden, roses, bluebonnets, oak trees, vegetables you grew.",
    sfx: "nature",
    mode: "direct",
    items: ["red_rose", "bluebonnet", "sunflower", "oak_tree"]
  },
  {
    id: "Q16",
    sectionNum: 4,
    sectionTitle: "Animals and Nature",
    text: "What kind of outdoor scenery do you like best?",
    probe: "Original checkboxes: Beach, Mountains, Lake/river, Countryside/farm, Forest, City, Other.",
    sfx: "nature",
    mode: "direct",
    items: ["lighthouse", "mountain_lake", "fishing_rod", "cozy_cottage", "oak_tree", "golden_gate_bridge"],
    itemLabelsOverride: {
      lighthouse: { label: "Beach & Coast" },
      mountain_lake: { label: "Mountains" },
      fishing_rod: { label: "Lake or River" },
      cozy_cottage: { label: "Countryside" },
      oak_tree: { label: "Forest" },
      golden_gate_bridge: { label: "City" }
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
    mode: "direct",
    items: ["cozy_cottage", "oak_tree", "lighthouse", "mountain_lake"],
    itemLabelsOverride: {
      cozy_cottage: { label: "Home" },
      oak_tree: { label: "Park" },
      lighthouse: { label: "Coast" },
      mountain_lake: { label: "Mountains" }
    }
  },
  {
    id: "Q18",
    sectionNum: 5,
    sectionTitle: "Places",
    text: "Have you traveled anywhere you remember well? Are there landmarks you would like to see again?",
    probe: "Buildings, bridges, monuments, or natural landmarks.",
    sfx: "place",
    mode: "direct",
    items: ["statue_of_liberty", "golden_gate_bridge", "eiffel_tower", "lighthouse", "mountain_lake"]
  }
];
