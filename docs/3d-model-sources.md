# 3D Model Platforms & Asset Sourcing Guide (VR 3D Puzzles)

This guide covers the **best platforms for realistic, interactive 3D models** that import cleanly into Unity (`.glb` / `.fbx`) for VR 3D puzzle slicing — plus how to keep the interview preview thumbnails 100% aligned with the actual VR models so older adults are never surprised in the headset.

---

## 1. Best 3D Model Platforms Beyond Fab & ArtStation

| Platform | Best For | Interactive Web Preview? | Licensing & Cost | Unity Import |
|---|---|---|---|---|
| **[Sketchfab](https://sketchfab.com/3d-models?features=downloadable)** | **#1 for interactive 3D + real photogrammetry scans** (food, pets, vehicles, landmarks, cultural objects) | **Yes — built-in 360° interactive viewer** (and embeddable `<iframe>` + Data API!) | Millions of **Free CC0 / CC-BY** downloadable models | `.glb` / `.gltf` / `.fbx` |
| **[Poly Haven](https://polyhaven.com/models)** | **#1 for zero-risk photorealistic everyday objects** (mugs, cameras, kitchenware, props, plants) | Yes (3D turntable on site) | **100% Free CC0 (Public Domain)** — zero attribution or copyright headaches | `.glb` / `.fbx` / `.blend` |
| **[Fab](https://www.fab.com)** | Unified Epic marketplace (Quixel Megascans free scans + Sketchfab Store PBR models) | Yes (3D inspector on listings) | Free Megascans + Free/Paid PBR (`$1–$30`) | `.fbx` / `.glb` |
| **[Smithsonian 3D](https://3d.si.edu)** | Museum-grade photorealistic scans of American heritage, landmarks, animals, historic objects | Yes (interactive Voyager 3D viewer) | **100% Free CC0 (Public Domain)** | `.glb` / `.obj` |
| **[Poly Pizza](https://poly.pizza)** & **[Quaternius](https://quaternius.com)** | Clean, watertight, chunky geometry when high-poly scans are hard to slice cleanly | Yes | Free CC0 / CC-BY | `.glb` / `.fbx` |
| **Last Resort: Nano Banana → Image-to-3D ([Meshy](https://www.meshy.ai) / [Tripo3D](https://www.tripo3d.ai) / Hunyuan3D)** | Rare or personal items missing from every 3D library (e.g., **Tamales**, **Texas Bluebonnets**, **Grandma's exact dog or teapot**) | Exports `.glb` directly | Free tiers / paid credits | Clean watertight `.glb` ready for Unity slicing! |

> **Why Sketchfab + Poly Haven + Fab together?**
> Every single item chosen in this interview app automatically exports **direct clickable links to Fab, Sketchfab (pre-filtered to Downloadable), AND Poly Haven** into the Google Sheet and Excel CSV — plus an auto-generated **Nano Banana fallback prompt** whenever an object isn't available on 3D libraries.

---

## 2. Verified Fab.com Realistic 3D Listings (Checked Live)

All catalog items below were checked against `fab.com` (`listing_types=3d-model`, `asset_formats=fbx`, `styles=realistic`), with Sketchfab & Poly Haven links also wired into `js/catalog.js`:

| Catalog Item | Status | Verified Fab Listing | Price / Notes |
|---|---|---|---|
| **Cheeseburger** | Verified 3D | [Gourmet Cheeseburger and Crispy Fries \| PBR](https://www.fab.com/listings/b8b57837-b085-41b0-a7cd-e1c9b61514ce) | **Free** (CC-BY, GLB + FBX) |
| **Sushi Platter** | Verified 3D | [Gourmet Japanese Sushi Nigiri and Maki Set \| PBR](https://www.fab.com/listings/c8f4e4ee-61d8-4959-82e2-1838b88ae7f6) | **Free** (PBR LODs) |
| **Ice Cream Cone** | Verified 3D | [Waffle Ice Cream Cone with Melting Scoops \| PBR](https://www.fab.com/listings/d332db38-2281-44ef-9ac0-0dc946a3bc1a) | **Free** (PBR LODs) |
| **Glazed Donuts** | Verified 3D | [Assorted Glazed and Frosted Donuts Box \| PBR](https://www.fab.com/listings/8628067a-8ad1-418c-88f3-6c01ed6bbf68) | **Free** (PBR LODs) |
| **Teapot** | Verified 3D | [Teapot](https://www.fab.com/listings/69c9706d-4800-46dd-872a-88b01ec0bc9b) / [Ceramic Teapot](https://www.fab.com/listings/e11d0cb4-ed41-49a0-ab80-9614951e719d) | **Free** / $7.99 |
| **Red Rose** | Verified 3D | [Wet Red Rose Photogrammetry](https://www.fab.com/listings/65c85f8d-ca11-40d8-86fd-e5f5938cc101) | **Free** (Photogrammetry) |
| **Smoked BBQ Meat** | Verified 3D | [Smoked Meat (Quixel Megascans)](https://www.fab.com/listings/84cadf6c-5a98-4e70-b931-4c31df3a7e47) | **Free** (Megascans) |
| **Songbird (Robin)** | Verified 3D | [Eurasian Robin](https://www.fab.com/listings/41a8352b-d3cf-49bc-9364-8e8862ac1998) | **Free** (also [Cardinal Bird](https://www.fab.com/listings/27f5a7f9-4b18-41f6-b0a8-f7b522dc2e66) $3.99) |
| **Pepperoni Pizza** | Verified 3D | [Pizza](https://www.fab.com/listings/cbe183e4-d1d1-4173-82d3-3a4792f0dfda) | From $3.99 |
| **Tacos** | Verified 3D | [Taco 3D Model](https://www.fab.com/listings/762cbef0-8410-443a-9a23-470377fe310a) | From $0.99 |
| **Ramen Bowl** | Verified 3D | [Ramen Bowl - Game Ready](https://www.fab.com/listings/c3f7d846-b48c-4d6d-a0c0-c67b875e38fa) | From $3.99 |
| **Roast Turkey** | Verified 3D | [Roast Turkey](https://www.fab.com/listings/560608f0-c72c-4733-a02f-aa29f63b2a54) | From $6.99 |
| **Apple Pie** | Verified 3D | [Apple Pie on Plate](https://www.fab.com/listings/1ef9e4af-8ddd-4f96-b264-7f2324fd1c75) | Paid PBR (also check Sketchfab free scans) |
| **Birthday Cake** | Verified 3D | [Birthday Cake](https://www.fab.com/listings/63ae6a93-1361-4491-87c3-08d0493fd0c8) | From $9.99 |
| **Coffee Mug** | Verified 3D | [Coffee Mug](https://www.fab.com/listings/91c29cec-b886-4375-9235-2e8ce9cfb6eb) | From $3.99 (+ Poly Haven CC0 mugs) |
| **Football Helmet** | Verified 3D | [American Football Helmet](https://www.fab.com/listings/e5a41a25-58d9-44ce-867a-295d1fad079a) | From $9.99 |
| **Baseball Glove** | Verified 3D | [Baseball Glove](https://www.fab.com/listings/f4bb818a-6073-4543-a8e2-1ec4717e95e3) | From $2.99 |
| **Basketball** | Verified 3D | [Basketball Ball](https://www.fab.com/listings/d43c7f30-c8d9-4983-8a93-b564f2662471) | From $5.99 |
| **Soccer Ball** | Verified 3D | [Football / Soccer Ball](https://www.fab.com/listings/caacd90d-fd6f-4a32-bfff-ae1df17e752a) | From $1.99 |
| **Acoustic Guitar** | Verified 3D | [Wooden Acoustic Guitar](https://www.fab.com/listings/af1659ac-4789-4856-945f-0698f26b3145) | From $2.99 |
| **Vintage Camera** | Verified 3D | [Vintage Camera Leica I](https://www.fab.com/listings/2cd13ba2-7089-44b2-b5db-301c6edbb4c7) | From $5.99 (+ Poly Haven CC0 cameras) |
| **Sewing Machine** | Verified 3D | [Eighties Sewing Machine Set](https://www.fab.com/listings/9f241467-3b17-4611-968d-79709e15c1d1) | From $5.99 |
| **Vintage Pickup Truck** | Verified 3D | [1980s Classic Pickup Truck](https://www.fab.com/listings/bd5df33f-8138-4aa8-95ea-9cb1d42319a5) | From $3.99 |
| **Classic Motorcycle** | Verified 3D | [Classic Motorcycle](https://www.fab.com/listings/8bd5019c-10f1-4559-9b23-5d931c98f189) | Paid PBR (+ Sketchfab scans) |
| **Golden Retriever** | Verified 3D | [Dog Golden Retriever](https://www.fab.com/listings/ef7ff00b-de69-46c1-aec1-c343534b543a) | From $8.99 |
| **Tabby Cat** | Verified 3D | [Tabby Cat Realistic PBR](https://www.fab.com/listings/f851131e-9959-4e74-932c-821940caf716) | From $1.99 |
| **Sunflower** | Verified 3D | [Sunflower](https://www.fab.com/listings/a8b0f3b3-4ad2-4c3f-9ea0-d4f3274c7364) | From $4.99 |
| **Oak Tree** | Verified 3D | [Oak Tree](https://www.fab.com/listings/63f524ff-eb58-4034-889f-f65d5bdaa835) | From $4.99 |
| **American Flag** | Verified 3D | [American Flag](https://www.fab.com/listings/9c77f08e-32f5-4880-8cc7-c25d68e72150) | From $6.99 |
| **Lighthouse** | Verified 3D | [Lighthouse](https://www.fab.com/listings/6388a67e-6b26-454d-b69a-de60ba85d0ae) | From $11.99 |
| **Statue of Liberty** | Verified 3D | [Statue Of Liberty](https://www.fab.com/listings/22579288-5fd1-4495-a46e-c5ae0bbdc88a) | From $19.99 (+ free Sketchfab scans) |
| **Golden Gate Bridge** | Verified 3D | [Golden Gate Bridge](https://www.fab.com/listings/b0e862f0-a377-4334-bd84-4cae1cfbf202) | From $9.99 |
| **Eiffel Tower** | Verified 3D | [Eiffel Tower 4K PBR](https://www.fab.com/listings/baebab5b-5a8e-4004-8301-7c04befa4359) | Paid PBR (+ free Sketchfab scans) |
| **Tamales** | **Nano Banana Fallback** | None found on Fab | Check Sketchfab or generate via Nano Banana → Image-to-3D |
| **Texas Bluebonnets** | **Nano Banana Fallback** | None found on Fab | Generate via Nano Banana → Image-to-3D |
| **Texas Flag Plaque** | **Nano Banana Fallback** | Only low-poly on Fab | Check Sketchfab or generate via Nano Banana → Image-to-3D |

---

## 3. Exact Visual Match Workflow (Zero Surprise in VR)

Once your team downloads a specific 3D model from Sketchfab, Poly Haven, or Fab into Unity:
1. Take a clean 600×600 studio screenshot of the actual Unity/Blender model on a warm cream background (`#F7F0E2`).
2. Drop it directly over `assets/items/<id>.jpg` with the exact same filename (e.g., `assets/items/pickup_truck.jpg`) and push to GitHub.
3. Future participants will immediately preview the **exact** 3D model they will later assemble in VR!
