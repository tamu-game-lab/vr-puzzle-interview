#!/usr/bin/env node
/**
 * Automated 3D Model Catalog Pipeline (Poly Haven CC0 + Sketchfab Downloadable v3 API)
 *
 * For every preference interview item:
 *   1. Checks Poly Haven's public CC0 3D models API (exact verified high-realism matches).
 *   2. Queries Sketchfab's public v3 Search API (downloadable=true) with strict VR-puzzle scoring
 *      (single object, realistic face count, clean CC license, zero NSFW/scene clutter).
 *   3. Downloads the real 3D model's thumbnail locally into assets/models/<id>.jpg so the web app
 *      displays the EXACT grab-able 3D model offline/on slow Wi-Fi.
 *   4. Merges structured taxonomy metadata (domain -> category -> subcategory -> object_type ->
 *      word_tags -> puzzle_complexity) with real API metadata (tags, license, face count, embed URL).
 *   5. Outputs:
 *      - data/catalog-3d.json       (machine-readable catalog for web app & Unity scripts)
 *      - js/catalog-3d-data.js      (ES module loaded directly by the web app)
 *      - docs/3d-catalog-report.md  (human-readable sourcing & license table)
 *
 * Run anytime to refresh or add new items:
 *   node scripts/build-3d-catalog.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const MODELS_IMG_DIR = path.join(ROOT, "assets", "models");
const DATA_DIR = path.join(ROOT, "data");

fs.mkdirSync(MODELS_IMG_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

// Words that indicate multi-object scenes, cartoon blocks, memes, or unusable models for single-object VR puzzles
const BAD_TITLE_RE = /\b(pack|set of \d+|collection|bundle|kit|scene|room|interior|kitchen|restaurant|shop|store|street|city|arena|stadium|court|field|minecraft|roblox|voxel|lego|pixel|anime|waifu|girl|boy|man|woman|character|monster|zombie|skull|skeleton|gun|rifle|weapon|blood|gore|wip|test|draft|broken|damaged|ruined|burned|rotten|rotting|moldy|scrap|rusted|wreck|abandoned|raw|untextured|krabby|spongebob|mafia|fnaf|police|ambulance|taxi|cart|window|windows|bucket|lamp|lamps|telephone|keychain|lowpoly|low-poly|low poly|stylized|cartoon|chibi|toon|psx|ps1)\b/i;

/**
 * Curated item specs with full taxonomy metadata + targeted search queries.
 * `polyHavenId` pins verified 100% CC0 Poly Haven scans when an exact match exists.
 */
