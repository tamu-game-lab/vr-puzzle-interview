/**
 * Participant Preference Interview — Catalog, Verbatim Protocol Questions (v0.9.1),
 * Akinator High→Low Visual Trees (strictly <= 4 cards per screen), and Multi-Platform 3D Sources.
 *
 * Sources tracked per object:
 *  - Fab.com (verified /listings/ URLs + filtered realistic FBX/GLB search URLs)
 *  - Sketchfab (free downloadable interactive 3D models & photogrammetry scans)
 *  - Poly Haven (100% CC0 photorealistic PBR scans)
 *  - Nano Banana + Image-to-3D fallback prompt (last resort when no 3D scan matches)
 */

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

function item(def) {
  const q = def.searchQuery || def.label;
  return {
    id: def.id,
    label: def.label,
    shortDesc: def.shortDesc || "",
    image: `assets/items/${def.image}`,
    sfx: def.sfx || "food",
    status: def.status || "verified_3d", // verified_3d | search_3d | nano_banana_fallback
    bestPlatform: def.bestPlatform || "Fab / Sketchfab",
    fabUrl: def.fabUrl || buildFabSearchUrl(q),
    fabTitle: def.fabTitle || `Search Fab: ${q}`,
    sketchfabUrl: def.sketchfabUrl || buildSketchfabSearchUrl(q),
    polyHavenUrl: def.polyHavenUrl || buildPolyHavenSearchUrl(q),
    nanoBananaPrompt: buildNanoBananaPrompt(def.label, def.promptHint || "")
  };
}

/**
 * Master visual object catalog.
 * Swap any image later by replacing assets/items/<name>.jpg with an exact render of your chosen 3D model.
 */
