const SUBCATEGORY_SPECS = {
  // --- COMPUTERS ---
  "Laptops": [
    { key: "brand", placeholder: "Brand (e.g. HP, Dell, Apple, Lenovo)" },
    { key: "model", placeholder: "Model (e.g. EliteBook 840 G3, LOQ 15IRX9)" },
    { key: "processor", placeholder: "Processor (e.g. Core i7 11th Gen, Apple M1)" },
    { key: "ram", placeholder: "RAM (e.g. 8GB, 16GB, 24GB)" },
    { key: "storage", placeholder: "Storage (e.g. 256GB NVMe SSD, 512GB SSD)" },
    { key: "graphics", placeholder: "Graphics / GPU (e.g. Intel Iris Xe, RTX 4050 6GB)" },
    { key: "screenSize", placeholder: "Screen Size & Type (e.g. 14-inch FHD Touchscreen)" },
    { key: "battery", placeholder: "Battery Health / Backup (e.g. 4-5 hrs, 90%)" },
    { key: "accessories", placeholder: "Included Accessories (e.g. Original Charger, Bag)" }
  ],
  "Desktops": [
    { key: "brand", placeholder: "Brand / Build (e.g. Dell OptiPlex, HP, Custom)" },
    { key: "processor", placeholder: "Processor (e.g. Core i5 10th Gen, Ryzen 5)" },
    { key: "ram", placeholder: "RAM (e.g. 16GB DDR4)" },
    { key: "storage", placeholder: "Storage (e.g. 512GB SSD + 1TB HDD)" },
    { key: "graphics", placeholder: "Graphics Card (e.g. Integrated, GTX 1660)" },
    { key: "monitorIncluded", placeholder: "Monitor Included? (e.g. Yes 22-inch / CPU Only)" }
  ],
  "Monitors": [
    { key: "brand", placeholder: "Brand (e.g. Dell, HP, LG, Samsung)" },
    { key: "screenSize", placeholder: "Screen Size (e.g. 24-inch, 27-inch, 32-inch)" },
    { key: "resolution", placeholder: "Resolution (e.g. Full HD 1080p, 2K QHD, 4K)" },
    { key: "panelType", placeholder: "Panel Type (e.g. IPS, VA, OLED, Curved)" },
    { key: "refreshRate", placeholder: "Refresh Rate (e.g. 60Hz, 144Hz, 165Hz)" },
    { key: "ports", placeholder: "Ports (e.g. HDMI, DisplayPort, USB-C, VGA)" }
  ],
  "Printers & Scanners": [
    { key: "brand", placeholder: "Brand (e.g. HP, Canon, Epson, Brother)" },
    { key: "model", placeholder: "Model (e.g. LaserJet Pro M404, Pixma G3411)" },
    { key: "printerType", placeholder: "Type (e.g. LaserJet, InkTank, Thermal, 3-in-1)" },
    { key: "colorSupport", placeholder: "Output (e.g. Monochrome / Full Color)" },
    { key: "connectivity", placeholder: "Connectivity (e.g. Wi-Fi, USB, Ethernet)" },
    { key: "inkStatus", placeholder: "Toner / Ink Included? (e.g. Full Cartridge Included)" }
  ],
  "Storage Drives & Memory": [
    { key: "brand", placeholder: "Brand (e.g. Samsung, SanDisk, WD, Crucial)" },
    { key: "driveType", placeholder: "Type (e.g. NVMe SSD, External HDD, DDR4 RAM)" },
    { key: "capacity", placeholder: "Capacity (e.g. 256GB, 512GB, 1TB, 16GB)" },
    { key: "interface", placeholder: "Interface / Speed (e.g. USB 3.2, PCIe Gen4)" }
  ],
  "Networking & Routers": [
    { key: "brand", placeholder: "Brand (e.g. Starlink, TP-Link, Huawei, MikroTik)" },
    { key: "deviceType", placeholder: "Device Type (e.g. 5G Router, MiFi, Wi-Fi Extender)" },
    { key: "simSupport", placeholder: "SIM Support (e.g. Unlocked All Networks, 4G/5G)" },
    { key: "speed", placeholder: "Max Speed / Band (e.g. Dual-Band AC1200, Wi-Fi 6)" }
  ],
  "Computer Accessories": [
    { key: "brand", placeholder: "Brand (e.g. Logitech, HP, UGREEN, Oraimo)" },
    { key: "accessoryType", placeholder: "Item Type (e.g. Wireless Mouse, Keyboard, Laptop Bag)" },
    { key: "compatibility", placeholder: "Compatibility (e.g. Windows/Mac, USB-C, 15.6-inch)" },
    { key: "connectivity", placeholder: "Connection (e.g. Bluetooth, Wireless, Wired USB)" }
  ],
  "Laptop Repair Technicians": [
    { key: "specialty", placeholder: "Repair Specialty (e.g. Motherboard, Screen, Charging Port)" },
    { key: "brandsServiced", placeholder: "Brands Serviced (e.g. HP, Dell, MacBook, Lenovo)" },
    { key: "turnaround", placeholder: "Turnaround Time (e.g. Same Day, 24-48 Hours)" },
    { key: "warranty", placeholder: "Repair Warranty (e.g. 30 Days Guarantee)" }
  ],

  // --- PHONES & TABLETS ---
  "Smartphones": [
    { key: "brand", placeholder: "Brand (e.g. Apple, Samsung, Tecno, Infinix, Redmi)" },
    { key: "model", placeholder: "Model (e.g. iPhone 14 Pro, Galaxy S23 Ultra)" },
    { key: "storage", placeholder: "Storage (e.g. 128GB, 256GB, 512GB)" },
    { key: "ram", placeholder: "RAM (e.g. 6GB, 8GB, 12GB)" },
    { key: "simLock", placeholder: "SIM Status (e.g. Factory Unlocked, Physical + eSIM)" },
    { key: "battery", placeholder: "Battery Health / Capacity (e.g. 92% Health, 5000mAh)" },
    { key: "color", placeholder: "Color (e.g. Deep Purple, Titanium Black)" }
  ],
  "Tablets": [
    { key: "brand", placeholder: "Brand (e.g. Apple iPad, Samsung Galaxy Tab, Lenovo)" },
    { key: "model", placeholder: "Model (e.g. iPad Air M1, Tab S9)" },
    { key: "screenSize", placeholder: "Screen Size (e.g. 10.9-inch, 11-inch)" },
    { key: "storage", placeholder: "Storage & RAM (e.g. 128GB / 8GB RAM)" },
    { key: "connectivity", placeholder: "Connectivity (e.g. Wi-Fi Only, Wi-Fi + 4G/5G SIM)" }
  ],
  "Smartwatches": [
    { key: "brand", placeholder: "Brand (e.g. Apple Watch, Oraimo, Samsung, Ultra)" },
    { key: "model", placeholder: "Model / Case Size (e.g. Series 9 45mm, Watch 4)" },
    { key: "compatibility", placeholder: "Works With (e.g. Android & iOS, iPhone Only)" },
    { key: "features", placeholder: "Key Features (e.g. Bluetooth Call, Heart Rate, Waterproof)" },
    { key: "strapColor", placeholder: "Strap Type & Color (e.g. Black Silicone, Silver Metal)" }
  ],
  "Phone Repair Technicians": [
    { key: "specialty", placeholder: "Repair Specialty (e.g. Screen Replacement, Face ID, Battery)" },
    { key: "brandsServiced", placeholder: "Brands Serviced (e.g. iPhone, Samsung, Tecno, Infinix)" },
    { key: "turnaround", placeholder: "Turnaround Time (e.g. 1 Hour Express, Same Day)" },
    { key: "warranty", placeholder: "Warranty (e.g. 30 Days Screen Warranty)" }
  ],

  // --- FASHION & WIGS ---
  "Men's Clothing": [
    { key: "itemType", placeholder: "Clothing Type (e.g. Denim Jacket, Joggers, Senator Wear)" },
    { key: "sizes", placeholder: "Available Sizes (e.g. M, L, XL, XXL)" },
    { key: "material", placeholder: "Fabric / Material (e.g. 100% Cotton Fleece, Denim)" },
    { key: "color", placeholder: "Available Colors (e.g. Black, Grey, Navy, Burgundy)" }
  ],
  "Women's Clothing": [
    { key: "itemType", placeholder: "Clothing Type (e.g. Gown, Two-Piece, Abaya, Jeans)" },
    { key: "sizes", placeholder: "Available Sizes (e.g. UK 8, 10, 12, 14 / S-XXL)" },
    { key: "material", placeholder: "Fabric / Material (e.g. Silk, Chiffon, Cotton, Crepe)" },
    { key: "color", placeholder: "Available Colors (e.g. Wine, Black, Floral)" }
  ],
  "Footwear & Sneakers": [
    { key: "brand", placeholder: "Brand (e.g. Nike, Adidas, Clarks, Timberland)" },
    { key: "sizes", placeholder: "EU / UK Sizes (e.g. EU 41, 42, 43, 44, 45)" },
    { key: "material", placeholder: "Material (e.g. Genuine Leather, Suede, Mesh)" },
    { key: "color", placeholder: "Color (e.g. White/Black, Brown)" }
  ],
  "Wigs & Hair Extensions": [
    { key: "hairType", placeholder: "Hair Type (e.g. 100% Virgin Human Hair, Raw Donor)" },
    { key: "styleTexture", placeholder: "Style / Texture (e.g. Bone Straight Blunt Bob, Deep Wave)" },
    { key: "laceType", placeholder: "Lace Type (e.g. HD 5x5 Closure, 13x4 Frontal, Glueless)" },
    { key: "length", placeholder: "Length (e.g. 12 inches, 18 inches, 24 inches)" },
    { key: "color", placeholder: "Color (e.g. Natural Black 1B, Ginger, Piano)" }
  ],

  // --- VEHICLES ---
  "Cars (Brand New, Tokunbo & Nigerian Used)": [
    { key: "makeModel", placeholder: "Make & Model (e.g. Toyota Camry, Lexus RX 350)" },
    { key: "year", placeholder: "Year (e.g. 2016, 2020)" },
    { key: "transmission", placeholder: "Transmission (e.g. Automatic, Manual)" },
    { key: "mileage", placeholder: "Mileage (e.g. 85,000 km)" },
    { key: "dutyStatus", placeholder: "Custom Duty / Papers (e.g. Full Custom Duty Paid)" }
  ],

  // --- REAL ESTATE ---
  "Houses for Rent": [
    { key: "propertyType", placeholder: "Type (e.g. 4-Bedroom Duplex, Bungalow, Terrace)" },
    { key: "bedroomsBaths", placeholder: "Bedrooms & Baths (e.g. 4 Bed, 5 Bath + BQ)" },
    { key: "paymentTerm", placeholder: "Rent Term (e.g. Annual Rent + Agency/Legal)" },
    { key: "amenities", placeholder: "Amenities (e.g. 24/7 Power, Borehole, Security)" }
  ],
  "Houses for Sale": [
    { key: "propertyType", placeholder: "Type (e.g. 5-Bedroom Detached Duplex)" },
    { key: "landSize", placeholder: "Land Size (e.g. 450 sqm, Full Plot)" },
    { key: "titleDocument", placeholder: "Title Document (e.g. C of O, Governor's Consent)" }
  ],
  "Land & Plots": [
    { key: "plotSize", placeholder: "Plot Size (e.g. 500 sqm, 600 sqm, 1 Acre)" },
    { key: "titleDocument", placeholder: "Title Document (e.g. C of O, Gazette, Survey)" },
    { key: "landType", placeholder: "Terrain / Use (e.g. Dry Land, Residential, Commercial)" }
  ]
};