const ITEM_SPECS = [
  // ---- Section 1: Foods & Meals ----
  {
    id: "cheeseburger", label: "Cheeseburger", query: "cheeseburger",
    sketchfabUid: "3eb6b411b5514d5cbeb19000794c8821",
    mustMatch: ["burger", "cheeseburger"],
    domain: "Food & Drink", category: "Meals", subcategory: "American & Comfort",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["burger", "cheeseburger", "hamburger", "beef", "sandwich", "american", "diner", "comfort food"]
  },
  {
    id: "pizza", label: "Pepperoni Pizza", query: "pepperoni pizza",
    mustMatch: ["pizza"],
    domain: "Food & Drink", category: "Meals", subcategory: "Italian & Pizza",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["pizza", "pepperoni", "cheese", "italian", "pie", "slice"]
  },
  {
    id: "tacos", label: "Tacos", query: "mexican taco",
    mustMatch: ["taco"],
    domain: "Food & Drink", category: "Meals", subcategory: "Mexican & Tex-Mex",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["taco", "tacos", "mexican", "tex-mex", "beef", "salsa", "tortilla"]
  },
  {
    id: "tamales", label: "Tamales", query: "mexican tamale",
    mustMatch: ["tamale", "tamal"],
    domain: "Food & Drink", category: "Meals", subcategory: "Mexican & Tex-Mex",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["tamale", "tamales", "christmas", "holiday", "mexican", "masa", "corn husk", "tradition"]
  },
  {
    id: "steak_bbq", label: "Grilled Steak", query: "grilled beef steak",
    sketchfabUid: "af09ca59dd7e414e90099de8e08b6c3c",
    mustMatch: ["steak", "meat"],
    domain: "Food & Drink", category: "Meals", subcategory: "BBQ & Grilled",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["steak", "beef", "grill", "grilled", "ribeye", "steakhouse", "meat", "dinner"]
  },
  {
    id: "bbq_ribs", label: "BBQ Ribs", query: "bbq ribs",
    mustMatch: ["rib", "ribs", "brisket", "bbq"],
    domain: "Food & Drink", category: "Meals", subcategory: "BBQ & Grilled",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["bbq", "barbecue", "ribs", "brisket", "smoked", "texas", "pork", "grill"]
  },
  {
    id: "ramen", label: "Ramen Bowl", query: "ramen bowl",
    mustMatch: ["ramen", "noodle"],
    domain: "Food & Drink", category: "Meals", subcategory: "Asian Dishes",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["ramen", "noodles", "soup", "bowl", "asian", "japanese", "chinese", "broth"]
  },
  {
    id: "sushi_plate", label: "Sushi", query: "sushi nigiri",
    mustMatch: ["sushi", "nigiri", "maki"],
    domain: "Food & Drink", category: "Meals", subcategory: "Asian Dishes",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["sushi", "nigiri", "rolls", "japanese", "asian", "fish", "salmon", "rice"]
  },
  {
    id: "roast_turkey", label: "Roast Turkey", query: "roast turkey",
    mustMatch: ["turkey", "roast"],
    domain: "Food & Drink", category: "Holiday & Family Dishes", subcategory: "Roast & Family Dinners",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["turkey", "thanksgiving", "holiday", "roast", "family", "feast", "tradition"]
  },
  {
    id: "pasta_italian", label: "Spaghetti", query: "spaghetti meatballs",
    sketchfabUid: "bcac7297f6f44b049a12fdf281e9603d",
    mustMatch: ["spaghetti", "pasta"],
    domain: "Food & Drink", category: "Meals", subcategory: "Italian & Pizza",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["spaghetti", "pasta", "meatballs", "italian", "marinara", "noodles", "lasagna"]
  },
  {
    id: "fried_chicken", label: "Fried Chicken", query: "fried chicken",
    mustMatch: ["chicken"],
    domain: "Food & Drink", category: "Meals", subcategory: "American & Comfort",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["chicken", "fried chicken", "roast chicken", "southern", "comfort food", "dinner"]
  },

  // ---- Desserts & Drinks ----
  {
    id: "apple_pie", label: "Apple Pie", query: "apple pie",
    mustMatch: ["pie"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Warm Pies",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["pie", "apple pie", "crust", "baking", "dessert", "sweet", "homemade"]
  },
  {
    id: "pecan_pie", label: "Pecan Pie", query: "pumpkin pie",
    mustMatch: ["pie"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Warm Pies",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["pecan pie", "pumpkin pie", "pie", "thanksgiving", "dessert", "nuts", "baking"]
  },
  {
    id: "birthday_cake", label: "Birthday Cake", query: "birthday cake",
    sketchfabUid: "87f446798bb544c6b0dca2504b1f9d50",
    mustMatch: ["cake"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Cakes & Cupcakes",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["cake", "birthday cake", "frosting", "candles", "celebration", "dessert", "cupcake"]
  },
  {
    id: "chocolate_cake", label: "Chocolate Cake", query: "chocolate cake",
    sketchfabUid: "2f066d87d3fb4067bba10f8d159bb7da",
    mustMatch: ["cake", "tart"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Cakes & Cupcakes",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["chocolate", "chocolate cake", "fudge", "cake", "dessert", "brownie", "sweet"]
  },
  {
    id: "ice_cream_cone", label: "Ice Cream", query: "ice cream cone",
    sketchfabUid: "8d283399dde7478f8aa977b48a427c36",
    mustMatch: ["ice cream", "icecream", "cone", "gelato"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Ice Cream & Cold",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["ice cream", "cone", "sundae", "vanilla", "strawberry", "cold", "scoop", "treat"]
  },
  {
    id: "glazed_donuts", label: "Donuts", query: "glazed donut",
    sketchfabUid: "c8d097a56a304d99b12e8dd3aab3b81c",
    mustMatch: ["donut", "doughnut"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Donuts & Cookies",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["donut", "doughnut", "cookies", "pastry", "bakery", "glazed", "snack", "treat"]
  },
  {
    id: "coffee_mug", label: "Coffee Mug", query: "ceramic coffee mug",
    mustMatch: ["mug", "coffee", "cup"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Hot Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["coffee", "mug", "cup", "espresso", "latte", "morning", "hot drink", "ceramic"]
  },
  {
    id: "teapot", label: "Teapot", query: "ceramic teapot",
    mustMatch: ["teapot", "tea"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Hot Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["tea", "teapot", "teacup", "hot tea", "kettle", "ceramic", "keepsake"]
  },
  {
    id: "iced_tea_lemonade", label: "Iced Tea", query: "iced tea glass lemon",
    sketchfabUid: "7669b27d4e634e7b9cd114d50c33af97",
    mustMatch: ["tea", "lemonade", "glass", "drink", "cocktail", "ice"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Cold Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["iced tea", "sweet tea", "lemonade", "ice", "cold drink", "lemon", "glass", "summer"]
  },
  {
    id: "classic_soda", label: "Classic Soda", query: "glass soda bottle",
    mustMatch: ["soda", "cola", "bottle", "coke", "pepsi"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Cold Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["soda", "cola", "coke", "dr pepper", "root beer", "bottle", "pop", "soft drink"]
  },

  // ---- Section 2: Sports, Logos & Emblems ----
  {
    id: "football_helmet", label: "Football", query: "american football helmet",
    mustMatch: ["football", "helmet"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Football",
    object_type: "sports_equipment", puzzle_complexity: "medium",
    word_tags: ["football", "helmet", "nfl", "college football", "cowboys", "aggies", "longhorns", "sports", "team", "mascot"]
  },
  {
    id: "baseball_glove", label: "Baseball", query: "baseball glove",
    mustMatch: ["baseball", "glove", "mitt"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Baseball",
    object_type: "sports_equipment", puzzle_complexity: "medium",
    word_tags: ["baseball", "glove", "mitt", "mlb", "astros", "rangers", "sports", "team", "ballpark"]
  },
  {
    id: "basketball", label: "Basketball", query: "basketball ball",
    mustMatch: ["basketball"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Basketball",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["basketball", "nba", "spurs", "mavericks", "rockets", "hoops", "sports", "team"]
  },
  {
    id: "soccer_ball", label: "Soccer", query: "soccer ball",
    mustMatch: ["soccer", "football", "ball"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Soccer",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["soccer", "futbol", "ball", "world cup", "sports", "team"]
  },
  {
    id: "american_flag", label: "American Flag", query: "american flag",
    sketchfabUid: "34ce3deaa5da482893f546307e5a223a",
    mustMatch: ["flag"],
    domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "National Symbols",
    object_type: "emblem_symbol", puzzle_complexity: "medium",
    word_tags: ["flag", "american flag", "usa", "veterans", "military", "patriotic", "stars and stripes"]
  },
  {
    id: "texas_flag", label: "Texas Flag", query: "texas flag",
    mustMatch: ["texas"],
    domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "State Symbols",
    object_type: "emblem_symbol", puzzle_complexity: "simple",
    word_tags: ["texas", "lone star", "state flag", "hometown", "emblem", "banner", "aggieland"]
  },
  {
    id: "bluebonnet", label: "Bluebonnet", query: "lupine flower bluebonnet",
    mustMatch: ["bluebonnet", "lupin", "lupine"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "State & Wildflowers",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["bluebonnet", "texas", "wildflower", "flower", "spring", "state flower", "lupine"]
  },

  // ---- Section 3: Meaningful Objects & Vehicles ----
  {
    id: "acoustic_guitar", label: "Acoustic Guitar", query: "acoustic guitar",
    mustMatch: ["guitar"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Music & Instruments",
    object_type: "musical_instrument", puzzle_complexity: "complex",
    word_tags: ["guitar", "acoustic", "music", "instrument", "country", "piano", "violin", "banjo"]
  },
  {
    id: "vintage_camera", label: "Vintage Camera", query: "vintage film camera",
    polyHavenId: "Camera_01",
    mustMatch: ["camera"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Crafts & Photography",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["camera", "photography", "photos", "film", "kodak", "leica", "vintage", "memories"]
  },
  {
    id: "sewing_machine", label: "Sewing Machine", query: "vintage sewing machine",
    mustMatch: ["sewing"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Sewing & Home Keepsakes",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["sewing", "sewing machine", "singer", "quilting", "knitting", "crafts", "fabric", "needlework"]
  },
  {
    id: "fishing_rod", label: "Fishing Gear", query: "fishing rod",
    sketchfabUid: "86c77e3d23d341cd90245c21402f68b9",
    mustMatch: ["fishing", "rod", "reel"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Fishing & Outdoors",
    object_type: "everyday_object", puzzle_complexity: "complex",
    word_tags: ["fishing", "fishing rod", "reel", "tackle box", "lake", "river", "outdoors", "bass"]
  },
  {
    id: "pocket_watch", label: "Pocket Watch", query: "antique pocket watch",
    mustMatch: ["watch", "pocket"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Watches & Jewelry",
    object_type: "keepsake_jewelry", puzzle_complexity: "simple",
    word_tags: ["watch", "pocket watch", "jewelry", "ring", "necklace", "heirloom", "keepsake", "clock"]
  },
  {
    id: "pickup_truck", label: "Pickup Truck", query: "vintage pickup truck",
    sketchfabUid: "679354c151984747bb74310ec5af8995",
    mustMatch: ["truck", "pickup"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Pickup Trucks",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["truck", "pickup", "pickup truck", "ford", "chevy", "chevrolet", "dodge", "vintage", "classic"]
  },
  {
    id: "classic_car", label: "Classic Car", query: "1960s classic vintage car",
    sketchfabUid: "3fa89e6bf78b49aab111af4195efb6fe",
    mustMatch: ["car", "chevy", "ford", "mustang", "cadillac", "bel air", "sedan", "convertible", "coupe"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Classic Cars",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["car", "classic car", "convertible", "mustang", "chevrolet", "ford", "buick", "cadillac", "sedan", "auto"]
  },
  {
    id: "classic_motorcycle", label: "Motorcycle", query: "classic cruiser motorcycle",
    mustMatch: ["motorcycle", "motorbike", "harley", "bike", "chopper"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Motorcycles",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["motorcycle", "harley", "bike", "cruiser", "motorbike", "indian", "riding"]
  },
  {
    id: "vintage_tractor", label: "Farm Tractor", query: "vintage farm tractor",
    sketchfabUid: "85720bad20b341ec8508ddbc84f11795",
    mustMatch: ["tractor"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Tractors & Farm",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["tractor", "john deere", "farm", "ranch", "farming", "agriculture", "country", "machinery"]
  },

  // ---- Section 4: Animals, Pets & Nature ----
  {
    id: "golden_retriever", label: "Dog", query: "golden retriever dog",
    sketchfabUid: "58088fde80bb449c9da4e595ef8ea0d6",
    mustMatch: ["dog", "retriever", "puppy", "labrador"],
    domain: "Animals & Nature", category: "Pets & Animals", subcategory: "Dogs",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["dog", "puppy", "golden retriever", "labrador", "beagle", "poodle", "pet", "collie", "shepherd"]
  },
  {
    id: "tabby_cat", label: "Cat", query: "sitting tabby cat",
    sketchfabUid: "2c2baa9563db4f20ba23f869ec3288dc",
    mustMatch: ["cat", "kitten", "tabby", "feline"],
    domain: "Animals & Nature", category: "Pets & Animals", subcategory: "Cats",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["cat", "kitten", "tabby", "pet", "kitty", "siamese", "calico", "feline"]
  },
  {
    id: "cardinal_bird", label: "Cardinal Bird", query: "cardinal bird",
    mustMatch: ["cardinal", "bird", "robin", "sparrow"],
    domain: "Animals & Nature", category: "Pets & Animals", subcategory: "Birds",
    object_type: "animal_wildlife", puzzle_complexity: "medium",
    word_tags: ["bird", "cardinal", "robin", "blue jay", "hummingbird", "owl", "eagle", "songbird", "parakeet"]
  },
  {
    id: "horse", label: "Horse", query: "realistic horse",
    sketchfabUid: "0ef074acfc834c769a6ec37d6a4be1b9",
    mustMatch: ["horse", "stallion", "mare", "pony"],
    domain: "Animals & Nature", category: "Pets & Animals", subcategory: "Horses & Farm",
    object_type: "animal_wildlife", puzzle_complexity: "complex",
    word_tags: ["horse", "pony", "ranch", "cow", "longhorn", "farm", "animal", "riding", "deer"]
  },
  {
    id: "red_rose", label: "Red Rose", query: "red rose flower",
    mustMatch: ["rose"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Garden Flowers",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["rose", "roses", "flower", "garden", "bouquet", "red rose", "bloom"]
  },
  {
    id: "sunflower", label: "Sunflower", query: "sunflower",
    mustMatch: ["sunflower"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Garden Flowers",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["sunflower", "flower", "yellow", "garden", "summer", "plant"]
  },
  {
    id: "oak_tree", label: "Oak Tree", query: "oak tree",
    sketchfabUid: "6d1aeea748f147789004bc03e1930d32",
    mustMatch: ["oak", "tree"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Trees & Forest",
    object_type: "botanical", puzzle_complexity: "complex",
    word_tags: ["tree", "oak", "oak tree", "pine", "forest", "woods", "park", "shade", "pecan tree"]
  },

  // ---- Section 5: Scenery, Places & Landmarks ----
  {
    id: "cozy_cottage", label: "Country Home", query: "country cottage house",
    mustMatch: ["cottage", "house", "cabin", "home", "barn", "church"],
    domain: "Places & Landmarks", category: "Special Places", subcategory: "Home & Gathering",
    object_type: "architecture_place", puzzle_complexity: "medium",
    word_tags: ["home", "house", "porch", "cottage", "farm", "church", "chapel", "cabin", "countryside", "family"]
  },
  {
    id: "mountain_lake", label: "Mountains", query: "mountain landscape diorama",
    sketchfabUid: "f61d84c6534d4007accdeac35f433119",
    mustMatch: ["mountain", "alpine", "lake", "peak", "valley"],
    domain: "Places & Landmarks", category: "Outdoor Scenery", subcategory: "Mountains & Lakes",
    object_type: "landscape_diorama", puzzle_complexity: "medium",
    word_tags: ["mountains", "lake", "river", "rockies", "colorado", "scenery", "nature", "camping", "park"]
  },
  {
    id: "lighthouse", label: "Lighthouse", query: "coastal lighthouse",
    mustMatch: ["lighthouse"],
    domain: "Places & Landmarks", category: "Outdoor Scenery", subcategory: "Beach & Coast",
    object_type: "architecture_landmark", puzzle_complexity: "medium",
    word_tags: ["lighthouse", "beach", "ocean", "coast", "sea", "galveston", "vacation", "shore"]
  },
  {
    id: "statue_of_liberty", label: "Statue of Liberty", query: "statue of liberty",
    mustMatch: ["liberty"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "American Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["statue of liberty", "new york", "landmark", "monument", "travel", "america", "alamo", "capitol"]
  },
  {
    id: "golden_gate_bridge", label: "Golden Gate", query: "golden gate bridge",
    mustMatch: ["bridge", "golden gate"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "Bridges & Cities",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["bridge", "golden gate", "san francisco", "city", "skyline", "landmark", "travel"]
  },
  {
    id: "eiffel_tower", label: "Eiffel Tower", query: "eiffel tower",
    sketchfabUid: "8553f94d06e24cb4b0fde1080f281674",
    mustMatch: ["eiffel"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "World Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["eiffel tower", "paris", "france", "europe", "travel", "landmark", "monument", "tower"]
  }
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function scoreSketchfabCandidate(m, spec) {
  if (!m || !m.isDownloadable || m.isAgeRestricted) return -999;
  const name = (m.name || "").toLowerCase();
  const tags = (m.tags || []).map((t) => (t.name || "").toLowerCase());
  const hay = `${name} ${tags.join(" ")}`;

  // Must match at least one required word in title (prefer exact title match!)
  const titleMatches = spec.mustMatch.some((w) => name.includes(w));
  const tagMatches = spec.mustMatch.some((w) => hay.includes(w));
  if (!titleMatches && !tagMatches) return -500;

  let score = titleMatches ? 120 : 20;

  // Reject scene packs / cartoon blocks / NSFW / weapons
  if (BAD_TITLE_RE.test(name)) score -= 140;

  // Prefer realistic, Unity-slicable poly counts (1,500 to 180,000 faces)
  const faces = Number(m.faceCount || 0);
  if (faces >= 2000 && faces <= 120000) score += 55;
  else if (faces > 120000 && faces <= 260000) score += 25;
  else if (faces >= 500 && faces < 2000) score += 10;
  else score -= 40;

  // Community quality + staff picks
  if (m.staffpickedAt) score += 45;
  score += Math.min(60, Math.log10(Math.max(1, Number(m.likeCount || 0) + 1)) * 22);

  // Photogrammetry / realistic PBR signals
  if (/(scan|photogrammetry|realistic|pbr|rawscan|polycam|realitycapture|3d scan)/i.test(hay)) {
    score += 25;
  }

  // Prefer CC0 / CC Attribution licenses
  const lic = (m.license && m.license.label) || "";
  if (/cc0|public domain/i.test(lic)) score += 30;
  else if (/attribution/i.test(lic)) score += 15;

  // Must have a decent thumbnail image
  const thumb = pickBestThumb(m.thumbnails);
  if (!thumb) return -999;

  return score;
}

function pickBestThumb(thumbsObj) {
  const imgs = (thumbsObj && Array.isArray(thumbsObj.images)) ? thumbsObj.images : [];
  if (!imgs.length) return null;
  // Prefer width between 600 and 1280 for crisp fast display
  const sorted = [...imgs].sort((a, b) => Math.abs((a.width || 0) - 720) - Math.abs((b.width || 0) - 720));
  return sorted[0].url || null;
}

async function fetchJson(url) {
  const resp = await fetch(url, {
    headers: { "User-Agent": "TAMU-VR-Puzzle-CatalogBuilder/1.0" }
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
  return resp.json();
}

async function downloadFile(url, destPath) {
  const resp = await fetch(url, {
    headers: { "User-Agent": "TAMU-VR-Puzzle-CatalogBuilder/1.0" }
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} downloading ${url}`);
  const buf = Buffer.from(await resp.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

async function main() {
  console.log("Fetching Poly Haven CC0 model index...");
  const polyHavenIndex = await fetchJson("https://api.polyhaven.com/assets?t=models");
  console.log(`Loaded ${Object.keys(polyHavenIndex).length} Poly Haven CC0 models.`);

  const catalogEntries = {};
  let sfCount = 0;
  let phCount = 0;
  let fallbackCount = 0;

  for (let i = 0; i < ITEM_SPECS.length; i++) {
    const spec = ITEM_SPECS[i];
    process.stdout.write(`[${i + 1}/${ITEM_SPECS.length}] ${spec.id} (${spec.query})... `);

    let matched = null;

    // 1. Check pinned Poly Haven CC0 match first
    if (spec.polyHavenId && polyHavenIndex[spec.polyHavenId]) {
      const ph = polyHavenIndex[spec.polyHavenId];
      const thumbUrl = `https://cdn.polyhaven.com/asset_img/thumbs/${spec.polyHavenId}.png?width=600`;
      const localRel = `assets/models/${spec.id}.png`;
      try {
        await downloadFile(thumbUrl, path.join(ROOT, localRel));
        matched = {
          assetPlatform: "Poly Haven (CC0)",
          sourceStatus: "verified_3d",
          assetUid: spec.polyHavenId,
          assetTitle: ph.name || spec.label,
          assetAuthor: Object.keys(ph.authors || {}).join(", ") || "Poly Haven",
          assetLicense: "CC0 (Public Domain)",
          faceCount: null,
          vertexCount: null,
          assetUrl: `https://polyhaven.com/a/${spec.polyHavenId}`,
          embedUrl: "", // Poly Haven doesn't use Sketchfab iframe; we also grab a Sketchfab embed below if helpful
          thumbnailLocal: localRel,
          thumbnailRemote: thumbUrl,
          sourceTags: ph.tags || [],
          sourceCategories: ph.categories || []
        };
        phCount++;
      } catch (err) {
        console.warn(`Poly Haven thumb failed for ${spec.id}: ${err.message}`);
      }
    }

    // 2. Query Sketchfab v3 public downloadable API (either pinned verified UID or auto-scored search!)
    try {
      let best = null;
      if (spec.sketchfabUid) {
        best = await fetchJson(`https://api.sketchfab.com/v3/models/${spec.sketchfabUid}`);
      } else {
        const sfUrl = `https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=15&sort_by=-likeCount&q=${encodeURIComponent(spec.query)}`;
        const sfData = await fetchJson(sfUrl);
        const candidates = (sfData.results || [])
          .map((m) => ({ m, score: scoreSketchfabCandidate(m, spec) }))
          .filter((x) => x.score > 40)
          .sort((a, b) => b.score - a.score);
        if (candidates.length) best = candidates[0].m;
      }

      if (best && best.uid) {
        const embedUrl = `https://sketchfab.com/models/${best.uid}/embed?autospin=0.45&autostart=1&ui_infos=0&ui_watermark=0&ui_help=0&ui_settings=0&ui_vr=0&ui_annotations=0`;

        if (matched) {
          matched.embedUrl = embedUrl;
          matched.sketchfabCompanionUrl = best.viewerUrl;
        } else {
          const thumbUrl = pickBestThumb(best.thumbnails);
          const localRel = `assets/models/${spec.id}.jpg`;
          await downloadFile(thumbUrl, path.join(ROOT, localRel));
          matched = {
            assetPlatform: "Sketchfab (Downloadable)",
            sourceStatus: "verified_3d",
            assetUid: best.uid,
            assetTitle: best.name,
            assetAuthor: (best.user && (best.user.displayName || best.user.username)) || "Sketchfab Creator",
            assetLicense: (best.license && best.license.label) || "CC Attribution",
            faceCount: best.faceCount || null,
            vertexCount: best.vertexCount || null,
            assetUrl: best.viewerUrl,
            embedUrl,
            thumbnailLocal: localRel,
            thumbnailRemote: thumbUrl,
            sourceTags: (best.tags || []).map((t) => t.name).slice(0, 12),
            sourceCategories: (best.categories || []).map((c) => c.name)
          };
          sfCount++;
        }
      }
    } catch (err) {
      console.warn(`Sketchfab error for ${spec.id}: ${err.message}`);
    }

    // 3. Last-resort Nano Banana fallback if no clean downloadable 3D model matched
    if (!matched) {
      fallbackCount++;
      matched = {
        assetPlatform: "Nano Banana Fallback",
        sourceStatus: "nano_banana_fallback",
        assetUid: "",
        assetTitle: `${spec.label} (Generate via Nano Banana → Image-to-3D)`,
        assetAuthor: "Study Studio Render",
        assetLicense: "Internal / Custom",
        faceCount: null,
        vertexCount: null,
        assetUrl: "",
        embedUrl: "",
        thumbnailLocal: `assets/items/${spec.id}.jpg`,
        thumbnailRemote: "",
        sourceTags: [],
        sourceCategories: []
      };
    }

    catalogEntries[spec.id] = {
      id: spec.id,
      label: spec.label,
      meta: {
        domain: spec.domain,
        category: spec.category,
        subcategory: spec.subcategory,
        object_type: spec.object_type,
        puzzle_complexity: spec.puzzle_complexity,
        word_tags: spec.word_tags,
        source_tags: matched.sourceTags,
        source_categories: matched.sourceCategories
      },
      model3d: {
        platform: matched.assetPlatform,
        status: matched.sourceStatus,
        uid: matched.assetUid,
        title: matched.assetTitle,
        author: matched.assetAuthor,
        license: matched.assetLicense,
        faceCount: matched.faceCount,
        vertexCount: matched.vertexCount,
        assetUrl: matched.assetUrl,
        embedUrl: matched.embedUrl,
        thumbnailLocal: matched.thumbnailLocal,
        studioFallbackImage: `assets/items/${spec.id}.jpg`
      }
    };

    console.log(`${matched.assetPlatform} → ${matched.assetTitle} (${matched.assetLicense})`);
    await sleep(220); // polite API pacing
  }

  const outputObj = {
    generated_at: new Date().toISOString(),
    summary: {
      total_items: ITEM_SPECS.length,
      poly_haven_cc0: phCount,
      sketchfab_downloadable: sfCount,
      nano_banana_fallback: fallbackCount
    },
    items: catalogEntries
  };

  fs.writeFileSync(path.join(DATA_DIR, "catalog-3d.json"), JSON.stringify(outputObj, null, 2), "utf8");
  fs.writeFileSync(
    path.join(ROOT, "js", "catalog-3d-data.js"),
    `// Auto-generated by scripts/build-3d-catalog.mjs on ${outputObj.generated_at}\nexport const CATALOG_3D = ${JSON.stringify(outputObj, null, 2)};\n`,
    "utf8"
  );

  // Markdown report
  const mdLines = [
    "# Automated 3D Asset Catalog Report",
    "",
    `Generated: \`${outputObj.generated_at}\` via \`node scripts/build-3d-catalog.mjs\``,
    "",
    `- **Total Items:** ${ITEM_SPECS.length}`,
    `- **Poly Haven (100% CC0):** ${phCount}`,
    `- **Sketchfab (Downloadable CC + 360° Preview):** ${sfCount}`,
    `- **Nano Banana Fallback:** ${fallbackCount}`,
    "",
    "| Item | Domain → Category → Subcategory | Type | Platform | Matched 3D Asset | License | Faces | 360° Preview |",
    "|---|---|---|---|---|---|---:|---|"
  ];

  for (const entry of Object.values(catalogEntries)) {
    const m = entry.meta;
    const d = entry.model3d;
    const link = d.assetUrl ? `[${d.title.replace(/\|/g, "-")}](${d.assetUrl})` : d.title;
    const prev = d.embedUrl ? `[Spin 3D](${d.embedUrl})` : "—";
    mdLines.push(
      `| **${entry.label}** | ${m.domain} → ${m.category} → ${m.subcategory} | \`${m.object_type}\` | ${d.platform} | ${link} | ${d.license} | ${d.faceCount || "—"} | ${prev} |`
    );
  }

  fs.writeFileSync(path.join(ROOT, "docs", "3d-catalog-report.md"), mdLines.join("\n") + "\n", "utf8");
  console.log("\nDone! Summary:", outputObj.summary);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