export const ITEMS = {
  // ---- Foods & Meals ----
  cheeseburger: item({
    id: "cheeseburger",
    label: "Cheeseburger",
    shortDesc: "Classic grilled burger with cheese",
    image: "cheeseburger.jpg",
    sfx: "food",
    bestPlatform: "Fab (Free PBR)",
    fabTitle: "Gourmet Cheeseburger and Crispy Fries | PBR LODs (Free, CC-BY)",
    fabUrl: "https://www.fab.com/listings/b8b57837-b085-41b0-a7cd-e1c9b61514ce"
  }),
  pizza: item({
    id: "pizza",
    label: "Pepperoni Pizza",
    shortDesc: "Whole baked pizza on a board",
    image: "pizza.jpg",
    sfx: "food",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Pizza (lyoshko, $3.99) or Pizza in Box ($14.99)",
    fabUrl: "https://www.fab.com/listings/cbe183e4-d1d1-4173-82d3-3a4792f0dfda"
  }),
  tacos: item({
    id: "tacos",
    label: "Crisp Tacos",
    shortDesc: "Classic Mexican beef tacos",
    image: "tacos.jpg",
    sfx: "food",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Taco 3D Model (THE 3D OUTLET, $0.99)",
    fabUrl: "https://www.fab.com/listings/762cbef0-8410-443a-9a23-470377fe310a"
  }),
  tamales: item({
    id: "tamales",
    label: "Handmade Tamales",
    shortDesc: "Corn-husk holiday tamales",
    image: "tamales.jpg",
    sfx: "food",
    status: "nano_banana_fallback",
    bestPlatform: "Sketchfab / Nano Banana Fallback",
    fabTitle: "No realistic single tamale on Fab — check Sketchfab or Nano Banana + Image-to-3D",
    searchQuery: "mexican tamales food"
  }),
  steak_bbq: item({
    id: "steak_bbq",
    label: "Grilled Steak",
    shortDesc: "Hearty seared steak on wood board",
    image: "steak_bbq.jpg",
    sfx: "food",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Grilled Beef Steak 2 (3dror) / Smoked Meat (Quixel Megascans Free)",
    fabUrl: "https://www.fab.com/listings/45727ccd-454a-438d-af23-07a2215affe8"
  }),
  bbq_ribs: item({
    id: "bbq_ribs",
    label: "BBQ Ribs & Brisket",
    shortDesc: "Smoky barbecue ribs platter",
    image: "bbq_ribs.jpg",
    sfx: "food",
    bestPlatform: "Fab (Free Megascans alt)",
    fabTitle: "Smoked Meat (Quixel Megascans, Free) or Grilled Ribs ($11.99)",
    fabUrl: "https://www.fab.com/listings/84cadf6c-5a98-4e70-b931-4c31df3a7e47",
    searchQuery: "bbq ribs smoked meat"
  }),
  ramen: item({
    id: "ramen",
    label: "Ramen Noodle Bowl",
    shortDesc: "Warm bowl of noodles and broth",
    image: "ramen.jpg",
    sfx: "food",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Ramen Bowl - Game Ready (Junagara, $3.99)",
    fabUrl: "https://www.fab.com/listings/c3f7d846-b48c-4d6d-a0c0-c67b875e38fa"
  }),
  sushi_plate: item({
    id: "sushi_plate",
    label: "Sushi Platter",
    shortDesc: "Assorted nigiri and maki rolls",
    image: "sushi_plate.jpg",
    sfx: "food",
    bestPlatform: "Fab (Free PBR)",
    fabTitle: "Gourmet Japanese Sushi Nigiri and Maki Set | PBR LODs (Free)",
    fabUrl: "https://www.fab.com/listings/c8f4e4ee-61d8-4959-82e2-1838b88ae7f6"
  }),
  roast_turkey: item({
    id: "roast_turkey",
    label: "Roast Turkey",
    shortDesc: "Golden Thanksgiving holiday turkey",
    image: "roast_turkey.jpg",
    sfx: "food",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Roast Turkey (ToadYaSo $6.99 / Abrams Design $9.99)",
    fabUrl: "https://www.fab.com/listings/560608f0-c72c-4733-a02f-aa29f63b2a54"
  }),
  pasta_italian: item({
    id: "pasta_italian",
    label: "Spaghetti & Pasta",
    shortDesc: "Warm Italian pasta dinner",
    image: "pasta_italian.jpg",
    sfx: "food",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "spaghetti pasta bowl"
  }),
  fried_chicken: item({
    id: "fried_chicken",
    label: "Roast & Fried Chicken",
    shortDesc: "Golden crispy home-style chicken",
    image: "fried_chicken.jpg",
    sfx: "food",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Roast Chicken (3dror)",
    fabUrl: "https://www.fab.com/listings/b0bec4b0-8413-46ef-a8b3-d456fde4b5b5"
  }),

  // ---- Desserts, Snacks & Drinks ----
  apple_pie: item({
    id: "apple_pie",
    label: "Apple Pie",
    shortDesc: "Homemade golden lattice-crust pie",
    image: "apple_pie.jpg",
    sfx: "oven",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Apple Pie on Plate (3dror) / Sketchfab pie scans",
    fabUrl: "https://www.fab.com/listings/1ef9e4af-8ddd-4f96-b264-7f2324fd1c75"
  }),
  pecan_pie: item({
    id: "pecan_pie",
    label: "Pecan or Pumpkin Pie",
    shortDesc: "Classic holiday baked pie",
    image: "pecan_pie.jpg",
    sfx: "oven",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "pumpkin pecan pie"
  }),
  birthday_cake: item({
    id: "birthday_cake",
    label: "Celebration Cake",
    shortDesc: "Frosted layer cake with berries",
    image: "birthday_cake.jpg",
    sfx: "oven",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Birthday Cake (Abrams Design, $9.99)",
    fabUrl: "https://www.fab.com/listings/63ae6a93-1361-4491-87c3-08d0493fd0c8"
  }),
  chocolate_cake: item({
    id: "chocolate_cake",
    label: "Chocolate Cake",
    shortDesc: "Rich frosted chocolate cake",
    image: "chocolate_cake.jpg",
    sfx: "oven",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Chocolate Cake (3dror) / Free low-poly alt",
    fabUrl: "https://www.fab.com/listings/f4c3f2da-5424-4e13-bd24-205e1945d928"
  }),
  ice_cream_cone: item({
    id: "ice_cream_cone",
    label: "Ice Cream Cone",
    shortDesc: "Waffle cone with two scoops",
    image: "ice_cream_cone.jpg",
    sfx: "oven",
    bestPlatform: "Fab (Free PBR)",
    fabTitle: "Waffle Ice Cream Cone with Melting Scoops | PBR LODs (Free)",
    fabUrl: "https://www.fab.com/listings/d332db38-2281-44ef-9ac0-0dc946a3bc1a"
  }),
  glazed_donuts: item({
    id: "glazed_donuts",
    label: "Donuts & Cookies",
    shortDesc: "Fresh glazed bakery treats",
    image: "glazed_donuts.jpg",
    sfx: "oven",
    bestPlatform: "Fab (Free PBR)",
    fabTitle: "Assorted Glazed and Frosted Donuts Box | PBR LODs (Free)",
    fabUrl: "https://www.fab.com/listings/8628067a-8ad1-418c-88f3-6c01ed6bbf68"
  }),
  coffee_mug: item({
    id: "coffee_mug",
    label: "Coffee Mug",
    shortDesc: "Warm ceramic mug of fresh coffee",
    image: "coffee_mug.jpg",
    sfx: "drink",
    bestPlatform: "Poly Haven (CC0) / Fab",
    fabTitle: "Coffee Mug (chroma3d $3.99) + Poly Haven CC0 mugs",
    fabUrl: "https://www.fab.com/listings/91c29cec-b886-4375-9235-2e8ce9cfb6eb",
    searchQuery: "coffee mug"
  }),
  teapot: item({
    id: "teapot",
    label: "Teapot & Teacup",
    shortDesc: "Classic glazed ceramic teapot",
    image: "teapot.jpg",
    sfx: "drink",
    bestPlatform: "Fab (Free) / Poly Haven",
    fabTitle: "Teapot (dimension Dazzle, Free) / Ceramic Teapot ($7.99)",
    fabUrl: "https://www.fab.com/listings/69c9706d-4800-46dd-872a-88b01ec0bc9b"
  }),
  iced_tea_lemonade: item({
    id: "iced_tea_lemonade",
    label: "Iced Tea or Lemonade",
    shortDesc: "Tall cold glass with ice & lemon",
    image: "iced_tea_lemonade.jpg",
    sfx: "drink",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "iced tea lemonade glass"
  }),
  classic_soda: item({
    id: "classic_soda",
    label: "Classic Soda Bottle",
    shortDesc: "Cold fizzy soda or root beer",
    image: "classic_soda.jpg",
    sfx: "drink",
    status: "search_3d",
    bestPlatform: "Sketchfab / Poly Haven",
    searchQuery: "vintage glass soda bottle"
  }),

  // ---- Sports, Logos & Emblems ----
  football_helmet: item({
    id: "football_helmet",
    label: "Football Helmet",
    shortDesc: "Classic helmet & leather football",
    image: "football_helmet.jpg",
    sfx: "sports",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "American Football Helmet (Studio-Lab, $9.99)",
    fabUrl: "https://www.fab.com/listings/e5a41a25-58d9-44ce-867a-295d1fad079a"
  }),
  baseball_glove: item({
    id: "baseball_glove",
    label: "Baseball Glove & Ball",
    shortDesc: "Leather mitt with stitched baseball",
    image: "baseball_glove.jpg",
    sfx: "sports",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Baseball Glove (PackDev $2.99) + Baseball (Studio-Lab $4.99)",
    fabUrl: "https://www.fab.com/listings/f4bb818a-6073-4543-a8e2-1ec4717e95e3"
  }),
  basketball: item({
    id: "basketball",
    label: "Basketball",
    shortDesc: "Classic orange pebbled basketball",
    image: "basketball.jpg",
    sfx: "sports",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Basketball Ball (chroma3d $5.99 / Studio-Lab $4.99)",
    fabUrl: "https://www.fab.com/listings/d43c7f30-c8d9-4983-8a93-b564f2662471"
  }),
  soccer_ball: item({
    id: "soccer_ball",
    label: "Soccer Ball",
    shortDesc: "Classic black-and-white ball",
    image: "soccer_ball.jpg",
    sfx: "sports",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Football / Soccer Ball (Studio-Lab, $1.99)",
    fabUrl: "https://www.fab.com/listings/caacd90d-fd6f-4a32-bfff-ae1df17e752a"
  }),
  american_flag: item({
    id: "american_flag",
    label: "American Flag",
    shortDesc: "Stars & Stripes tabletop flag",
    image: "american_flag.jpg",
    sfx: "emblem",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "American Flag (Studio-Lab $2.99 / RenderX $6.99)",
    fabUrl: "https://www.fab.com/listings/9c77f08e-32f5-4880-8cc7-c25d68e72150"
  }),
  texas_flag: item({
    id: "texas_flag",
    label: "Texas Lone Star Flag",
    shortDesc: "Sculpted Lone Star plaque",
    image: "texas_flag.jpg",
    sfx: "emblem",
    status: "nano_banana_fallback",
    bestPlatform: "Sketchfab / Nano Banana Fallback",
    fabTitle: "Only low-poly flag on Fab — check Sketchfab or Nano Banana + Image-to-3D",
    searchQuery: "texas state flag emblem"
  }),
  bluebonnet: item({
    id: "bluebonnet",
    label: "Texas Bluebonnets",
    shortDesc: "Blue & white state wildflower",
    image: "bluebonnet.jpg",
    sfx: "nature",
    status: "nano_banana_fallback",
    bestPlatform: "Nano Banana + Image-to-3D",
    fabTitle: "No realistic bluebonnet on Fab — ideal Nano Banana + Image-to-3D model",
    searchQuery: "bluebonnet lupine flower"
  }),

  // ---- Meaningful Objects & Vehicles ----
  acoustic_guitar: item({
    id: "acoustic_guitar",
    label: "Acoustic Guitar",
    shortDesc: "Warm wooden acoustic guitar",
    image: "acoustic_guitar.jpg",
    sfx: "object",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Wooden Acoustic Guitar (Shark Games $2.99 / Studio-Lab $4.99)",
    fabUrl: "https://www.fab.com/listings/af1659ac-4789-4856-945f-0698f26b3145"
  }),
  vintage_camera: item({
    id: "vintage_camera",
    label: "Vintage Film Camera",
    shortDesc: "Classic 35mm silver & black camera",
    image: "vintage_camera.jpg",
    sfx: "object",
    bestPlatform: "Poly Haven (CC0) / Fab",
    fabTitle: "Vintage Camera Leica I (A.R Studio, $5.99) + Poly Haven cameras",
    fabUrl: "https://www.fab.com/listings/2cd13ba2-7089-44b2-b5db-301c6edbb4c7",
    searchQuery: "vintage camera"
  }),
  sewing_machine: item({
    id: "sewing_machine",
    label: "Vintage Sewing Machine",
    shortDesc: "Classic black & gold sewing machine",
    image: "sewing_machine.jpg",
    sfx: "object",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Eighties Sewing Machine Set (Dekogon Studios, $5.99)",
    fabUrl: "https://www.fab.com/listings/9f241467-3b17-4611-968d-79709e15c1d1"
  }),
  fishing_rod: item({
    id: "fishing_rod",
    label: "Fishing Rod & Tackle Box",
    shortDesc: "Classic reel and tackle box",
    image: "fishing_rod.jpg",
    sfx: "object",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "fishing rod reel tackle box"
  }),
  pocket_watch: item({
    id: "pocket_watch",
    label: "Antique Pocket Watch",
    shortDesc: "Brass keepsake watch & chain",
    image: "pocket_watch.jpg",
    sfx: "object",
    status: "search_3d",
    bestPlatform: "Sketchfab / Poly Haven",
    searchQuery: "antique brass pocket watch"
  }),
  pickup_truck: item({
    id: "pickup_truck",
    label: "Vintage Pickup Truck",
    shortDesc: "Classic 1950s red pickup truck",
    image: "pickup_truck.jpg",
    sfx: "vehicle",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "1980s Classic Pickup Truck (andersonfo, $3.99) / Retro Pickup",
    fabUrl: "https://www.fab.com/listings/bd5df33f-8138-4aa8-95ea-9cb1d42319a5"
  }),
  classic_car: item({
    id: "classic_car",
    label: "Classic Vintage Car",
    shortDesc: "1960s convertible cruiser",
    image: "classic_car.jpg",
    sfx: "vehicle",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "1960s classic vintage car"
  }),
  classic_motorcycle: item({
    id: "classic_motorcycle",
    label: "Classic Motorcycle",
    shortDesc: "Chrome vintage cruiser bike",
    image: "classic_motorcycle.jpg",
    sfx: "vehicle",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Classic Motorcycle (QLEE) / Sketchfab vintage cruiser scans",
    fabUrl: "https://www.fab.com/listings/8bd5019c-10f1-4559-9b23-5d931c98f189"
  }),
  vintage_tractor: item({
    id: "vintage_tractor",
    label: "Classic Farm Tractor",
    shortDesc: "Green & yellow vintage tractor",
    image: "vintage_tractor.jpg",
    sfx: "vehicle",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "vintage farm tractor"
  }),

  // ---- Animals, Pets & Nature ----
  golden_retriever: item({
    id: "golden_retriever",
    label: "Golden Retriever Dog",
    shortDesc: "Friendly golden family dog",
    image: "golden_retriever.jpg",
    sfx: "nature",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Dog Golden Retriever (Phili3d, $8.99)",
    fabUrl: "https://www.fab.com/listings/ef7ff00b-de69-46c1-aec1-c343534b543a"
  }),
  tabby_cat: item({
    id: "tabby_cat",
    label: "Striped Tabby Cat",
    shortDesc: "Cozy sitting tabby cat",
    image: "tabby_cat.jpg",
    sfx: "nature",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Tabby Cat Realistic PBR (TATSTUDIOS, $1.99)",
    fabUrl: "https://www.fab.com/listings/f851131e-9959-4e74-932c-821940caf716"
  }),
  cardinal_bird: item({
    id: "cardinal_bird",
    label: "Red Cardinal Bird",
    shortDesc: "Bright crimson backyard bird",
    image: "cardinal_bird.jpg",
    sfx: "nature",
    bestPlatform: "Fab (Free Robin alt)",
    fabTitle: "Realistic Cardinal Bird ($3.99) / Eurasian Robin Songbird (Free)",
    fabUrl: "https://www.fab.com/listings/27f5a7f9-4b18-41f6-b0a8-f7b522dc2e66"
  }),
  horse: item({
    id: "horse",
    label: "Chestnut Horse",
    shortDesc: "Proud quarter horse sculpture",
    image: "horse.jpg",
    sfx: "nature",
    status: "search_3d",
    bestPlatform: "Sketchfab / Smithsonian 3D",
    searchQuery: "realistic standing horse"
  }),
  red_rose: item({
    id: "red_rose",
    label: "Red Garden Rose",
    shortDesc: "Blooming velvety red rose",
    image: "red_rose.jpg",
    sfx: "nature",
    bestPlatform: "Fab (Free Photogrammetry)",
    fabTitle: "Wet Red Rose Photogrammetry (Max Good, Free)",
    fabUrl: "https://www.fab.com/listings/65c85f8d-ca11-40d8-86fd-e5f5938cc101"
  }),
  sunflower: item({
    id: "sunflower",
    label: "Golden Sunflower",
    shortDesc: "Bright yellow garden sunflower",
    image: "sunflower.jpg",
    sfx: "nature",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Sunflower (Studio-Lab, $4.99)",
    fabUrl: "https://www.fab.com/listings/a8b0f3b3-4ad2-4c3f-9ea0-d4f3274c7364"
  }),
  oak_tree: item({
    id: "oak_tree",
    label: "Spreading Oak Tree",
    shortDesc: "Shady Southern oak tree diorama",
    image: "oak_tree.jpg",
    sfx: "nature",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Oak Tree (Studio-Lab, $4.99) / HighPoly Pine Tree 2",
    fabUrl: "https://www.fab.com/listings/63f524ff-eb58-4034-889f-f65d5bdaa835"
  }),

  // ---- Scenery, Places & Landmarks ----
  cozy_cottage: item({
    id: "cozy_cottage",
    label: "Country Home & Porch",
    shortDesc: "Welcoming home with front porch",
    image: "cozy_cottage.jpg",
    sfx: "place",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "cozy country cottage house porch"
  }),
  mountain_lake: item({
    id: "mountain_lake",
    label: "Mountains & Lake",
    shortDesc: "Calm blue lake and snowy peaks",
    image: "mountain_lake.jpg",
    sfx: "nature",
    status: "search_3d",
    bestPlatform: "Sketchfab / Fab",
    searchQuery: "mountain lake landscape diorama"
  }),
  lighthouse: item({
    id: "lighthouse",
    label: "Coastal Lighthouse",
    shortDesc: "Red-and-white seaside lighthouse",
    image: "lighthouse.jpg",
    sfx: "place",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Lighthouse (Gattalupa $11.99 / SpatialNeglect $12.99)",
    fabUrl: "https://www.fab.com/listings/6388a67e-6b26-454d-b69a-de60ba85d0ae"
  }),
  statue_of_liberty: item({
    id: "statue_of_liberty",
    label: "Statue of Liberty",
    shortDesc: "Iconic New York harbor landmark",
    image: "statue_of_liberty.jpg",
    sfx: "place",
    bestPlatform: "Fab / Smithsonian / Sketchfab",
    fabTitle: "Statue Of Liberty (Studio-Lab, $19.99) + Free Sketchfab scans",
    fabUrl: "https://www.fab.com/listings/22579288-5fd1-4495-a46e-c5ae0bbdc88a"
  }),
  golden_gate_bridge: item({
    id: "golden_gate_bridge",
    label: "Golden Gate Bridge",
    shortDesc: "Famous red suspension bridge",
    image: "golden_gate_bridge.jpg",
    sfx: "place",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Golden Gate Bridge (ZhengJie, $9.99) / Wood Bridge (Free)",
    fabUrl: "https://www.fab.com/listings/b0e862f0-a377-4334-bd84-4cae1cfbf202"
  }),
  eiffel_tower: item({
    id: "eiffel_tower",
    label: "Eiffel Tower",
    shortDesc: "Classic Paris landmark model",
    image: "eiffel_tower.jpg",
    sfx: "place",
    bestPlatform: "Fab / Sketchfab",
    fabTitle: "Eiffel Tower 4K PBR (Helion Artworks, $29.99) + Free Sketchfab scans",
    fabUrl: "https://www.fab.com/listings/baebab5b-5a8e-4004-8301-7c04befa4359"
  })
};