const SERVICE_FALLBACK_SPECS = [
  { key: "serviceOffered", placeholder: "Main Service / Specialty (e.g. Installation, Repair, Tutoring)" },
  { key: "experience", placeholder: "Years of Experience / Certification (e.g. 7+ Years, Certified)" },
  { key: "availability", placeholder: "Availability / Hours (e.g. Mon-Sat 8am - 6pm, 24/7)" },
  { key: "coverageArea", placeholder: "Service Coverage Area (e.g. Lagos Mainland & Island, Nationwide)" },
  { key: "pricingBasis", placeholder: "Pricing Basis (e.g. Per Job, Per Session, Free Inspection)" }
];

const GENERAL_FALLBACK_SPECS = [
  { key: "brand", placeholder: "Brand / Make" },
  { key: "modelOrType", placeholder: "Model / Type" },
  { key: "sizeOrCapacity", placeholder: "Size / Capacity / Quantity" },
  { key: "color", placeholder: "Color / Finish" },
  { key: "warranty", placeholder: "Warranty / Guarantee" }
];

const isServiceListing = (combined) =>
  /artisan|repair|mechanic|service|electrician|plumber|painter|welder|carpenter|installer|tutor|school|coach|hotel|lounge|hall|clinic|pharmacy|hospital|lab|cater|vendor|photographer|dj|planner|development|printing|dispatch|legal|vulcanizer|car wash|towing|barbing|makeup|nail|tailor/.test(combined);

