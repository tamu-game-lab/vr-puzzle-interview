/**
 * Automated Word-Type & Metadata Categorization Engine + Live Sketchfab 3D Lookup
 *
 * Automatically classifies any chosen catalog object OR free-text custom participant answer into:
 *   - domain            (e.g., "Food & Drink", "Meaningful Objects", "Animals & Nature")
 *   - category          (e.g., "Meals", "Vehicles", "Pets & Animals", "Landmarks")
 *   - subcategory       (e.g., "Mexican & Tex-Mex", "Classic Cars", "Dogs")
 *   - object_type       (machine-readable word type: edible_dish, vehicle, animal_pet, etc.)
 *   - puzzle_complexity ("simple" | "medium" | "complex" — aligned with Neurovert Pools S / M / L)
 *   - visual_attributes (auto-extracted colors, era/style, materials)
 *   - keywords          (clean normalized metadata tags)
 *
 * Also supports 1-click live Sketchfab public v3 downloadable 3D search for custom off-menu items.
 */

import { CATALOG_3D } from "./catalog-3d-data.js";

const COLOR_WORDS = [
  "red", "blue", "green", "yellow", "gold", "golden", "orange", "purple", "pink",
  "white", "black", "brown", "maroon", "burgundy", "silver", "gray", "grey", "tan",
  "cream", "ivory", "navy", "teal", "turquoise", "crimson", "chestnut"
];

const STYLE_WORDS = [
  "vintage", "antique", "classic", "retro", "old", "homemade", "handmade",
  "traditional", "family", "holiday", "southern", "texas", "wooden", "wood",
  "ceramic", "metal", "chrome", "brass", "leather", "glass", "porcelain", "fluffy",
  "small", "miniature", "large", "big", "spotted", "striped"
];