/**
 * Optional Section B (Brief Background Questions — PDF page 2).
 * OFF by default so the app focuses strictly on Appendix A1 + P-01.
 * Enable via Interviewer Setup toggle or URL `?include_bg=1` to pitch the full pre-content stage.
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
      { id: "never", label: "Never", shortDesc: "Rarely or never do puzzles" },
      { id: "less_monthly", label: "Less than monthly", shortDesc: "A few times a year" },
      { id: "monthly", label: "Monthly", shortDesc: "About once a month" },
      { id: "weekly", label: "Weekly", shortDesc: "About once a week" },
      { id: "daily", label: "Daily or almost daily", shortDesc: "Every day or most days" },
      { id: "prefer_not", label: "Prefer not to answer", shortDesc: "Skip this question" }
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
      { id: "left", label: "Left hand", shortDesc: "Usually pick up with left" },
      { id: "right", label: "Right hand", shortDesc: "Usually pick up with right" },
      { id: "either", label: "Either or both", shortDesc: "Comfortable using both" },
      { id: "prefer_not", label: "Prefer not to answer", shortDesc: "Skip this question" }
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
      { id: "jigsaw", label: "Jigsaw puzzles", shortDesc: "Tabletop picture puzzles" },
      { id: "word_number", label: "Word or number", shortDesc: "Crosswords, Sudoku, word search" },
      { id: "building_3d", label: "3D or wooden", shortDesc: "Building blocks or models" },
      { id: "none_yet", label: "None before", shortDesc: "First time trying puzzles" }
    ]
  }
];

/**
 * Verbatim Appendix A1 — 18 Questions across 5 Sections.
 *
 * Tree rules:
 *  - High-level `categories` paginate automatically at 3 visual cards + 1 "Not here →" card (= 4 tiles total).
 *  - Clicking a category opens its `children` (specific 3D objects, also strictly <= 4 tiles per screen!).
 *  - Questions with direct visual items (`directItems`) paginate at 3 items + 1 "Not here →" / "Something else" card.
 *  - Every selection adds a concrete candidate object to the participant's P-01 shortlist!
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
    promptHint: "Pick a style of food you enjoy, or tap \"Not here\" to see more.",
    categories: [
      {
        id: "cat_american",
        label: "American & Comfort",
        shortDesc: "Burgers, chicken, steak",
        image: "assets/items/cheeseburger.jpg",
        items: ["cheeseburger", "fried_chicken", "steak_bbq"]
      },
      {
        id: "cat_mexican",
        label: "Mexican & Tex-Mex",
        shortDesc: "Tacos, tamales & more",
        image: "assets/items/tacos.jpg",
        items: ["tacos", "tamales"]
      },
      {
        id: "cat_italian",
        label: "Italian & Pizza",
        shortDesc: "Pizza, spaghetti, pasta",
        image: "assets/items/pizza.jpg",
        items: ["pizza", "pasta_italian"]
      },
      {
        id: "cat_bbq",
        label: "BBQ & Grilled",
        shortDesc: "Ribs, brisket, grilled steak",
        image: "assets/items/steak_bbq.jpg",
        items: ["bbq_ribs", "steak_bbq", "cheeseburger"]
      },
      {
        id: "cat_asian",
        label: "Asian Dishes",
        shortDesc: "Ramen, sushi & noodles",
        image: "assets/items/ramen.jpg",
        items: ["ramen", "sushi_plate"]
      },
      {
        id: "cat_roast",
        label: "Roast & Family Dinners",
        shortDesc: "Roast turkey & home cooking",
        image: "assets/items/roast_turkey.jpg",
        items: ["roast_turkey", "fried_chicken"]
      }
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
    promptHint: "Choose a sweet treat category first.",
    categories: [
      {
        id: "cat_pies",
        label: "Warm Pies",
        shortDesc: "Apple, pecan, pumpkin pie",
        image: "assets/items/apple_pie.jpg",
        items: ["apple_pie", "pecan_pie"]
      },
      {
        id: "cat_cakes",
        label: "Cakes & Cupcakes",
        shortDesc: "Birthday or chocolate cake",
        image: "assets/items/birthday_cake.jpg",
        items: ["birthday_cake", "chocolate_cake"]
      },
      {
        id: "cat_cold_treats",
        label: "Ice Cream & Cold",
        shortDesc: "Cones, scoops, sundaes",
        image: "assets/items/ice_cream_cone.jpg",
        items: ["ice_cream_cone"]
      },
      {
        id: "cat_bakery",
        label: "Donuts & Cookies",
        shortDesc: "Glazed donuts & baked cookies",
        image: "assets/items/glazed_donuts.jpg",
        items: ["glazed_donuts", "apple_pie"]
      }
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
    promptHint: "Tap any drink you enjoy.",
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
    promptHint: "Pick a holiday classic or tell us your family recipe.",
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
    promptHint: "Pick a favorite kind of place or tell us the exact name.",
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
    promptHint: "Pick the sport first — then tell us your team or mascot.",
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
    promptHint: "What kind of school symbol fits best? Tell us the school name too.",
    items: ["football_helmet", "cozy_cottage", "pocket_watch", "texas_flag"]
  },
  {
    id: "Q8",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Is there a company, workplace, club, or community organization whose logo or symbol means something to you?",
    probe: "A former employer, civic club, veterans' group, or community or faith organization.",
    sfx: "emblem",
    mode: "direct",
    promptHint: "Choose a starter idea or tap \"Something else\" to name yours.",
    items: ["american_flag", "cozy_cottage", "vintage_tractor", "teapot"]
  },
  {
    id: "Q9",
    sectionNum: 2,
    sectionTitle: "Logos, Symbols, and Emblems",
    text: "Are there any brands or products you have always liked?",
    probe: "A car brand, tractor, soda, cereal box, or store.",
    sfx: "emblem",
    mode: "direct",
    promptHint: "Pick a type of favorite brand or name one you love.",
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
    promptHint: "Pick any flag or symbol you would enjoy seeing as a puzzle.",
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
    promptHint: "Pick an area of hobbies or keepsakes to explore.",
    categories: [
      {
        id: "cat_music_photo",
        label: "Music & Photography",
        shortDesc: "Guitar, vintage camera",
        image: "assets/items/acoustic_guitar.jpg",
        items: ["acoustic_guitar", "vintage_camera"]
      },
      {
        id: "cat_crafts",
        label: "Sewing & Home Keepsakes",
        shortDesc: "Sewing machine, teapot",
        image: "assets/items/sewing_machine.jpg",
        items: ["sewing_machine", "teapot", "pocket_watch"]
      },
      {
        id: "cat_outdoors",
        label: "Fishing & Outdoors",
        shortDesc: "Fishing rod, tackle box",
        image: "assets/items/fishing_rod.jpg",
        items: ["fishing_rod", "vintage_camera"]
      },
      {
        id: "cat_jewelry",
        label: "Watches & Jewelry",
        shortDesc: "Pocket watch & heirlooms",
        image: "assets/items/pocket_watch.jpg",
        items: ["pocket_watch", "teapot"]
      }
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
    promptHint: "Pick the vehicle closest to your memory — we can note the exact year and color.",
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
    promptHint: "Pick any pets you have had and loved.",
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
    promptHint: "Tap any animals or birds you enjoy.",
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
    promptHint: "Choose favorite flowers or trees — or tell us what you grew.",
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
    promptHint: "Pick your favorite outdoor view (tap \"Not here\" to see more).",
    items: ["lighthouse", "mountain_lake", "fishing_rod", "cozy_cottage", "oak_tree", "golden_gate_bridge"],
    itemLabelsOverride: {
      lighthouse: { label: "Beach & Coast", shortDesc: "Ocean breeze & lighthouse" },
      mountain_lake: { label: "Mountains", shortDesc: "Peaks & scenic views" },
      fishing_rod: { label: "Lake or River", shortDesc: "Calm water & shoreline" },
      cozy_cottage: { label: "Countryside / Farm", shortDesc: "Open fields & home porch" },
      oak_tree: { label: "Forest & Woods", shortDesc: "Tall shady trees" },
      golden_gate_bridge: { label: "City & Bridges", shortDesc: "Skyline & harbor views" }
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
    promptHint: "Pick a place that feels special, or tell us about yours.",
    items: ["cozy_cottage", "oak_tree", "lighthouse", "mountain_lake"],
    itemLabelsOverride: {
      cozy_cottage: { label: "Home or Porch", shortDesc: "Family home & gathering spot" },
      oak_tree: { label: "Park or Garden", shortDesc: "Quiet shady neighborhood park" },
      lighthouse: { label: "Beach Vacation", shortDesc: "Coastal trip & seaside memories" },
      mountain_lake: { label: "Lake or Cabin", shortDesc: "Mountain or lakeside getaway" }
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
    promptHint: "Choose a favorite landmark, or tell us a place you visited.",
    items: ["statue_of_liberty", "golden_gate_bridge", "eiffel_tower", "lighthouse", "mountain_lake"]
  }
];