export function getSpecFieldsForSubCategory(category, subCategory) {
  if (subCategory && SUBCATEGORY_SPECS[subCategory]) {
    return SUBCATEGORY_SPECS[subCategory];
  }
  const combined = `${category || ""} ${subCategory || ""}`.toLowerCase();
  if (isServiceListing(combined)) return SERVICE_FALLBACK_SPECS;
  return GENERAL_FALLBACK_SPECS;
}

export function getConditionOptionsForCategory(category, subCategory) {
  const combined = `${category || ""} ${subCategory || ""}`.toLowerCase();

  if (isServiceListing(combined)) {
    return [
      { value: "certified_service", label: "Certified Professional Service" },
      { value: "walk_in_home", label: "Walk-in & Home Service" },
      { value: "home_mobile", label: "Home / Mobile Service Only" },
      { value: "shop_office", label: "In-Shop / Office Only" },
      { value: "emergency_24_7", label: "24/7 Emergency Service" }
    ];
  }
  if (combined.includes("real estate") || combined.includes("house") || combined.includes("apartment") || combined.includes("land") || combined.includes("shortlet")) {
    return [
      { value: "newly_built", label: "Newly Built" },
      { value: "renovated", label: "Renovated" },
      { value: "serviced_furnished", label: "Serviced / Furnished" },
      { value: "standard_existing", label: "Standard / Existing" },
      { value: "off_plan", label: "Off-Plan" }
    ];
  }
  if (combined.includes("vehicle") || combined.includes("car") || combined.includes("motorcycle") || combined.includes("tricycle") || combined.includes("bus")) {
    return [
      { value: "brand_new", label: "Brand New" },
      { value: "tokunbo", label: "Foreign Used (Tokunbo)" },
      { value: "nigerian_used", label: "Nigerian Used" }
    ];
  }
  if (combined.includes("fashion") || combined.includes("clothing") || combined.includes("footwear") || combined.includes("wig") || combined.includes("fabric") || combined.includes("thrift")) {
    return [
      { value: "brand_new", label: "Brand New (With Tags)" },
      { value: "bespoke_custom", label: "Custom / Bespoke Made" },
      { value: "thrift_preowned", label: "Pre-Owned / Thrift (Okirika)" }
    ];
  }
  if (combined.includes("food") || combined.includes("grocer") || combined.includes("beverage") || combined.includes("snack") || combined.includes("cake") || combined.includes("agriculture")) {
    return [
      { value: "factory_sealed", label: "Factory Sealed / Packaged" },
      { value: "freshly_prepared", label: "Freshly Prepared" },
      { value: "farm_fresh", label: "Farm Fresh / Bulk" },
      { value: "pre_order", label: "Pre-Order Only" }
    ];
  }
  return [
    { value: "brand_new", label: "Brand New" },
    { value: "uk_used", label: "UK Used / Foreign Used" },
    { value: "refurbished", label: "Refurbished / Open Box" },
    { value: "nigerian_used", label: "Nigerian Used" }
  ];
}


const CONDITION_LABELS = {
  brand_new: "Brand New",
  uk_used: "UK Used",
  nigerian_used: "Nigerian Used",
  refurbished: "Refurbished",
  tokunbo: "Foreign Used (Tokunbo)",
  bespoke_custom: "Custom / Bespoke",
  thrift_preowned: "Thrift / Pre-Owned",
  newly_built: "Newly Built",
  renovated: "Renovated",
  serviced_furnished: "Serviced / Furnished",
  standard_existing: "Standard",
  off_plan: "Off-Plan",
  certified_service: "Certified Pro",
  walk_in_home: "Walk-in & Home",
  home_mobile: "Home Service",
  shop_office: "In-Shop / Office",
  emergency_24_7: "24/7 Service",
  factory_sealed: "Factory Sealed",
  freshly_prepared: "Freshly Prepared",
  farm_fresh: "Farm Fresh",
  pre_order: "Pre-Order"
};

export function formatConditionLabel(value) {
  if (!value) return "";
  if (CONDITION_LABELS[value]) return CONDITION_LABELS[value];
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