const ONTOLOGY_RULES = [
  // Food & Drink
  {
    re: /\b(pie|cake|cupcake|cookie|cookies|brownie|donut|doughnut|ice cream|sundae|candy|chocolate|fudge|pastry|cobbler|pudding|cinnamon roll|muffin|tart|gelato|sorbet|popcorn|pretzel|snack|treat|dessert)\b/i,
    domain: "Food & Drink", category: "Desserts & Snacks", subcategory: "Sweet Treats & Baking",
    object_type: "edible_dessert", puzzle_complexity: "simple", sfx: "oven"
  },
  {
    re: /\b(coffee|tea|sweet tea|iced tea|lemonade|soda|coke|coca|pepsi|dr pepper|root beer|beer|wine|milkshake|juice|cocoa|hot chocolate|mug|cup|teapot|pitcher|glass|drink|water|espresso|latte)\b/i,
    domain: "Food & Drink", category: "Drinks", subcategory: "Beverages & Drinkware",
    object_type: "vessel_drink", puzzle_complexity: "simple", sfx: "drink"
  },
  {
    re: /\b(burger|cheeseburger|hamburger|pizza|taco|tacos|tamale|tamales|enchilada|burrito|quesadilla|steak|bbq|barbecue|brisket|ribs|chicken|turkey|ham|roast|pasta|spaghetti|lasagna|ramen|sushi|noodle|noodles|dumpling|rice|soup|stew|chili|gumbo|fish|salmon|shrimp|catfish|crab|lobster|pancake|waffle|bacon|eggs|sandwich|salad|bread|biscuit|cornbread|whataburger|chick-fil-a|diner|restaurant|bakery|meal|dish|food)\b/i,
    domain: "Food & Drink", category: "Meals", subcategory: "Entrees & Comfort Food",
    object_type: "edible_dish", puzzle_complexity: "simple", sfx: "food"
  },
  // Logos, Sports, Schools & Symbols
  {
    re: /\b(football|baseball|basketball|soccer|golf|tennis|hockey|nascar|racing|cowboys|texans|astros|rangers|spurs|mavericks|rockets|aggies|longhorns|bears|horned frogs|red raiders|helmet|glove|mitt|bat|ball|jersey|mascot|team|stadium|sport|sports)\b/i,
    domain: "Logos & Symbols", category: "Sports", subcategory: "Teams & Sports Gear",
    object_type: "sports_equipment", puzzle_complexity: "medium", sfx: "sports"
  },
  {
    re: /\b(university|college|school|a&m|tamu|ut|baylor|ttu|tcu|lsu|high school|campus|alumni|graduation|ring|bell tower|band)\b/i,
    domain: "Logos & Symbols", category: "School & College", subcategory: "Campus & Heritage",
    object_type: "emblem_symbol", puzzle_complexity: "medium", sfx: "emblem"
  },
  {
    re: /\b(flag|texas|lone star|american|usa|eagle|emblem|seal|crest|badge|logo|veteran|veterans|army|navy|air force|marines|military|rotary|lions club|elks|vfw|brand|store|h-e-b|heb|buc-ee|cereal|box)\b/i,
    domain: "Logos & Symbols", category: "Flags & Emblems", subcategory: "Symbols & Organizations",
    object_type: "emblem_symbol", puzzle_complexity: "medium", sfx: "emblem"
  },
  // Vehicles
  {
    re: /\b(truck|pickup|car|sedan|coupe|convertible|mustang|corvette|chevy|chevrolet|ford|dodge|buick|cadillac|chrysler|bel air|jeep|van|wagon|motorcycle|harley|chopper|motorbike|scooter|tractor|john deere|boat|sailboat|ship|train|locomotive|airplane|plane|biplane|vehicle)\b/i,
    domain: "Meaningful Objects", category: "Vehicles", subcategory: "Classic Vehicles",
    object_type: "vehicle", puzzle_complexity: "complex", sfx: "vehicle"
  },
  // Musical Instruments & Meaningful Objects
  {
    re: /\b(guitar|piano|violin|fiddle|banjo|trumpet|saxophone|flute|harmonica|drum|drums|ukulele|accordion|organ|radio|record player|jukebox|instrument|music)\b/i,
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Music & Instruments",
    object_type: "musical_instrument", puzzle_complexity: "complex", sfx: "object"
  },
  {
    re: /\b(camera|sewing|quilt|knitting|yarn|crochet|tool|tools|toolbox|hammer|wrench|saw|fishing|rod|reel|tackle|watch|pocket watch|clock|alarm clock|ring|necklace|locket|brooch|jewelry|lamp|lantern|vase|book|bible|bible|chess|cards|typewriter|telephone|binoculars|compass|globe|keepsake|heirloom)\b/i,
    domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Everyday Keepsakes & Tools",
    object_type: "everyday_object", puzzle_complexity: "medium", sfx: "object"
  },
  // Pets, Animals, Birds & Botanicals
  {
    re: /\b(dog|puppy|retriever|labrador|lab|poodle|beagle|collie|shepherd|dachshund|chihuahua|terrier|bulldog|boxer|spaniel|husky|pug|corgi|mutt|hound|cat|kitten|tabby|siamese|calico|persian|kitty|parakeet|parrot|canary|cockatiel|goldfish|hamster|rabbit|bunny|pet)\b/i,
    domain: "Animals & Nature", category: "Pets & Animals", subcategory: "Companion Pets",
    object_type: "animal_pet", puzzle_complexity: "medium", sfx: "nature"
  },
  {
    re: /\b(bird|cardinal|robin|blue jay|hummingbird|mockingbird|owl|eagle|hawk|dove|duck|swan|pelican|flamingo|horse|pony|cow|longhorn|calf|bull|sheep|goat|pig|rooster|hen|chicken|deer|buck|bear|elephant|lion|tiger|wolf|fox|squirrel|butterfly|turtle|dolphin|whale|bass|trout|fish|animal|wildlife)\b/i,
    domain: "Animals & Nature", category: "Pets & Animals", subcategory: "Birds & Wildlife",
    object_type: "animal_wildlife", puzzle_complexity: "medium", sfx: "nature"
  },
  {
    re: /\b(rose|roses|bluebonnet|bluebonnets|sunflower|tulip|daisy|lily|orchid|hydrangea|iris|marigold|hibiscus|magnolia|lavender|azalea|cactus|succulent|flower|flowers|tree|oak|pine|pecan|cypress|maple|willow|palm|cherry blossom|garden|tomato|vegetable|plant|herb|bush|shrub)\b/i,
    domain: "Animals & Nature", category: "Flowers & Trees", subcategory: "Botanicals & Garden",
    object_type: "botanical", puzzle_complexity: "medium", sfx: "nature"
  },
  // Places, Scenery & Landmarks
  {
    re: /\b(statue of liberty|golden gate|eiffel|big ben|colosseum|taj mahal|alamo|capitol|rushmore|washington monument|lincoln memorial|pyramids|grand canyon|yellowstone|yosemite|niagara|bridge|lighthouse|monument|cathedral|tower|castle|windmill|landmark)\b/i,
    domain: "Places & Landmarks", category: "Landmarks", subcategory: "Monuments & Architecture",
    object_type: "architecture_landmark", puzzle_complexity: "complex", sfx: "place"
  },
  {
    re: /\b(beach|ocean|coast|sea|mountain|mountains|lake|river|pond|creek|waterfall|forest|woods|canyon|desert|prairie|meadow|countryside|farm|ranch|city|skyline|park|scenery|island)\b/i,
    domain: "Places & Landmarks", category: "Outdoor Scenery", subcategory: "Natural Landscapes",
    object_type: "landscape_diorama", puzzle_complexity: "medium", sfx: "nature"
  },
  {
    re: /\b(home|house|porch|cottage|cabin|barn|church|chapel|schoolhouse|gazebo|bench|yard|patio|hometown|vacation|gathering|place)\b/i,
    domain: "Places & Landmarks", category: "Special Places", subcategory: "Home & Community",
    object_type: "architecture_place", puzzle_complexity: "medium", sfx: "place"
  }
];

