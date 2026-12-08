const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { hashPassword, encryptObject, decryptObject } = require("./crypto");

const DATA_DIR = path.join(__dirname, "..", "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function readJson(file, fallback) {
  const full = path.join(DATA_DIR, file);
  if (!fs.existsSync(full)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(full, "utf8"));
  } catch (e) {
    return fallback;
  }
}

function writeJsonAtomic(file, data) {
  const full = path.join(DATA_DIR, file);
  const tmp = full + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, full);
}

const SEED_CATEGORIES = [
  { id: "cat-ethnic", slug: "ethnic", name: "Ethnic & Kurtas", page: "/ethnic.html", tagline: "Chanderi silk & hand-embroidered sets", image: "/assets/products/kurta.jpg" },
  { id: "cat-sarees", slug: "sarees", name: "Sarees & Drapes", page: "/sarees.html", tagline: "Featherlight organza & zari weaves", image: "/assets/products/saree.jpg" },
  { id: "cat-western", slug: "western", name: "Western Dresses", page: "/western.html", tagline: "Architectural linen & evening satin", image: "/assets/products/dress.jpg" },
  { id: "cat-coords", slug: "coords", name: "Co-ord Sets", page: "/western.html?category=Co-ord%20Sets", tagline: "Tailored two-piece ensembles", image: "/assets/products/coord.jpg" },
  { id: "cat-festive", slug: "festive", name: "Festive Fusion", page: "/ethnic.html?category=Festive%20Fusion", tagline: "Heirloom flares & gota craft", image: "/assets/products/anarkali.jpg" },
  { id: "cat-bags", slug: "bags", name: "Handbags & Totes", page: "/collections.html?category=Handbags%20%26%20Totes", tagline: "Artisan woven leather", image: "/assets/products/bag.jpg" }
];

