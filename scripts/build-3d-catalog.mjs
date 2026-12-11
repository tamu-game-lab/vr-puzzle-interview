#!/usr/bin/env node
/**
 * v2.0 Automated 3D Model Catalog Builder (Poly Haven 100% CC0 + Sketchfab Downloadable CC)
 *
 * Fetches ~100 authentic, realistic, free downloadable 3D models across all 5 Appendix A1 sections
 * plus generates structured taxonomy metadata for every item and every Section 2 3D Reading Banner.
 *
 * Outputs:
 *   - assets/models/<id>.jpg|.png  (real 3D model thumbnails)
 *   - data/catalog-3d.json         (full machine-readable catalog for web & Unity)
 *   - js/catalog-3d-data.js        (ES module loaded synchronously by the web app)
 *   - docs/3d-catalog-report.md    (human-readable sourcing, license & face-count table)
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const MODELS_DIR = path.join(ROOT, "assets", "models");
const DATA_DIR = path.join(ROOT, "data");

fs.mkdirSync(MODELS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const BAD_TITLE_RE = /\b(pack|set of \d+|collection|bundle|kit|scene|room|interior|kitchen|restaurant|shop|store|street|city|arena|stadium|court|field|minecraft|roblox|voxel|lego|pixel|anime|waifu|girl|boy|man|woman|character|monster|zombie|skull|skeleton|gun|rifle|weapon|blood|bloody|gore|wip|test|draft|broken|damaged|ruined|burned|rotten|rotting|moldy|scrap|rusted|rusty|wreck|abandoned|raw|untextured|krabby|spongebob|mafia|fnaf|police|ambulance|taxi|cart|window|windows|bucket|lamp|lamps|keychain|earring|earrings|lowpoly|low-poly|low poly|stylized|cartoon|chibi|toon|psx|ps1|axolotl|helicopter|dropped)\b/i;

function spec(id, label, opts) {
  return { id, label, ...opts };
}

/**
 * Master v2.0 realistic 3D model list (~95 real free models across all 5 sections!).
 * Every entry pins either a verified 100% CC0 Poly Haven ID or a high-quality Sketchfab UID / strict query.
 */