const SECTION_FALLBACK_META = {
  1: { domain: "Food & Drink", category: "Food & Beverages", subcategory: "Custom Food/Drink", object_type: "edible_dish", puzzle_complexity: "simple", sfx: "food" },
  2: { domain: "Logos & Symbols", category: "Logos & Emblems", subcategory: "Custom Symbol/Team", object_type: "emblem_symbol", puzzle_complexity: "medium", sfx: "emblem" },
  3: { domain: "Meaningful Objects", category: "Hobbies & Keepsakes", subcategory: "Custom Keepsake", object_type: "everyday_object", puzzle_complexity: "medium", sfx: "object" },
  4: { domain: "Animals & Nature", category: "Animals & Nature", subcategory: "Custom Nature Item", object_type: "animal_wildlife", puzzle_complexity: "medium", sfx: "nature" },
  5: { domain: "Places & Landmarks", category: "Places & Travel", subcategory: "Custom Place/Landmark", object_type: "architecture_place", puzzle_complexity: "medium", sfx: "place" }
};

export function extractVisualAttributes(text) {
  const lower = String(text || "").toLowerCase();
  const attrs = [];
  for (const c of COLOR_WORDS) {
    if (new RegExp(`\\b${c}\\b`).test(lower)) attrs.push(`color:${c}`);
  }
  for (const s of STYLE_WORDS) {
    if (new RegExp(`\\b${s}\\b`).test(lower)) attrs.push(`attr:${s}`);
  }
  // Extract 4-digit model year if mentioned (e.g., 1967 Mustang)
  const yearMatch = lower.match(/\b(19[2-9]\d|20[0-2]\d)\b/);
  if (yearMatch) attrs.push(`year:${yearMatch[1]}`);
  return [...new Set(attrs)];
}

function tokenizeKeywords(text) {
  const stop = new Set(["a", "an", "the", "my", "our", "of", "in", "on", "at", "to", "for", "and", "or", "with", "from", "like", "very", "favorite"]);
  return [...new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !stop.has(w))
  )].slice(0, 10);
}

/**
 * Automatically categorize any free-text custom item or probe note.
 */