const SEED_PRODUCTS = [
  {
    id: "VN-101",
    name: "Aanya Sage Chanderi Kurta Set",
    category: "Ethnic & Kurtas",
    price: 3890,
    mrp: 4990,
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 14,
    color: "Sage Celadon",
    fabric: "Pure Chanderi Silk-Cotton (70% Cotton, 30% Silk)",
    weave: "Handloom Chanderi with Resham & French Knot Yoke",
    fit: "Relaxed Straight Fit · Kurta Length 45 in · Malmal Cotton Lining",
    care: "Dry Clean Only · Steam Iron on Low",
    deliveryDays: "2–3 Business Days",
    dispatchTime: "Dispatches within 24 hours from Hyderabad",
    merchant: {
      name: "Vanya Flagship Looms",
      location: "Banjara Hills, Hyderabad, Telangana",
      rating: 4.9,
      verified: true,
      phone: "+91 40 2335 8810",
      gstin: "36AABCV4821K1Z4"
    },
    badge: "Signature",
    rating: 4.9,
    reviews: 42,
    description: "Cut from featherweight handwoven Chanderi, the Aanya kurta features delicate tonal resham embroidery along a notched neckline, paired with tapered cotton-silk trousers and a scalloped organza dupatta.",
    image: "/assets/products/kurta.jpg",
    cutoutImage: "/assets/cutouts/kurta.png",
    arAnchor: { widthScale: 1.65, heightScale: 1.95, yOffset: -0.06 },
    active: true,
    createdAt: "2026-12-01"
  },
  {
    id: "VN-102",
    name: "Meher Dusty Rose Organza Saree",
    category: "Sarees & Drapes",
    price: 6450,
    mrp: 7900,
    sizes: ["Free Size"],
    stock: 7,
    color: "Dusty Blush Rose",
    fabric: "100% Pure Kora Silk Organza",
    weave: "Handwoven Benarasi Antique Zari Border & Pallu",
    fit: "5.5m Saree + 0.85m Unstitched Raw Silk Blouse Piece",
    care: "Dry Clean Only · Store Wrapped in Muslin",
    deliveryDays: "3–4 Business Days",
    dispatchTime: "Dispatches within 24 hours with Heirloom Box",
    merchant: {
      name: "Kashi Heritage Weaves",
      location: "Jubilee Hills Atelier, Hyderabad",
      rating: 4.9,
      verified: true,
      phone: "+91 40 2354 9022",
      gstin: "36AADCK1190M1Z8"
    },
    badge: "New Drop",
    rating: 4.8,
    reviews: 28,
    description: "Luminous dusty-rose silk organza finished with a muted antique gold zari border and hand-knotted tassels. Designed to hold crisp sculptural pleats without weight.",
    image: "/assets/products/saree.jpg",
    cutoutImage: "/assets/cutouts/saree.png",
    arAnchor: { widthScale: 1.75, heightScale: 2.1, yOffset: -0.04 },
    active: true,
    createdAt: "2026-12-03"
  },
  {
    id: "VN-103",
    name: "Sienna Linen Midi Wrap Dress",
    category: "Western Dresses",
    price: 2790,
    mrp: 3590,
    sizes: ["XS", "S", "M", "L"],
    stock: 18,
    color: "Burnt Terracotta",
    fabric: "100% European Flax Linen (185 GSM)",
    weave: "Pre-Washed Enzyme-Softened Plain Weave",
    fit: "True Wrap Silhouette · Mid-Calf 46 in · Hidden Side Pockets",
    care: "Gentle Cold Machine Wash · Line Dry in Shade",
    deliveryDays: "2–3 Business Days",
    dispatchTime: "Same-Day Express Dispatch before 4 PM",
    merchant: {
      name: "Atelier Sola Contemporary",
      location: "Indiranagar Studio, Bengaluru",
      rating: 4.8,
      verified: true,
      phone: "+91 80 4123 7741",
      gstin: "29AABCS7721Q1Z2"
    },
    badge: "Editorial Pick",
    rating: 4.7,
    reviews: 35,
    description: "Architectural wrap midi cut in breathable enzyme-washed flax linen with softly gathered elbow sleeves and an adjustable waist sash for effortless day-to-evening dressing.",
    image: "/assets/products/dress.jpg",
    cutoutImage: "/assets/cutouts/dress.png",
    arAnchor: { widthScale: 1.68, heightScale: 2.0, yOffset: -0.05 },
    active: true,
    createdAt: "2026-12-02"
  },
  {
    id: "VN-104",
    name: "Zara Ivory Tailored Linen Co-ord",
    category: "Co-ord Sets",
    price: 4290,
    mrp: 5200,
    sizes: ["S", "M", "L", "XL"],
    stock: 9,
    color: "Warm Alabaster Sand",
    fabric: "Heavyweight Organic Linen-Cotton (220 GSM)",
    weave: "Structured Twill Tailoring · Horn-Finish Buttons",
    fit: "Tailored Waistcoat + High-Rise Wide-Leg Trousers",
    care: "Dry Clean Recommended · Steam Vertically",
    deliveryDays: "2–4 Business Days",
    dispatchTime: "Dispatches within 24 hours from Mumbai",
    merchant: {
      name: "Maison Verve Tailors",
      location: "Kala Ghoda, Mumbai, Maharashtra",
      rating: 4.9,
      verified: true,
      phone: "+91 22 2267 4419",
      gstin: "27AABCM9940P1Z5"
    },
    badge: "Tailored",
    rating: 4.9,
    reviews: 19,
    description: "Minimalist two-piece linen suiting featuring a sculpted lapel waistcoat and fluid double-pleated trousers. Completely opaque with breathable Bemberg lining.",
    image: "/assets/products/coord.jpg",
    cutoutImage: "/assets/cutouts/coord.png",
    arAnchor: { widthScale: 1.62, heightScale: 2.0, yOffset: -0.05 },
    active: true,
    createdAt: "2026-12-04"
  },
  {
    id: "VN-105",
    name: "Noor Emerald Gota Anarkali Set",
    category: "Festive Fusion",
    price: 7850,
    mrp: 9500,
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 4,
    color: "Deep Forest Emerald",
    fabric: "Pure Silk-Cotton Mul Blend with Organza Dupatta",
    weave: "Sixteen-Kali Flare · Hand-Applied Antique Gota Patti",
    fit: "Fitted Bodice · Floor-Grazing 54 in Flare · Concealed Side Zip",
    care: "Dry Clean Only",
    deliveryDays: "3–5 Business Days",
    dispatchTime: "Made-to-finish inspection · Dispatches in 48 hours",
    merchant: {
      name: "Jaipur Royal Karigars",
      location: "C-Scheme, Jaipur, Rajasthan",
      rating: 5.0,
      verified: true,
      phone: "+91 141 237 8891",
      gstin: "08AABCJ6612R1Z1"
    },
    badge: "Limited Edition",
    rating: 5.0,
    reviews: 31,
    description: "Sixteen-panel kalidar Anarkali in rich forest emerald, traced along the V-neckline, empire seam, and wide hem with antique gold gota patti and matched with an airy organza dupatta.",
    image: "/assets/products/anarkali.jpg",
    cutoutImage: "/assets/cutouts/anarkali.png",
    arAnchor: { widthScale: 1.95, heightScale: 2.15, yOffset: -0.05 },
    active: true,
    createdAt: "2026-12-05"
  },
  {
    id: "VN-106",
    name: "Soraia Champagne Satin Slip Dress",
    category: "Western Dresses",
    price: 3490,
    mrp: 4490,
    sizes: ["XS", "S", "M", "L"],
    stock: 11,
    color: "Liquid Champagne",
    fabric: "Heavyweight Mulberry-Blend Charmeuse Satin",
    weave: "True Bias-Cut Drape · Double-Lined Bust",
    fit: "Skims Body Naturally · Midi Length 47 in · Adjustable Straps",
    care: "Dry Clean or Cold Hand Wash",
    deliveryDays: "2–3 Business Days",
    dispatchTime: "Same-Day Dispatch from Hyderabad",
    merchant: {
      name: "Vanya Evening Edit",
      location: "Banjara Hills, Hyderabad, Telangana",
      rating: 4.8,
      verified: true,
      phone: "+91 40 2335 8810",
      gstin: "36AABCV4821K1Z4"
    },
    badge: "Evening",
    rating: 4.8,
    reviews: 24,
    description: "Bias-cut liquid satin slip dress with a soft draped cowl neckline that catches ambient evening light effortlessly. Styled solo or layered under a tailored blazer.",
    image: "/assets/products/slip.jpg",
    cutoutImage: "/assets/cutouts/slip.png",
    arAnchor: { widthScale: 1.52, heightScale: 1.95, yOffset: -0.04 },
    active: true,
    createdAt: "2026-12-05"
  },
  {
    id: "VN-107",
    name: "Kala Woven Leather Atelier Tote",
    category: "Handbags & Totes",
    price: 4950,
    mrp: 6200,
    sizes: ["Free Size"],
    stock: 5,
    color: "Cognac Saddle Tan",
    fabric: "100% Vegetable-Tanned Full-Grain Leather",
    weave: "Hand-Braided Intrecciato Basket Weave · Solid Brass Clasp",
    fit: "Fits 14-inch Laptop · 38 × 27 × 14 cm · Suede Lining",
    care: "Wipe with Soft Dry Cloth · Dust Bag Included",
    deliveryDays: "2–3 Business Days",
    dispatchTime: "Dispatches within 24 hours",
    merchant: {
      name: "Kala Leatherworks Guild",
      location: "Koregaon Park, Pune, Maharashtra",
      rating: 4.9,
      verified: true,
      phone: "+91 20 2615 3390",
      gstin: "27AABCK3321L1Z9"
    },
    badge: "Artisan",
    rating: 4.9,
    reviews: 27,
    description: "Structured artisan-woven leather tote hand-braided over 14 hours and finished with a brushed brass turn-lock closure and padded interior sleeves.",
    image: "/assets/products/bag.jpg",
    cutoutImage: "/assets/cutouts/bag.png",
    arAnchor: { widthScale: 0.9, heightScale: 0.85, yOffset: 0.45 },
    active: true,
    createdAt: "2026-11-29"
  },
  {
    id: "VN-108",
    name: "Ira Ivory & Terracotta Tunic Set",
    category: "Ethnic & Kurtas",
    price: 2950,
    mrp: 3800,
    sizes: ["S", "M", "L", "XL"],
    stock: 12,
    color: "Ivory & Terracotta",
    fabric: "Handloom Chanderi Cotton with Tissue Buti",
    weave: "Woven Zari Motifs · Contrasting Terracotta Selvedge",
    fit: "Relaxed Tunic + Cropped Cigarette Pants · Cotton Slip Included",
    care: "Dry Clean First Wash · Gentle Hand Wash Thereafter",
    deliveryDays: "2–3 Business Days",
    dispatchTime: "Same-Day Dispatch from Hyderabad",
    merchant: {
      name: "Vanya Flagship Looms",
      location: "Banjara Hills, Hyderabad, Telangana",
      rating: 4.9,
      verified: true,
      phone: "+91 40 2335 8810",
      gstin: "36AABCV4821K1Z4"
    },
    badge: "Campaign Look",
    rating: 4.8,
    reviews: 22,
    description: "Our campaign centerpiece: an architectural ivory handloom tunic woven with subtle gold butis and terracotta cuff borders, paired with tailored silk-cotton trousers.",
    image: "/assets/products/hero.jpg",
    cutoutImage: "/assets/cutouts/hero.png",
    arAnchor: { widthScale: 1.65, heightScale: 1.95, yOffset: -0.05 },
    active: true,
    createdAt: "2026-12-06"
  }
];