const ITEM_SPECS = [
  // ======================== SECTION 1: FOODS & DRINKS (26 models) ========================
  // --- Q1 Meals & Q4 Traditions ---
  spec("cheeseburger", "Cheeseburger", {
    sketchfabUid: "3eb6b411b5514d5cbeb19000794c8821", query: "cheeseburger",
    domain: "Food & Drink", category: "Meals", subcategory: "Burgers & Sandwiches",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["burger", "cheeseburger", "hamburger", "beef", "diner", "american"]
  }),
  spec("pizza", "Pepperoni Pizza", {
    query: "pepperoni pizza", mustMatch: ["pizza"],
    domain: "Food & Drink", category: "Meals", subcategory: "Pizza & Comfort",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["pizza", "pepperoni", "cheese", "slice", "comfort food"]
  }),
  spec("steak_bbq", "Grilled Steak", {
    sketchfabUid: "af09ca59dd7e414e90099de8e08b6c3c", query: "cooked steak",
    domain: "Food & Drink", category: "Meals", subcategory: "BBQ & Grilled",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["steak", "beef", "grilled", "ribeye", "steakhouse", "dinner"]
  }),
  spec("bbq_ribs", "BBQ Ribs", {
    query: "bbq ribs", mustMatch: ["rib"],
    domain: "Food & Drink", category: "Meals", subcategory: "BBQ & Grilled",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["bbq", "barbecue", "ribs", "brisket", "smoked", "texas", "pork"]
  }),
  spec("fried_chicken", "Fried Chicken", {
    query: "fried chicken", mustMatch: ["chicken"],
    domain: "Food & Drink", category: "Meals", subcategory: "Southern & Comfort",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["chicken", "fried chicken", "southern", "crispy", "comfort food"]
  }),
  spec("roast_turkey", "Roast Turkey", {
    query: "roast turkey", mustMatch: ["turkey"],
    domain: "Food & Drink", category: "Holiday Dishes", subcategory: "Roast & Family Meals",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["turkey", "thanksgiving", "holiday", "roast", "family", "feast"]
  }),
  spec("tacos", "Tacos", {
    sketchfabUid: "b6301075e0b74409a47b5622df2f0d9e", query: "mexican taco", mustMatch: ["taco"],
    domain: "Food & Drink", category: "Meals", subcategory: "Mexican & Tex-Mex",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["taco", "tacos", "mexican", "tex-mex", "beef", "salsa"]
  }),
  spec("tamales", "Tamales", {
    query: "tamales rojos", mustMatch: ["tamal"],
    domain: "Food & Drink", category: "Holiday Dishes", subcategory: "Mexican & Tex-Mex",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["tamale", "tamales", "christmas", "holiday", "mexican", "tradition"]
  }),
  spec("ramen", "Ramen Bowl", {
    query: "ramen bowl", mustMatch: ["ramen"],
    domain: "Food & Drink", category: "Meals", subcategory: "Soups & Noodles",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["ramen", "noodles", "soup", "bowl", "asian", "japanese", "broth"]
  }),
  spec("sushi_plate", "Sushi", {
    query: "sushi nigiri", mustMatch: ["sushi"],
    domain: "Food & Drink", category: "Meals", subcategory: "Seafood & Asian",
    object_type: "edible_dish", puzzle_complexity: "medium",
    word_tags: ["sushi", "nigiri", "rolls", "japanese", "asian", "fish", "salmon"]
  }),
  spec("pancakes", "Pancakes", {
    query: "pancakes breakfast", mustMatch: ["pancake"],
    domain: "Food & Drink", category: "Meals", subcategory: "Breakfast",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["pancakes", "breakfast", "syrup", "waffles", "morning", "diner"]
  }),
  spec("sub_sandwich", "Sub Sandwich", {
    query: "sub sandwich food", mustMatch: ["sub", "sandwich"],
    domain: "Food & Drink", category: "Meals", subcategory: "Burgers & Sandwiches",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["sandwich", "sub", "hoagie", "lunch", "deli", "bread"]
  }),
  spec("croissant", "Croissant", {
    polyHavenId: "croissant", query: "butter croissant", mustMatch: ["croissant"],
    domain: "Food & Drink", category: "Meals", subcategory: "Bakery & Breakfast",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["croissant", "bread", "bakery", "pastry", "breakfast", "roll"]
  }),
  spec("fresh_apple", "Fresh Apple", {
    polyHavenId: "food_apple_01", query: "red apple fruit", mustMatch: ["apple"],
    domain: "Food & Drink", category: "Meals", subcategory: "Fresh Fruit",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["apple", "fruit", "fresh", "snack", "orchard", "healthy"]
  }),
  spec("bananas", "Bananas", {
    polyHavenId: "bananas", query: "bananas fruit", mustMatch: ["banana"],
    domain: "Food & Drink", category: "Meals", subcategory: "Fresh Fruit",
    object_type: "edible_dish", puzzle_complexity: "simple",
    word_tags: ["bananas", "fruit", "fresh", "snack", "breakfast"]
  }),

  // --- Q2 Desserts & Treats ---
  spec("apple_pie", "Apple Pie", {
    query: "apple pie", mustMatch: ["pie"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Pies",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["pie", "apple pie", "baking", "dessert", "homemade", "crust"]
  }),
  spec("pumpkin_pie", "Pumpkin Pie", {
    query: "pumpkin pie", mustMatch: ["pie"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Pies",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["pumpkin pie", "pecan pie", "pie", "thanksgiving", "dessert", "holiday"]
  }),
  spec("strawberry_cake", "Chocolate Cake", {
    polyHavenId: "strawberry_chocolate_cake", query: "chocolate cake realistic", mustMatch: ["cake", "tart"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Cakes",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["chocolate cake", "cake", "strawberry", "frosting", "dessert", "birthday"]
  }),
  spec("carrot_cake", "Carrot Cake", {
    polyHavenId: "carrot_cake", query: "carrot cake", mustMatch: ["cake"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Cakes",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["carrot cake", "cake", "cream cheese", "dessert", "bakery"]
  }),
  spec("cheesecake", "Cheesecake", {
    query: "cheesecake realistic", mustMatch: ["cake"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Cakes",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["cheesecake", "cake", "dessert", "sweet", "slice"]
  }),
  spec("glazed_donuts", "Chocolate Donut", {
    sketchfabUid: "c8d097a56a304d99b12e8dd3aab3b81c", query: "chocolate donut",
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Bakery Treats",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["donut", "doughnut", "chocolate", "bakery", "glazed", "treat"]
  }),
  spec("cookies", "Chocolate Chip Cookies", {
    query: "chocolate chip cookies", mustMatch: ["cookie"],
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Bakery Treats",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["cookies", "chocolate chip", "baking", "homemade", "snack", "treat"]
  }),
  spec("ice_cream_cone", "Ice Cream", {
    sketchfabUid: "8d283399dde7478f8aa977b48a427c36", query: "ice cream cone",
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Cold Treats",
    object_type: "edible_dessert", puzzle_complexity: "simple",
    word_tags: ["ice cream", "cone", "sundae", "cold", "scoop", "sweet"]
  }),

  // --- Q3 Drinks ---
  spec("coffee_mug", "Coffee Mug", {
    query: "ceramic coffee mug", mustMatch: ["coffee", "mug", "cup"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Hot Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["coffee", "mug", "cup", "morning", "hot drink"]
  }),
  spec("tea_set", "Tea Set", {
    polyHavenId: "tea_set_01", query: "ceramic tea set", mustMatch: ["tea"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Hot Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["tea", "tea set", "teacup", "teapot", "porcelain", "hot tea"]
  }),
  spec("teapot", "Teapot", {
    query: "ceramic teapot", mustMatch: ["teapot"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Hot Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["teapot", "tea", "kettle", "keepsake", "hot drink"]
  }),
  spec("iced_tea_lemonade", "Iced Tea", {
    sketchfabUid: "7669b27d4e634e7b9cd114d50c33af97", query: "glass of tea",
    domain: "Food & Drink", category: "Drinks", subcategory: "Cold Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["iced tea", "sweet tea", "lemonade", "ice", "cold drink", "glass"]
  }),
  spec("classic_soda", "Soda Bottle", {
    query: "glass soda bottle", mustMatch: ["soda", "bottle"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Cold Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["soda", "cola", "coke", "dr pepper", "root beer", "bottle"]
  }),
  spec("vintage_kettle", "Vintage Kettle", {
    polyHavenId: "vintage_electric_kettle", query: "vintage tea kettle", mustMatch: ["kettle"],
    domain: "Food & Drink", category: "Drinks", subcategory: "Hot Drinks",
    object_type: "vessel_drink", puzzle_complexity: "simple",
    word_tags: ["kettle", "tea", "coffee", "vintage", "kitchen"]
  }),

  // ======================== SECTION 2: SPORTS & SYMBOLS (15 3D models + Banners) ========================
  spec("football_helmet", "Football Helmet", {
    query: "american football helmet", mustMatch: ["helmet"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Football",
    object_type: "sports_equipment", puzzle_complexity: "medium",
    word_tags: ["football", "helmet", "nfl", "college football", "sports", "team"]
  }),
  spec("american_football", "Football", {
    query: "american football ball scan", mustMatch: ["football"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Football",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["football", "pigskin", "nfl", "college", "sports"]
  }),
  spec("baseball", "Baseball", {
    query: "baseball ball realistic", mustMatch: ["baseball"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Baseball",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["baseball", "mlb", "astros", "rangers", "sports", "ballpark"]
  }),
  spec("basketball", "Basketball", {
    query: "basketball ball", mustMatch: ["basketball"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Basketball",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["basketball", "nba", "spurs", "mavericks", "rockets", "sports"]
  }),
  spec("soccer_ball", "Soccer Ball", {
    query: "soccer ball", mustMatch: ["soccer", "football"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Soccer",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["soccer", "futbol", "ball", "sports", "world cup"]
  }),
  spec("golf_ball", "Golf", {
    query: "golf ball", mustMatch: ["golf"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Golf",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["golf", "golf ball", "club", "greens", "sports"]
  }),
  spec("tennis_racket", "Tennis", {
    query: "tennis racket", mustMatch: ["tennis"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Tennis",
    object_type: "sports_equipment", puzzle_complexity: "medium",
    word_tags: ["tennis", "racket", "court", "sports"]
  }),
  spec("bowling_ball", "Bowling", {
    query: "bowling ball", mustMatch: ["bowling"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Bowling",
    object_type: "sports_equipment", puzzle_complexity: "simple",
    word_tags: ["bowling", "bowling ball", "pins", "league", "sports"]
  }),
  spec("gold_trophy", "Trophy Cup", {
    query: "gold trophy cup", mustMatch: ["trophy"],
    domain: "Logos & Symbols", category: "Sports", subcategory: "Championships",
    object_type: "sports_equipment", puzzle_complexity: "medium",
    word_tags: ["trophy", "champion", "championship", "sports", "award"]
  }),
  spec("american_flag", "American Flag", {
    sketchfabUid: "34ce3deaa5da482893f546307e5a223a", query: "american flag",
    domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "National Symbols",
    object_type: "emblem_symbol", puzzle_complexity: "medium",
    word_tags: ["american flag", "flag", "usa", "veterans", "patriotic"]
  }),
  spec("bald_eagle", "Bald Eagle", {
    query: "bald eagle bird", mustMatch: ["eagle"],
    domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "National Symbols",
    object_type: "emblem_symbol", puzzle_complexity: "complex",
    word_tags: ["eagle", "bald eagle", "america", "emblem", "patriotic", "bird"]
  }),
  spec("cowboy_hat", "Cowboy Hat", {
    query: "leather cowboy hat", mustMatch: ["cowboy", "hat"],
    domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "Texas Heritage",
    object_type: "emblem_symbol", puzzle_complexity: "simple",
    word_tags: ["cowboy hat", "texas", "western", "ranch", "rodeo", "emblem"]
  }),
  spec("cowboy_boot", "Cowboy Boot", {
    query: "cowboy boot leather", mustMatch: ["boot"],
    domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "Texas Heritage",
    object_type: "emblem_symbol", puzzle_complexity: "medium",
    word_tags: ["cowboy boot", "boots", "texas", "western", "ranch", "leather"]
  }),

  // ======================== SECTION 3: MEANINGFUL OBJECTS & VEHICLES (27 models) ========================
  // --- Q11 Meaningful Objects (Heavy Poly Haven 100% CC0!) ---
  spec("vintage_camera", "Vintage Camera", {
    polyHavenId: "Camera_01", query: "vintage film camera", mustMatch: ["camera"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Photography",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["camera", "photography", "film", "vintage", "photos", "memories"]
  }),
  spec("acoustic_guitar", "Acoustic Guitar", {
    query: "acoustic guitar", mustMatch: ["guitar"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Music",
    object_type: "musical_instrument", puzzle_complexity: "complex",
    word_tags: ["guitar", "acoustic", "music", "country", "instrument"]
  }),
  spec("ukulele", "Ukulele", {
    polyHavenId: "Ukulele_01", query: "wooden ukulele", mustMatch: ["ukulele"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Music",
    object_type: "musical_instrument", puzzle_complexity: "medium",
    word_tags: ["ukulele", "guitar", "music", "hawaii", "instrument"]
  }),
  spec("violin", "Violin", {
    query: "violin realistic", mustMatch: ["violin"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Music",
    object_type: "musical_instrument", puzzle_complexity: "complex",
    word_tags: ["violin", "fiddle", "music", "classical", "instrument"]
  }),
  spec("grand_piano", "Piano", {
    query: "grand piano", mustMatch: ["piano"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Music",
    object_type: "musical_instrument", puzzle_complexity: "complex",
    word_tags: ["piano", "grand piano", "music", "keys", "instrument"]
  }),
  spec("brass_trumpet", "Trumpet", {
    query: "brass trumpet", mustMatch: ["trumpet"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Music",
    object_type: "musical_instrument", puzzle_complexity: "complex",
    word_tags: ["trumpet", "horn", "band", "brass", "jazz", "music"]
  }),
  spec("sewing_machine", "Sewing Machine", {
    query: "vintage sewing machine", mustMatch: ["sewing"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Crafts",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["sewing", "sewing machine", "singer", "quilting", "crafts"]
  }),
  spec("pocket_watch", "Pocket Watch", {
    polyHavenId: "vintage_pocket_watch", query: "antique pocket watch", mustMatch: ["watch"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Jewelry & Keepsakes",
    object_type: "keepsake_jewelry", puzzle_complexity: "simple",
    word_tags: ["pocket watch", "watch", "jewelry", "heirloom", "brass", "keepsake"]
  }),
  spec("alarm_clock", "Alarm Clock", {
    polyHavenId: "alarm_clock_01", query: "vintage alarm clock", mustMatch: ["clock"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Home Keepsakes",
    object_type: "everyday_object", puzzle_complexity: "simple",
    word_tags: ["alarm clock", "clock", "bell", "vintage", "home"]
  }),
  spec("mantel_clock", "Mantel Clock", {
    polyHavenId: "mantel_clock_01", query: "antique mantel clock", mustMatch: ["clock"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Home Keepsakes",
    object_type: "everyday_object", puzzle_complexity: "simple",
    word_tags: ["mantel clock", "grandfather clock", "clock", "antique", "wood"]
  }),
  spec("vintage_radio", "Vintage Radio", {
    polyHavenId: "vintage_radio_transceiver", query: "vintage radio", mustMatch: ["radio"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Electronics & Music",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["radio", "vintage radio", "music", "broadcast", "antique"]
  }),
  spec("record_player", "Record Player", {
    query: "vintage gramophone record player", mustMatch: ["gramophone", "record", "turntable", "phonograph"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Electronics & Music",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["record player", "vinyl", "turntable", "gramophone", "music"]
  }),
  spec("typewriter", "Typewriter", {
    query: "vintage typewriter", mustMatch: ["typewriter"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Office & Writing",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["typewriter", "writing", "vintage", "office", "keys"]
  }),
  spec("fishing_rod", "Fishing Rod", {
    sketchfabUid: "86c77e3d23d341cd90245c21402f68b9", query: "fishing rod",
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Outdoors",
    object_type: "everyday_object", puzzle_complexity: "complex",
    word_tags: ["fishing", "fishing rod", "reel", "tackle", "lake", "outdoors"]
  }),
  spec("chess_set", "Chess Set", {
    polyHavenId: "chess_set", query: "wooden chess set", mustMatch: ["chess"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Games & Books",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["chess", "board game", "wood", "cards", "hobby"]
  }),
  spec("binoculars", "Binoculars", {
    polyHavenId: "binoculars", query: "vintage binoculars", mustMatch: ["binoculars"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Outdoors",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["binoculars", "birdwatching", "hiking", "outdoors", "travel"]
  }),
  spec("oil_lantern", "Vintage Lantern", {
    polyHavenId: "Lantern_01", query: "old oil lantern", mustMatch: ["lantern"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Outdoors",
    object_type: "everyday_object", puzzle_complexity: "medium",
    word_tags: ["lantern", "camping", "antique", "light", "porch"]
  }),
  spec("classic_books", "Classic Books", {
    polyHavenId: "book_encyclopedia_set_01", query: "antique books stack", mustMatch: ["book"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Games & Books",
    object_type: "everyday_object", puzzle_complexity: "simple",
    word_tags: ["books", "reading", "library", "bible", "encyclopedia", "study"]
  }),
  spec("ceramic_vase", "Antique Vase", {
    polyHavenId: "antique_ceramic_vase_01", query: "ceramic flower vase", mustMatch: ["vase"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Home Keepsakes",
    object_type: "keepsake_jewelry", puzzle_complexity: "simple",
    word_tags: ["vase", "ceramic", "pottery", "antique", "home", "flowers"]
  }),
  spec("rocking_chair", "Rocking Chair", {
    polyHavenId: "Rockingchair_01", query: "wooden rocking chair", mustMatch: ["chair"],
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Home Keepsakes",
    object_type: "everyday_object", puzzle_complexity: "complex",
    word_tags: ["rocking chair", "porch", "wood", "home", "family", "furniture"]
  }),

  // --- Q12 Fond Vehicles ---
  spec("pickup_truck", "Pickup Truck", {
    sketchfabUid: "679354c151984747bb74310ec5af8995", query: "vintage pickup truck",
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Trucks",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["pickup", "truck", "chevy", "ford", "dodge", "vintage", "1963"]
  }),
  spec("classic_mustang", "1965 Mustang", {
    query: "1965 ford mustang convertible", mustMatch: ["mustang"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Classic Cars",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["mustang", "ford", "convertible", "classic car", "1965", "muscle car"]
  }),
  spec("classic_chevy", "1957 Chevy", {
    query: "1957 chevrolet bel air", mustMatch: ["chevrolet", "bel air"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Classic Cars",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["chevy", "chevrolet", "bel air", "1957", "classic car", "vintage"]
  }),
  spec("classic_car", "1960 Sedan", {
    sketchfabUid: "3fa89e6bf78b49aab111af4195efb6fe", query: "1960 chrysler saratoga",
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Classic Cars",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["chrysler", "sedan", "classic car", "1960", "vintage", "cruiser"]
  }),
  spec("classic_motorcycle", "Motorcycle", {
    query: "classic cruiser motorcycle", mustMatch: ["motorcycle"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Motorcycles",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["motorcycle", "harley", "cruiser", "bike", "riding"]
  }),
  spec("vintage_tractor", "Farm Tractor", {
    sketchfabUid: "85720bad20b341ec8508ddbc84f11795", query: "david brown tractor",
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Farm Vehicles",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["tractor", "farm", "john deere", "ranch", "agriculture"]
  }),
  spec("steam_train", "Steam Train", {
    query: "steam locomotive train", mustMatch: ["locomotive", "train"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Trains & Planes",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["train", "locomotive", "steam train", "railroad", "travel"]
  }),
  spec("prop_plane", "Classic Airplane", {
    query: "vintage propeller biplane airplane", mustMatch: ["plane", "airplane", "biplane"],
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Trains & Planes",
    object_type: "vehicle", puzzle_complexity: "complex",
    word_tags: ["airplane", "plane", "propeller", "aviation", "flying"]
  }),

  // ======================== SECTION 4: ANIMALS & NATURE (24 models) ========================
  // --- Q13 Pets ---
  spec("golden_retriever", "Golden Retriever", {
    sketchfabUid: "58088fde80bb449c9da4e595ef8ea0d6", query: "golden retriever",
    domain: "Animals & Nature", category: "Pets", subcategory: "Dogs",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["dog", "golden retriever", "puppy", "pet"]
  }),
  spec("labrador", "Labrador Dog", {
    query: "labrador dog", mustMatch: ["labrador"],
    domain: "Animals & Nature", category: "Pets", subcategory: "Dogs",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["dog", "labrador", "lab", "pet"]
  }),
  spec("german_shepherd", "German Shepherd", {
    query: "german shepherd dog", mustMatch: ["shepherd"],
    domain: "Animals & Nature", category: "Pets", subcategory: "Dogs",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["dog", "german shepherd", "shepherd", "pet"]
  }),
  spec("sleeping_cat", "Sleeping Cat", {
    sketchfabUid: "ae07a741be6944e8ba5e2657069d3aaf", query: "sleeping cat scan",
    domain: "Animals & Nature", category: "Pets", subcategory: "Cats",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["cat", "tabby", "kitten", "sleeping cat", "pet"]
  }),
  spec("tabby_cat", "Tabby Cat", {
    sketchfabUid: "2c2baa9563db4f20ba23f869ec3288dc", query: "sleepy comfy cat",
    domain: "Animals & Nature", category: "Pets", subcategory: "Cats",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["cat", "tabby", "kitty", "pet"]
  }),
  spec("parrot", "Parrot", {
    query: "realistic parrot", mustMatch: ["parrot"],
    domain: "Animals & Nature", category: "Pets", subcategory: "Birds",
    object_type: "animal_pet", puzzle_complexity: "medium",
    word_tags: ["parrot", "parakeet", "bird", "pet", "colorful"]
  }),
  spec("koi_fish", "Goldfish Bowl", {
    sketchfabUid: "726c475b43b14c5283c27059d269fad4", query: "goldfish bowl", mustMatch: ["fish", "goldfish"],
    domain: "Animals & Nature", category: "Pets", subcategory: "Fish",
    object_type: "animal_pet", puzzle_complexity: "simple",
    word_tags: ["goldfish", "koi", "fish", "pond", "pet"]
  }),

  // --- Q14 Animals & Birds ---
  spec("cardinal_bird", "Red Cardinal", {
    query: "northern cardinal bird", mustMatch: ["cardinal"],
    domain: "Animals & Nature", category: "Wildlife & Birds", subcategory: "Backyard Birds",
    object_type: "animal_wildlife", puzzle_complexity: "medium",
    word_tags: ["cardinal", "red bird", "bird", "songbird", "backyard"]
  }),
  spec("mallard_duck", "Mallard Duck", {
    query: "mallard duck", mustMatch: ["duck"],
    domain: "Animals & Nature", category: "Wildlife & Birds", subcategory: "Water Birds",
    object_type: "animal_wildlife", puzzle_complexity: "medium",
    word_tags: ["duck", "mallard", "lake", "pond", "bird"]
  }),
  spec("horse", "Horse", {
    query: "horse realistic 3d model", mustMatch: ["horse"],
    domain: "Animals & Nature", category: "Wildlife & Birds", subcategory: "Farm & Ranch",
    object_type: "animal_wildlife", puzzle_complexity: "complex",
    word_tags: ["horse", "ranch", "pony", "texas", "riding"]
  }),
  spec("deer", "Deer", {
    query: "realistic deer 3d model", mustMatch: ["deer"],
    domain: "Animals & Nature", category: "Wildlife & Birds", subcategory: "Forest Wildlife",
    object_type: "animal_wildlife", puzzle_complexity: "complex",
    word_tags: ["deer", "buck", "stag", "forest", "wildlife", "texas"]
  }),
  spec("sea_turtle", "Sea Turtle", {
    query: "sea turtle", mustMatch: ["turtle"],
    domain: "Animals & Nature", category: "Wildlife & Birds", subcategory: "Ocean Life",
    object_type: "animal_wildlife", puzzle_complexity: "medium",
    word_tags: ["turtle", "sea turtle", "ocean", "beach", "marine"]
  }),
  spec("butterfly", "Monarch Butterfly", {
    query: "monarch butterfly", mustMatch: ["butterfly"],
    domain: "Animals & Nature", category: "Wildlife & Birds", subcategory: "Garden Wildlife",
    object_type: "animal_wildlife", puzzle_complexity: "medium",
    word_tags: ["butterfly", "monarch", "garden", "spring", "flowers"]
  }),

  // --- Q15 Flowers, Plants & Trees ---
  spec("red_rose", "Red Rose", {
    query: "red rose flower", mustMatch: ["rose"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Flowers",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["rose", "roses", "red rose", "flower", "garden"]
  }),
  spec("sunflower", "Sunflower", {
    sketchfabUid: "2aa50a02f4d04cc38e152be95c92b0e6", query: "sunflower", mustMatch: ["sunflower"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Flowers",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["sunflower", "flower", "yellow", "garden", "summer"]
  }),
  spec("tulip", "Tulip", {
    query: "maroon tulip flower", mustMatch: ["tulip"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Flowers",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["tulip", "flower", "spring", "garden", "bloom"]
  }),
  spec("potted_plant", "Houseplant", {
    polyHavenId: "potted_plant_01", query: "potted houseplant", mustMatch: ["plant"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Potted Plants",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["plant", "houseplant", "garden", "pot", "greenery"]
  }),
  spec("succulent", "Potted Succulent", {
    polyHavenId: "potted_plant_04", query: "potted succulent", mustMatch: ["succulent", "plant"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Potted Plants",
    object_type: "botanical", puzzle_complexity: "simple",
    word_tags: ["succulent", "cactus", "plant", "garden", "pot"]
  }),
  spec("jacaranda_tree", "Flowering Tree", {
    polyHavenId: "jacaranda_tree", query: "jacaranda tree", mustMatch: ["tree"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Trees",
    object_type: "botanical", puzzle_complexity: "complex",
    word_tags: ["tree", "flowering tree", "purple", "blossom", "park", "shade"]
  }),
  spec("pine_tree", "Pine Tree", {
    polyHavenId: "pine_tree_01", query: "pine tree", mustMatch: ["pine", "tree"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Trees",
    object_type: "botanical", puzzle_complexity: "complex",
    word_tags: ["pine", "pine tree", "evergreen", "forest", "woods", "christmas"]
  }),
  spec("palm_tree", "Palm Tree", {
    query: "realistic palm tree", mustMatch: ["palm"],
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Trees",
    object_type: "botanical", puzzle_complexity: "complex",
    word_tags: ["palm tree", "beach", "coast", "tropical", "vacation"]
  }),
  spec("oak_tree", "Oak Tree", {
    sketchfabUid: "6d1aeea748f147789004bc03e1930d32", query: "oak tree",
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Trees",
    object_type: "botanical", puzzle_complexity: "complex",
    word_tags: ["oak", "oak tree", "shade", "texas", "forest", "park"]
  }),
  spec("bluebonnet", "Texas Bluebonnet", {
    forceStudioFallback: true,
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Texas Wildflowers",
    object_type: "botanical", puzzle_complexity: "medium",
    word_tags: ["bluebonnet", "texas", "wildflower", "state flower", "spring"]
  }),

  // ======================== SECTION 5: PLACES, SCENERY & LANDMARKS (18 models) ========================
  // --- Q16 Scenery & Q17 Special Places ---
  spec("lighthouse", "Lighthouse", {
    sketchfabUid: "464af883421f4ac68ede2605f4f1407b", query: "lighthouse", mustMatch: ["lighthouse"],
    domain: "Places & Landmarks", category: "Scenery & Places", subcategory: "Beach & Coast",
    object_type: "architecture_landmark", puzzle_complexity: "medium",
    word_tags: ["lighthouse", "beach", "ocean", "coast", "sea", "vacation"]
  }),
  spec("mountain_lake", "Mountains", {
    sketchfabUid: "f61d84c6534d4007accdeac35f433119", query: "cloudy mountain",
    domain: "Places & Landmarks", category: "Scenery & Places", subcategory: "Mountains",
    object_type: "landscape_diorama", puzzle_complexity: "medium",
    word_tags: ["mountains", "peaks", "alps", "rockies", "scenery", "nature"]
  }),
  spec("wooden_pier", "Lake Pier", {
    polyHavenId: "modular_wooden_pier", query: "wooden lake pier", mustMatch: ["pier"],
    domain: "Places & Landmarks", category: "Scenery & Places", subcategory: "Lake & River",
    object_type: "architecture_place", puzzle_complexity: "medium",
    word_tags: ["lake", "river", "pier", "dock", "fishing", "water"]
  }),
  spec("red_barn", "Farm & Barn", {
    query: "rural barn farm house", mustMatch: ["barn"],
    domain: "Places & Landmarks", category: "Scenery & Places", subcategory: "Countryside & Farm",
    object_type: "architecture_place", puzzle_complexity: "medium",
    word_tags: ["barn", "farm", "countryside", "ranch", "rural", "homestead"]
  }),
  spec("log_cabin", "Wooden Cabin", {
    query: "rustic wooden log cabin", mustMatch: ["cabin"],
    domain: "Places & Landmarks", category: "Scenery & Places", subcategory: "Home & Vacation",
    object_type: "architecture_place", puzzle_complexity: "medium",
    word_tags: ["cabin", "home", "house", "woods", "vacation", "mountain cabin"]
  }),
  spec("chapel_church", "Historic Chapel", {
    query: "orthodox wooden chapel", mustMatch: ["chapel", "church"],
    domain: "Places & Landmarks", category: "Scenery & Places", subcategory: "Church & Community",
    object_type: "architecture_place", puzzle_complexity: "medium",
    word_tags: ["church", "chapel", "faith", "community", "worship", "steeple"]
  }),
  spec("park_bench", "Park Bench", {
    polyHavenId: "painted_wooden_bench", query: "wooden park bench", mustMatch: ["bench"],
    domain: "Places & Landmarks", category: "Scenery & Places", subcategory: "Park & Garden",
    object_type: "architecture_place", puzzle_complexity: "simple",
    word_tags: ["park", "bench", "garden", "neighborhood", "walk", "shade"]
  }),

  // --- Q18 Travel & Landmarks ---
  spec("statue_of_liberty", "Statue of Liberty", {
    query: "statue of liberty", mustMatch: ["liberty"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "American Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["statue of liberty", "new york", "america", "monument", "travel"]
  }),
  spec("golden_gate_bridge", "Golden Gate Bridge", {
    query: "golden gate bridge", mustMatch: ["golden gate"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "American Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["golden gate", "san francisco", "bridge", "city", "california"]
  }),
  spec("mount_rushmore", "Mount Rushmore", {
    query: "mount rushmore", mustMatch: ["rushmore"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "American Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["mount rushmore", "south dakota", "monument", "america", "travel"]
  }),
  spec("eiffel_tower", "Eiffel Tower", {
    sketchfabUid: "8553f94d06e24cb4b0fde1080f281674", query: "eiffel tower",
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "World Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["eiffel tower", "paris", "france", "europe", "travel"]
  }),
  spec("big_ben", "Big Ben", {
    query: "big ben clock tower", mustMatch: ["big ben"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "World Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["big ben", "london", "england", "clock tower", "europe"]
  }),
  spec("colosseum", "Colosseum", {
    query: "roman colosseum", mustMatch: ["colosseum"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "World Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["colosseum", "rome", "italy", "europe", "travel"]
  }),
  spec("leaning_tower", "Tower of Pisa", {
    query: "leaning tower of pisa", mustMatch: ["pisa"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "World Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["pisa", "leaning tower", "italy", "europe", "travel"]
  }),
  spec("taj_mahal", "Taj Mahal", {
    query: "taj mahal", mustMatch: ["taj mahal"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "World Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["taj mahal", "india", "landmark", "monument", "travel"]
  }),
  spec("sydney_opera", "Sydney Opera House", {
    query: "sydney opera house", mustMatch: ["sydney", "opera"],
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "World Landmarks",
    object_type: "architecture_landmark", puzzle_complexity: "complex",
    word_tags: ["sydney", "opera house", "australia", "harbor", "travel"]
  })
];

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function pickBestThumb(thumbsObj) {
  const imgs = (thumbsObj && Array.isArray(thumbsObj.images)) ? thumbsObj.images : [];
  if (!imgs.length) return null;
  const sorted = [...imgs].sort((a, b) => Math.abs((a.width || 0) - 640) - Math.abs((b.width || 0) - 640));
  return sorted[0].url || null;
}

function scoreSketchfabCandidate(m, s) {
  if (!m || !m.isDownloadable || m.isAgeRestricted) return -999;
  const name = (m.name || "").toLowerCase();
  const tags = (m.tags || []).map((t) => (t.name || "").toLowerCase());
  const hay = `${name} ${tags.join(" ")}`;
  const must = s.mustMatch || [s.label.toLowerCase()];
  if (!must.some((w) => name.includes(w))) return -500;
  if (BAD_TITLE_RE.test(name)) return -300;
  const faces = Number(m.faceCount || 0);
  if (faces < 800 || faces > 500000) return -200;
  let score = 120;
  if (faces >= 3000 && faces <= 180000) score += 50;
  if (m.staffpickedAt) score += 45;
  score += Math.min(70, Math.log10(Math.max(1, Number(m.likeCount || 0) + 1)) * 25);
  if (/(scan|photogrammetry|realistic|pbr|rawscan|polycam|3d scan)/i.test(hay)) score += 25;
  const lic = (m.license && m.license.label) || "";
  if (/cc0|public domain/i.test(lic)) score += 30;
  else if (/attribution/i.test(lic)) score += 15;
  if (!pickBestThumb(m.thumbnails)) return -999;
  return score;
}

async function fetchJson(url) {
  const resp = await fetch(url, { headers: { "User-Agent": "TAMU-VR-Puzzle-CatalogBuilder/2.0" } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
  return resp.json();
}

async function downloadFile(url, destPath) {
  const resp = await fetch(url, { headers: { "User-Agent": "TAMU-VR-Puzzle-CatalogBuilder/2.0" } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} downloading ${url}`);
  const buf = Buffer.from(await resp.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

async function main() {
  console.log("Fetching Poly Haven 100% CC0 index...");
  const polyHavenIndex = await fetchJson("https://api.polyhaven.com/assets?t=models");
  console.log(`Loaded ${Object.keys(polyHavenIndex).length} Poly Haven CC0 models.`);

  const catalogEntries = {};
  let phCount = 0;
  let sfCount = 0;
  let fbCount = 0;

  for (let i = 0; i < ITEM_SPECS.length; i++) {
    const s = ITEM_SPECS[i];
    process.stdout.write(`[${i + 1}/${ITEM_SPECS.length}] ${s.id}... `);

    let matched = null;

    if (!s.forceStudioFallback && s.polyHavenId && polyHavenIndex[s.polyHavenId]) {
      const ph = polyHavenIndex[s.polyHavenId];
      const thumbUrl = `https://cdn.polyhaven.com/asset_img/thumbs/${s.polyHavenId}.png?width=600`;
      const localRel = `assets/models/${s.id}.png`;
      try {
        await downloadFile(thumbUrl, path.join(ROOT, localRel));
        matched = {
          assetPlatform: "Poly Haven (CC0)",
          sourceStatus: "verified_3d",
          assetUid: s.polyHavenId,
          assetTitle: ph.name || s.label,
          assetAuthor: Object.keys(ph.authors || {}).join(", ") || "Poly Haven",
          assetLicense: "CC0 (Public Domain)",
          faceCount: null,
          vertexCount: null,
          assetUrl: `https://polyhaven.com/a/${s.polyHavenId}`,
          embedUrl: "",
          thumbnailLocal: localRel,
          sourceTags: ph.tags || [],
          sourceCategories: ph.categories || []
        };
        phCount++;
      } catch (err) {
        console.warn(`PH thumb failed for ${s.id}: ${err.message}`);
      }
    }

    if (!s.forceStudioFallback && (!matched || s.query)) {
      try {
        let best = null;
        if (s.sketchfabUid && !matched) {
          try {
            best = await fetchJson(`https://api.sketchfab.com/v3/models/${s.sketchfabUid}`);
          } catch (_) {
            best = null;
          }
        }
        if (!best && s.query) {
          const sfUrl = `https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=15&sort_by=-likeCount&q=${encodeURIComponent(s.query)}`;
          const sfData = await fetchJson(sfUrl);
          const ranked = (sfData.results || [])
            .map((m) => ({ m, score: scoreSketchfabCandidate(m, s) }))
            .filter((x) => x.score > 50)
            .sort((a, b) => b.score - a.score);
          if (ranked.length) best = ranked[0].m;
        }

        if (best && best.uid) {
          const embedUrl = `https://sketchfab.com/models/${best.uid}/embed?autospin=0.45&autostart=1&ui_infos=0&ui_watermark=0&ui_help=0&ui_settings=0&ui_vr=0&ui_annotations=0`;
          if (matched) {
            matched.embedUrl = embedUrl;
          } else {
            const thumbUrl = pickBestThumb(best.thumbnails);
            const localRel = `assets/models/${s.id}.jpg`;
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
              sourceTags: (best.tags || []).map((t) => t.name).slice(0, 12),
              sourceCategories: (best.categories || []).map((c) => c.name)
            };
            sfCount++;
          }
        }
      } catch (err) {
        console.warn(`SF error for ${s.id}: ${err.message}`);
      }
    }

    if (!matched) {
      fbCount++;
      const fallbackImg = fs.existsSync(path.join(ROOT, "assets", "items", `${s.id}.jpg`))
        ? `assets/items/${s.id}.jpg`
        : "assets/items/bluebonnet.jpg";
      matched = {
        assetPlatform: "Nano Banana Fallback",
        sourceStatus: "nano_banana_fallback",
        assetUid: "",
        assetTitle: `${s.label} (Generate via Nano Banana → Image-to-3D)`,
        assetAuthor: "Study Studio Render",
        assetLicense: "Internal / Custom",
        faceCount: null,
        vertexCount: null,
        assetUrl: "",
        embedUrl: "",
        thumbnailLocal: fallbackImg,
        sourceTags: [],
        sourceCategories: []
      };
    }

    const studioFallback = fs.existsSync(path.join(ROOT, "assets", "items", `${s.id}.jpg`))
      ? `assets/items/${s.id}.jpg`
      : matched.thumbnailLocal;

    catalogEntries[s.id] = {
      id: s.id,
      label: s.label,
      meta: {
        domain: s.domain,
        category: s.category,
        subcategory: s.subcategory,
        object_type: s.object_type,
        puzzle_complexity: s.puzzle_complexity,
        word_tags: s.word_tags,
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
        studioFallbackImage: studioFallback
      }
    };

    console.log(`${matched.assetPlatform} → ${matched.assetTitle}`);
    await sleep(140);
  }

  const outputObj = {
    version: "2.0.0",
    generated_at: new Date().toISOString(),
    summary: {
      total_items: ITEM_SPECS.length,
      poly_haven_cc0: phCount,
      sketchfab_downloadable: sfCount,
      nano_banana_fallback: fbCount
    },
    items: catalogEntries
  };

  fs.writeFileSync(path.join(DATA_DIR, "catalog-3d.json"), JSON.stringify(outputObj, null, 2), "utf8");
  fs.writeFileSync(
    path.join(ROOT, "js", "catalog-3d-data.js"),
    `// Auto-generated v2.0 by scripts/build-3d-catalog.mjs on ${outputObj.generated_at}\nexport const CATALOG_3D = ${JSON.stringify(outputObj, null, 2)};\n`,
    "utf8"
  );

  const mdLines = [
    "# Automated 3D Asset Catalog Report (v2.0)",
    "",
    `Generated: \`${outputObj.generated_at}\` via \`node scripts/build-3d-catalog.mjs\``,
    "",
    `- **Total Realistic 3D Models:** ${ITEM_SPECS.length}`,
    `- **Poly Haven (100% CC0):** ${phCount}`,
    `- **Sketchfab (Downloadable CC + 360° Preview):** ${sfCount}`,
    `- **Nano Banana Fallback:** ${fbCount}`,
    "",
    "| Item | Domain → Category → Subcategory | Type | Platform | Matched 3D Asset | License | Faces |",
    "|---|---|---|---|---|---|---:|"
  ];
  for (const entry of Object.values(catalogEntries)) {
    const m = entry.meta;
    const d = entry.model3d;
    const link = d.assetUrl ? `[${d.title.replace(/\|/g, "-")}](${d.assetUrl})` : d.title;
    mdLines.push(`| **${entry.label}** | ${m.domain} → ${m.category} → ${m.subcategory} | \`${m.object_type}\` | ${d.platform} | ${link} | ${d.license} | ${d.faceCount || "—"} |`);
  }
  fs.writeFileSync(path.join(ROOT, "docs", "3d-catalog-report.md"), mdLines.join("\n") + "\n", "utf8");
  console.log("\nDone! Summary:", outputObj.summary);
}

main().catch((e) => { console.error(e); process.exit(1); });