export function categorizeCustomWord(text, questionCtx = null) {
  const clean = String(text || "").trim();
  const lower = clean.toLowerCase();
  const visualAttributes = extractVisualAttributes(clean);
  const tokens = tokenizeKeywords(clean);

  // 1. Check for strong match against existing CATALOG_3D items first
  let bestCatalogMatch = null;
  let bestScore = 0;
  for (const entry of Object.values(CATALOG_3D.items || {})) {
    const tags = entry.meta.word_tags || [];
    let score = 0;
    if (lower.includes(entry.label.toLowerCase())) score += 5;
    for (const tag of tags) {
      if (tag.length >= 3 && new RegExp(`\\b${tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower)) {
        score += tag.includes(" ") ? 4 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCatalogMatch = entry;
    }
  }

  if (bestCatalogMatch && bestScore >= 4) {
    return {
      domain: bestCatalogMatch.meta.domain,
      category: bestCatalogMatch.meta.category,
      subcategory: bestCatalogMatch.meta.subcategory,
      object_type: bestCatalogMatch.meta.object_type,
      puzzle_complexity: bestCatalogMatch.meta.puzzle_complexity,
      visual_attributes: visualAttributes,
      keywords: [...new Set([...tokens, ...(bestCatalogMatch.meta.word_tags || []).slice(0, 5)])],
      matched_catalog_id: bestCatalogMatch.id,
      confidence: "high"
    };
  }

  // 2. Match against structured word-type ontology rules
  for (const rule of ONTOLOGY_RULES) {
    if (rule.re.test(lower)) {
      return {
        domain: rule.domain,
        category: rule.category,
        subcategory: rule.subcategory,
        object_type: rule.object_type,
        puzzle_complexity: rule.puzzle_complexity,
        sfx: rule.sfx,
        visual_attributes: visualAttributes,
        keywords: tokens,
        matched_catalog_id: "",
        confidence: "rule_matched"
      };
    }
  }

  // 3. Fallback cleanly using current question's Appendix A1 section
  const secNum = questionCtx && questionCtx.sectionNum ? questionCtx.sectionNum : 3;
  const fallback = SECTION_FALLBACK_META[secNum] || SECTION_FALLBACK_META[3];
  return {
    domain: fallback.domain,
    category: fallback.category,
    subcategory: fallback.subcategory,
    object_type: fallback.object_type,
    puzzle_complexity: fallback.puzzle_complexity,
    sfx: fallback.sfx,
    visual_attributes: visualAttributes,
    keywords: tokens,
    matched_catalog_id: "",
    confidence: "section_inferred"
  };
}

/**
 * Live public Sketchfab v3 downloadable 3D search (no API key needed!)
 * Used inside the Interviewer Drawer to grab real 3D models & 360° embeds for custom participant entries.
 */
export async function searchLiveSketchfab3D(query, limit = 3) {
  const clean = String(query || "").trim();
  if (!clean) return [];
  const url = `https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=10&sort_by=-likeCount&q=${encodeURIComponent(clean)}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Sketchfab HTTP ${resp.status}`);
  const data = await resp.json();
  const badRe = /\b(pack|collection|bundle|minecraft|roblox|voxel|anime|waifu|nsfw|gore|gun|rifle|weapon)\b/i;

  return (data.results || [])
    .filter((m) => m && m.isDownloadable && !m.isAgeRestricted && !badRe.test(m.name || ""))
    .slice(0, limit)
    .map((m) => {
      const imgs = (m.thumbnails && m.thumbnails.images) || [];
      const sorted = [...imgs].sort((a, b) => Math.abs((a.width || 0) - 600) - Math.abs((b.width || 0) - 600));
      return {
        platform: "Sketchfab (Downloadable)",
        status: "verified_3d",
        uid: m.uid,
        title: m.name,
        author: (m.user && (m.user.displayName || m.user.username)) || "Sketchfab Creator",
        license: (m.license && m.license.label) || "CC Attribution",
        faceCount: m.faceCount || null,
        assetUrl: m.viewerUrl,
        embedUrl: `https://sketchfab.com/models/${m.uid}/embed?autospin=0.45&autostart=1&ui_infos=0&ui_watermark=0&ui_help=0&ui_settings=0&ui_vr=0&ui_annotations=0`,
        thumbUrl: sorted[0] ? sorted[0].url : "",
        sourceTags: (m.tags || []).map((t) => t.name).slice(0, 8)
      };
    });
}