function ensureSeeded() {
  if (!fs.existsSync(path.join(DATA_DIR, "categories.json"))) {
    writeJsonAtomic("categories.json", SEED_CATEGORIES);
  }
  if (!fs.existsSync(path.join(DATA_DIR, "products.json"))) {
    writeJsonAtomic("products.json", SEED_PRODUCTS);
  }
  if (!fs.existsSync(path.join(DATA_DIR, "users.json"))) {
    const adminUser = {
      id: "usr-admin-1",
      name: "Vanya Store Admin",
      email: "admin@vanya.in",
      phone: "+91 40 2335 8810",
      role: "admin",
      passwordHash: hashPassword(process.env.VANYA_ADMIN_PASSWORD || "Admin@Vanya2026"),
      createdAt: new Date().toISOString()
    };
    writeJsonAtomic("users.json", [adminUser]);
  }
  if (!fs.existsSync(path.join(DATA_DIR, "sessions.json"))) {
    writeJsonAtomic("sessions.json", {});
  }
  if (!fs.existsSync(path.join(DATA_DIR, "orders.json"))) {
    writeJsonAtomic("orders.json", []);
  }
  if (!fs.existsSync(path.join(DATA_DIR, "oidc_codes.json"))) {
    writeJsonAtomic("oidc_codes.json", {});
  }
}

ensureSeeded();

module.exports = {
  getCategories: () => readJson("categories.json", SEED_CATEGORIES),
  saveCategories: (list) => writeJsonAtomic("categories.json", list),

  getProducts: () => readJson("products.json", SEED_PRODUCTS),
  saveProducts: (list) => writeJsonAtomic("products.json", list),

  getUsers: () => readJson("users.json", []),
  saveUsers: (list) => writeJsonAtomic("users.json", list),

  getSessions: () => readJson("sessions.json", {}),
  saveSessions: (obj) => writeJsonAtomic("sessions.json", obj),

  getOrders: () => readJson("orders.json", []),
  saveOrders: (list) => writeJsonAtomic("orders.json", list),

  getOidcCodes: () => readJson("oidc_codes.json", {}),
  saveOidcCodes: (obj) => writeJsonAtomic("oidc_codes.json", obj),

  // Encrypted Merchant UPI & Payment Gateway Vault (AES-256-GCM at rest)
  getMerchantUpiConfig: () => {
    const env = readJson("merchant_upi.enc.json", null);
    if (!env) return null;
    try {
      const decrypted = decryptObject(env);
      return {
        ...decrypted,
        encryptionMeta: { alg: env.alg, iv: env.iv, encryptedAt: env.encryptedAt }
      };
    } catch (e) {
      return null;
    }
  },
  saveMerchantUpiConfig: (plainConfig) => {
    const envelope = encryptObject(plainConfig);
    writeJsonAtomic("merchant_upi.enc.json", envelope);
    return envelope;
  },

  createSession: (user) => {
    const sessions = readJson("sessions.json", {});
    const sid = crypto.randomBytes(24).toString("hex");
    sessions[sid] = {
      sid,
      userId: user.id,
      email: user.email,
      role: user.role,
      createdAt: Date.now(),
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7
    };
    writeJsonAtomic("sessions.json", sessions);
    return sid;
  },

  deleteSession: (sid) => {
    const sessions = readJson("sessions.json", {});
    delete sessions[sid];
    writeJsonAtomic("sessions.json", sessions);
  }
};
