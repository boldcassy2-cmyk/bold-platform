import { Sparkles as AiSparklesIcon, Loader2 as AiLoaderIcon, Copy as AiCopyIcon, Check as AiCheckIcon } from 'lucide-react';
import { getSpecFieldsForSubCategory, getConditionOptionsForCategory } from '../data/subcategorySpecs';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp, getDoc, doc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Package,
  Store,
  Tag,
  MapPin,
  UploadCloud,
  CheckCircle,
  Layers,
  ShieldCheck,
  Lock,
  AlertTriangle
} from 'lucide-react';

// --- 1. AMAZON-STANDARD MERCHANT CATEGORIES (Escrow Retail) ---
const MERCHANT_CATEGORY_MAP = {
  "Computers": ["Laptops", "Desktops", "Monitors", "Printers & Scanners", "Storage Drives & Memory", "Networking & Routers", "Computer Accessories"],
  "Phones & Tablets": ["Smartphones", "Tablets", "Smartwatches", "Chargers, Cables & Power Banks", "Phone Cases & Screen Protectors", "Phone Accessories"],
  "Electronics": ["Televisions", "Audio, Headphones & Speakers", "Gaming Consoles & Games", "Cameras & Photography", "Home Theater Systems"],
  "Fashion & Apparel": ["Men's Clothing", "Women's Clothing", "Footwear & Sneakers", "Bags & Luggage", "Watches & Jewelry", "Kids & Baby Fashion"],
  "Home, Kitchen & Appliances": ["Fridges & Freezers", "Air Conditioners", "Washing Machines", "Small Kitchen Appliances", "Furniture & Home Decor", "Generators & Solar Systems", "Bedding & Bath"],
  "Health, Beauty & Personal Care": ["Skincare & Cosmetics", "Fragrances & Perfumes", "Hair Care & Styling Tools", "Vitamins & Supplements", "Personal Grooming Devices"],
  "Supermarket & Groceries": ["Beverages & Drinks", "Packaged & Canned Foods", "Cooking Oils, Grains & Spices", "Household Cleaning Supplies", "Snacks & Confectionery"],
  "Office, School & Books": ["Office Furniture", "Stationery & Supplies", "Books & Textbooks", "Business & POS Equipment"],
  "Sports, Fitness & Outdoors": ["Gym & Exercise Equipment", "Sportswear & Footwear", "Bicycles & Scooters", "Camping & Outdoor Gear"],
  "Baby, Kids & Toys": ["Diapers & Baby Care", "Strollers, Cribs & Car Seats", "Educational Toys & Games", "Baby Feeding & Formula"],
  "Automotive & Industrial": ["Car Electronics & Dashcams", "Tires & Batteries", "Engine Oils & Fluids", "Genuine Spare Parts", "Power Tools & Hardware"]
};

// --- 2. ALL-INCLUSIVE SOLO SELLER, HANDWORK & SERVICES CATEGORIES (Direct WhatsApp) ---
const SOLO_CATEGORY_MAP = {
  "Computers": ["Laptops", "Desktops", "Monitors", "Printers & Scanners", "Computer Accessories", "Laptop Repair Technicians"],
  "Phones & Tablets": ["Smartphones", "Tablets", "Smartwatches", "Phone Accessories", "Phone Repair Technicians"],
  "Electronics": ["Televisions", "Audio & Speakers", "Video Games & Consoles", "Cameras", "Smart Gadgets"],
  "Vehicles & Automotive": ["Cars (Brand New, Tokunbo & Nigerian Used)", "Motorcycles (Okada)", "Tricycles (Keke)", "Buses & Trucks", "Auto Spare Parts & Batteries"],
  "Real Estate & Property": ["Houses for Rent", "Apartments & Flats for Rent", "Houses for Sale", "Shortlets & Serviced Apartments", "Land & Plots", "Shops, Offices & Warehouses"],
  "Fashion, Tailoring & Thrift": ["Men's Clothing", "Women's Clothing", "Footwear & Sneakers", "Bags & Wristwatches", "Okirika / Thrift Clothing", "Tailors & Bespoke Designers", "Fabrics, Ankara & Lace"],
  "Home & Furniture": ["Sofas & Chairs", "Beds & Mattresses", "Kitchen Appliances & Utensils", "Generators & Inverters", "Curtains & Interior Decor"],
  "Artisans, Handwork & Construction": ["Electricians & House Wiring", "Plumbers & Borehole Technicians", "Painters & POP Installers", "Welders & Fabricators", "Carpenters & Furniture Makers", "AC & Fridge Repairers", "Generator Mechanics", "Solar & Inverter Installers"],
  "Auto Services & Repairs": ["Auto Mechanics", "Auto Electricians", "Vulcanizers & Tire Services", "Panel Beaters & Painters", "Car Wash & Detailing", "Towing & Roadside Recovery"],
  "Beauty, Grooming & Personal Care": ["Skincare & Cosmetics", "Perfumes & Fragrances", "Wigs & Hair Extensions", "Barbing Salons", "Makeup Artists (MUA)", "Nail & Lash Technicians"],
  "Food, Catering & Agriculture": ["Local Food Vendors", "Event Caterers", "Cakes, Pastries & Small Chops", "Raw Foodstuffs & Groceries", "Poultry, Livestock & Farm Produce"],
  "Education & Learning": ["Creche & Nursery Schools", "Primary & Secondary Schools", "Exam Coaching (WAEC, JAMB, IELTS)", "Home Tutors", "Online Courses & E-Books"],
  "Hotels & Hospitality": ["Hotels & Resorts", "Guest Houses & Lodges", "Event Halls & Banquet Centers", "Lounges & Restaurants"],
  "Health & Pharmacy": ["Pharmacies & Medicine Stores", "Clinics & Hospitals", "Dental & Optical Clinics", "Labs & Diagnostics"],
  "Events, Media & Services": ["Photographers & Videographers", "DJs, MCs & Live Bands", "Event Planners & Rentals", "Web & App Development", "Graphic Design & Printing", "Dispatch Riders & Logistics", "Legal, Accounting & CAC Registration"]
};

const CEO_EMAILS = ['boldcassy2@gmail.com'];
const CLOUDINARY_CLOUD_NAME = 'rylkihnc';
const CLOUDINARY_UPLOAD_PRESET = 'Bold_ng_page';

const INITIAL_SPECS = {};

const getSpecFieldsForCategory = (cat) => {
  const c = (cat || '').toLowerCase();

  if (c.includes('computer') || c.includes('phone') || c.includes('electronic')) {
    return [
      { key: 'brand', placeholder: 'Brand / Make (e.g. Apple, HP, Samsung)' },
      { key: 'model', placeholder: 'Model / Edition (e.g. EliteBook 840, iPhone 15)' },
      { key: 'ram', placeholder: 'RAM (e.g. 8GB, 16GB)' },
      { key: 'storage', placeholder: 'Storage (e.g. 256GB, 512GB SSD)' },
      { key: 'processor', placeholder: 'Processor / Chip (e.g. Core i7, Apple M1)' },
      { key: 'battery', placeholder: 'Battery (e.g. 5000mAh, 92% health)' },
      { key: 'screenSize', placeholder: 'Screen Size (e.g. 14 inch, 6.7 inch)' },
      { key: 'color', placeholder: 'Color (e.g. Silver, Midnight Blue)' },
      { key: 'warranty', placeholder: 'Warranty / Accessories (e.g. 6 months + charger)' }
    ];
  }

  if (c.includes('vehicle') || c.includes('automotive')) {
    return [
      { key: 'brand', placeholder: 'Make / Brand (e.g. Toyota, Honda, Lexus)' },
      { key: 'model', placeholder: 'Model (e.g. Camry, Accord, RX 350)' },
      { key: 'year', placeholder: 'Year of Manufacture (e.g. 2018)' },
      { key: 'transmission', placeholder: 'Transmission (e.g. Automatic, Manual)' },
      { key: 'mileage', placeholder: 'Mileage (e.g. 65,000 km)' },
      { key: 'fuelType', placeholder: 'Fuel Type (e.g. Petrol, Hybrid, Diesel)' },
      { key: 'color', placeholder: 'Exterior / Interior Color (e.g. Black / Leather)' },
      { key: 'registration', placeholder: 'Customs Duty / Registration (e.g. Full Duty Paid)' }
    ];
  }

  if (c.includes('real estate') || c.includes('property')) {
    return [
      { key: 'propertyType', placeholder: 'Property Type (e.g. 3-Bedroom Flat, Duplex, Land)' },
      { key: 'bedrooms', placeholder: 'Bedrooms (e.g. 3 Bedrooms)' },
      { key: 'bathrooms', placeholder: 'Bathrooms / Toilets (e.g. 4 Baths)' },
      { key: 'size', placeholder: 'Size / Plot Area (e.g. 600 sqm, Full Plot)' },
      { key: 'furnishing', placeholder: 'Furnishing (e.g. Furnished, Unfurnished, Serviced)' },
      { key: 'facilities', placeholder: 'Facilities (e.g. 24/7 Power, Security, Parking)' },
      { key: 'titleDoc', placeholder: 'Title / Fees (e.g. C of O, Agency & Caution Fee)' }
    ];
  }

  if (c.includes('fashion') || c.includes('tailoring') || c.includes('thrift')) {
    return [
      { key: 'brand', placeholder: 'Brand / Designer (e.g. Nike, Zara, Bespoke)' },
      { key: 'size', placeholder: 'Size (e.g. L, XL, EU 43, UK 10)' },
      { key: 'material', placeholder: 'Material / Fabric (e.g. 100% Cotton, Leather, Lace)' },
      { key: 'gender', placeholder: 'Gender (e.g. Men, Women, Unisex, Kids)' },
      { key: 'color', placeholder: 'Color (e.g. Black, Navy Blue, Ankara Print)' },
      { key: 'style', placeholder: 'Style / Fit (e.g. Slim Fit, Casual, Formal)' }
    ];
  }

  if (c.includes('sport') || c.includes('fitness') || c.includes('home') || c.includes('appliance') || c.includes('baby') || c.includes('office')) {
    return [
      { key: 'brand', placeholder: 'Brand / Make (e.g. LG, Thermocool, Adidas)' },
      { key: 'model', placeholder: 'Model / Type (e.g. 2HP Inverter, Adjustable Bench)' },
      { key: 'dimensions', placeholder: 'Dimensions / Weight (e.g. 20kg, 6x6 ft)' },
      { key: 'material', placeholder: 'Material (e.g. Steel, Solid Wood, ABS Plastic)' },
      { key: 'power', placeholder: 'Power / Capacity (e.g. 1500W, 300 Liters - if applicable)' },
      { key: 'color', placeholder: 'Color (e.g. Silver, Black, Grey)' },
      { key: 'warranty', placeholder: 'Warranty / Included Items (e.g. 1-Year Warranty)' }
    ];
  }

  if (c.includes('food') || c.includes('supermarket') || c.includes('beauty') || c.includes('health') || c.includes('pharmacy')) {
    return [
      { key: 'brand', placeholder: 'Brand / Producer (e.g. Nivea, Mama Gold, Homemade)' },
      { key: 'weightVolume', placeholder: 'Weight / Volume (e.g. 500ml, 5kg, 12-Pack)' },
      { key: 'expiry', placeholder: 'Expiry / Freshness (e.g. Fresh Daily, Exp 12/2027)' },
      { key: 'ingredients', placeholder: 'Key Ingredients / Flavor (e.g. Shea Butter, Spicy)' },
      { key: 'packaging', placeholder: 'Packaging / Delivery (e.g. Sealed Bottle, Same-day delivery)' }
    ];
  }

  // Default for Artisans, Auto Services, Education, Hotels, Events & Digital Services
  return [
    { key: 'experience', placeholder: 'Experience (e.g. 5+ Years in Business)' },
    { key: 'coverageArea', placeholder: 'Service Coverage Area (e.g. Lagos Mainland & Island)' },
    { key: 'availability', placeholder: 'Availability / Hours (e.g. Mon-Sat, 8am - 6pm)' },
    { key: 'pricingBasis', placeholder: 'Pricing Basis (e.g. Per Hour, Per Project, Per Night)' },
    { key: 'credentials', placeholder: 'Certification / Portfolio (e.g. COREN Certified, Free Quote)' }
  ];
};

export default function AddProduct({ currentUser }) {
  const navigate = useNavigate();

  const [verifiedRole, setVerifiedRole] = useState(null);
  const [ceoMode, setCeoMode] = useState('merchant');
  const [checkingRole, setCheckingRole] = useState(true);
  const [missingSoloContact, setMissingSoloContact] = useState(false);

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [affiliateCommission, setAffiliateCommission] = useState(0);
  const [description, setDescription] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [seoKeywords, setSeoKeywords] = useState([]);
  const [aiCaption, setAiCaption] = useState('');
  const [aiSource, setAiSource] = useState('');
  const [copiedCaption, setCopiedCaption] = useState(false);

  const handleGenerateAiListing = async () => {
    const queryText = (aiPrompt || title).trim();
    if (!queryText) {
      alert('Type a short product note first (e.g. "Redmi 17 6GB 256GB 7500mAh brand new").');
      return;
    }
    setAiLoading(true);
    try {
      const resp = await fetch('/api/ai-listing-helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: queryText,
          title,
          category,
          subCategory,
          condition,
          price,
          location,
          specs
        })
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'AI generation failed');
      }
      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (Array.isArray(data.keywords)) setSeoKeywords(data.keywords);
      if (data.socialCaption) setAiCaption(data.socialCaption);
      setAiSource(data.source || 'gemini');
    } catch (err) {
      console.error('AI listing helper error:', err);
      alert(err?.message || 'Could not generate listing right now. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyAiCaption = async () => {
    if (!aiCaption) return;
    try {
      await navigator.clipboard.writeText(aiCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      alert(aiCaption);
    }
  };
  const [condition, setCondition] = useState('brand_new');
  const [location, setLocation] = useState('Lagos Hub');
  const MAX_IMAGES = 5;
  const MAX_VIDEO_MB = 30;
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [specs, setSpecs] = useState(INITIAL_SPECS);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const activeMode = verifiedRole === 'ceo' ? ceoMode : (verifiedRole === 'merchant' ? 'merchant' : 'solo');
  const isMerchantMode = activeMode === 'merchant';
  const activeCategoryMap = isMerchantMode ? { ...MERCHANT_CATEGORY_MAP, ...SOLO_CATEGORY_MAP } : SOLO_CATEGORY_MAP;

  const [category, setCategory] = useState(Object.keys(MERCHANT_CATEGORY_MAP)[0]);
  const [subCategory, setSubCategory] = useState(MERCHANT_CATEGORY_MAP[Object.keys(MERCHANT_CATEGORY_MAP)[0]][0]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setVerifiedRole('solo');
        setMissingSoloContact(false);
        setCheckingRole(false);
        return;
      }

      try {
        let role = 'solo';
        let hasContact = false;

        const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userSnap.exists()) {
          const data = userSnap.data();
          role = (data.role || 'solo').toLowerCase();

          const profile = data.sellerProfile || {};
          hasContact = Boolean(profile.whatsapp?.trim() || profile.phone?.trim());

          if (role !== 'merchant' && profile.area) {
            setLocation(profile.area);
          }
        }

        if (CEO_EMAILS.includes(firebaseUser.email)) {
          role = 'ceo';
        }

        setVerifiedRole(role);
        setMissingSoloContact(!hasContact);
      } catch (err) {
        console.error("Role verification error:", err);
        setVerifiedRole((currentUser?.role || 'solo').toLowerCase());
      } finally {
        setCheckingRole(false);
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    const nextMap = isMerchantMode ? { ...MERCHANT_CATEGORY_MAP, ...SOLO_CATEGORY_MAP } : SOLO_CATEGORY_MAP;
    const firstCat = Object.keys(nextMap)[0];
    setCategory(firstCat);
    setSubCategory(nextMap[firstCat][0]);
    if (isMerchantMode) {
      setCondition('brand_new');
      setLocation('Lagos Hub');
    } else {
      setCondition('uk_used');
      setAffiliateCommission(0);
    }
  }, [isMerchantMode]);

  // Auto-sync condition to valid option for selected category/subcategory
  useEffect(() => {
    const validOptions = getConditionOptionsForCategory(category, subCategory);
    if (validOptions.length && !validOptions.some((o) => o.value === condition)) {
      setCondition(validOptions[0].value);
    }
  }, [category, subCategory]);

  const handleCategoryChange = (e) => {
    const selectedCategory = e.target.value;
    setCategory(selectedCategory);
    setSubCategory(activeCategoryMap[selectedCategory][0]);
    setSpecs(INITIAL_SPECS);
  };

  const handleSpecChange = (field, value) => {
    setSpecs((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setMediaFile(e.target.files[0]);
    }
  };
  const handleImagesChange = (e) => {
    const picked = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (!picked.length) return;
    setImageFiles((prev) => {
      const remaining = MAX_IMAGES - prev.length;
      if (remaining <= 0) {
        alert("You can upload up to " + MAX_IMAGES + " images per listing.");
        return prev;
      }
      if (picked.length > remaining) {
        alert("Only " + remaining + " more image(s) allowed (maximum " + MAX_IMAGES + ").");
      }
      return [...prev, ...picked.slice(0, remaining)];
    });
  };

  const handleRemoveImage = (indexToRemove) => {
    setImageFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleVideoChange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      alert("Please select a valid video file (MP4, MOV, WebM).");
      return;
    }
    if (file.size / (1024 * 1024) > MAX_VIDEO_MB) {
      alert("Video must be " + MAX_VIDEO_MB + " MB or smaller.");
      return;
    }
    setVideoFile(file);
  };

  const compressImageFile = (file, maxDimension = 1600, quality = 0.85) =>
    new Promise((resolve) => {
      if (!file || !file.type.startsWith('image/') || file.type === 'image/gif' || file.size < 180 * 1024) {
        resolve(file);
        return;
      }
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const cleanName = (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], cleanName, { type: 'image/jpeg', lastModified: Date.now() }));
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });

  const uploadToCloudinary = async (file, resourceType = 'image') => {
    const fileToUpload = resourceType === 'image' ? await compressImageFile(file) : file;
    const fd = new FormData();
    fd.append("file", fileToUpload);
    fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    fd.append("cloud_name", CLOUDINARY_CLOUD_NAME);
    const res = await fetch(
      "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/" + resourceType + "/upload",
      { method: "POST", body: fd }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || "Cloudinary upload failed");
    return data.secure_url;
  };


  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!auth.currentUser) {
      alert("You must be logged in to sell on Bold.ng");
      return;
    }

    if (!imageFiles.length) {
      alert("Anti-Fraud Security: Please upload at least 1 photo (up to " + MAX_IMAGES + " photos) of the item or service.");
      return;
    }
    // LISTING QUALITY RULES (Standard Marketplace Enforcement)
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const numericPrice = Number(String(price).replace(/[^0-9.]/g, ''));
    const numericOriginal = originalPrice ? Number(String(originalPrice).replace(/[^0-9.]/g, '')) : 0;
    const dmPriceRegex = /\b(dm|inbox|call|whatsapp)\s*(me\s*)?(for|4)\s*price\b/i;

    if (cleanTitle.length < 5) {
      alert("Listing Quality: Please enter a clear product or service title (at least 5 characters).");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 500) {
      alert("Listing Quality: Please enter a real price of at least ₦500 (no ₦0 or placeholder prices).");
      return;
    }
    if (numericOriginal > 0 && numericOriginal <= numericPrice) {
      alert("Listing Quality: Old / Original Price must be higher than your current selling price.");
      return;
    }
    if (dmPriceRegex.test(cleanTitle) || dmPriceRegex.test(cleanDesc)) {
      alert("Listing Quality: Please display your real price directly—'DM/Call for price' listings are not allowed on Bold.ng.");
      return;
    }
    if (cleanDesc.length < 20) {
      alert("Listing Quality: Please add a fuller description (at least 20 characters) covering specs, condition, or what is included.");
      return;
    }
    if (!condition) {
      alert("Listing Quality: Please select a valid Condition / Type for your listing.");
      return;
    }

    setLoading(true);

    try {
      let sellerWhatsApp = '';
      let sellerPhone = '';
      let sellerArea = '';
      let sellerShopOrMeetup = '';
      let enforcedSellerType = isMerchantMode ? 'merchant' : 'solo';

      try {
        const userDocSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          const dbRole = (userData.role || 'solo').toLowerCase();

          if (!CEO_EMAILS.includes(auth.currentUser.email)) {
            enforcedSellerType = dbRole === 'merchant' ? 'merchant' : 'solo';
          }

          if (userData.sellerProfile) {
            sellerWhatsApp = userData.sellerProfile.whatsapp || '';
            sellerPhone = userData.sellerProfile.phone || '';
            sellerArea = userData.sellerProfile.area || userData.sellerProfile.location || '';
            sellerShopOrMeetup = userData.sellerProfile.shopOrMeetup || '';
          }
        }
      } catch (err) {
        console.warn("Could not fetch seller profile:", err);
      }

      const uploadedImageUrls = [];
      for (const imgFile of imageFiles.slice(0, MAX_IMAGES)) {
        const url = await uploadToCloudinary(imgFile, 'image');
        uploadedImageUrls.push(url);
      }

      let uploadedVideoUrl = '';
      if (videoFile) {
        uploadedVideoUrl = await uploadToCloudinary(videoFile, 'video');
      }

      const secureImageUrl = uploadedImageUrls[0];
      const safeCommission =
        enforcedSellerType === 'merchant'
          ? Math.min(25, Math.max(0, Number(affiliateCommission || 0)))
          : 0;

      const cleanedSpecs = Object.fromEntries(
        Object.entries(specs).map(([k, v]) => [k, String(v || '').trim()])
      );

      await addDoc(collection(db, 'products'), {
        title: title.trim(),
        price: Number(String(price).replace(/[^0-9.]/g, '')),
        originalPrice: originalPrice ? Number(String(originalPrice).replace(/[^0-9.]/g, '')) : 0,
        affiliateCommission: safeCommission,
        description: description.trim(),
        seoKeywords: seoKeywords,
        tags: seoKeywords,
        category,
        subCategory,
        location: enforcedSellerType === 'solo' ? (location.trim() || sellerArea || 'Nigeria') : location,
        area: sellerArea || location.trim(),
        shopOrMeetup: sellerShopOrMeetup,
        condition,
        specifications: cleanedSpecs,
        img: secureImageUrl,
        images: uploadedImageUrls,
        videoUrl: uploadedVideoUrl,
        sellerId: auth.currentUser.uid,
        merchantId: enforcedSellerType === 'merchant' ? auth.currentUser.uid : null,
        sellerEmail: auth.currentUser.email,
        sellerName: auth.currentUser.displayName || (enforcedSellerType === 'merchant' ? 'Verified Merchant' : 'Classified Seller'),
        sellerType: enforcedSellerType,
        whatsapp: enforcedSellerType === 'solo' ? sellerWhatsApp : '',
        phone: enforcedSellerType === 'solo' ? sellerPhone : '',
        createdAt: serverTimestamp(),
        status: 'Active'
      });

      setSuccess(true);
      setTitle('');
      setPrice('');
      setOriginalPrice('');
      setAffiliateCommission(0);
      setDescription('');
      setAiPrompt('');
      setSeoKeywords([]);
      setAiCaption('');
      setAiSource('');
      setImageFiles([]);
      setVideoFile(null);
      setSpecs(INITIAL_SPECS);

      const firstCat = Object.keys(activeCategoryMap)[0];
      setCategory(firstCat);
      setSubCategory(activeCategoryMap[firstCat][0]);

      setTimeout(() => setSuccess(false), 4000);
    } catch (error) {
      console.error("Error adding product: ", error);
      alert("Failed to list product: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (checkingRole) {
    return (
      <div className="min-h-screen bg-[#0B132B] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#FF5A00] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B132B] py-10 px-4 sm:px-6 flex justify-center">
      <div className="w-full max-w-2xl">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Tag className="text-[#FF5A00]" size={32} />
            {isMerchantMode ? 'Add Merchant Retail Product' : 'Post Classified Item or Service'}
          </h1>
          <p className="text-slate-400 mt-2 text-sm">
            {isMerchantMode
              ? 'Your account is verified for Merchant Retail. All orders are protected by the Bold Escrow Vault.'
              : 'Your account is set up for Solo Classifieds & Local Services. Buyers contact you directly via WhatsApp or Phone.'}
          </p>
        </div>

        {!isMerchantMode && missingSoloContact && (
          <div className="mb-6 bg-amber-500/10 border border-amber-500/30 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle size={22} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-black text-amber-300">WhatsApp &amp; Phone Not Set Up</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Buyers won't be able to contact you on this listing until you add your WhatsApp or Phone number in My Shop.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/seller-dashboard')}
              className="shrink-0 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              Set Up Contact
            </button>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl flex items-center gap-3 font-bold">
            <CheckCircle size={20} />
            Listing successfully published on Bold.ng!
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-[#16223F] p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl space-y-6">
          {verifiedRole === 'ceo' ? (
            <div className="space-y-3">
              <label className="text-xs font-black text-amber-400 uppercase tracking-wider">CEO Override: Select Listing Platform</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setCeoMode('merchant')}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    isMerchantMode ? 'border-[#FF5A00] bg-[#FF5A00]/10 text-white' : 'border-slate-700 bg-slate-900/50 text-slate-400'
                  }`}
                >
                  <Store size={24} className="mb-2" />
                  <span className="font-bold text-sm">Merchant Retail</span>
                  <span className="text-[10px] mt-1 opacity-70">Escrow Vault</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCeoMode('solo')}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    !isMerchantMode ? 'border-[#FF5A00] bg-[#FF5A00]/10 text-white' : 'border-slate-700 bg-slate-900/50 text-slate-400'
                  }`}
                >
                  <Package size={24} className="mb-2" />
                  <span className="font-bold text-sm">Solo Seller / Service</span>
                  <span className="text-[10px] mt-1 opacity-70">Direct WhatsApp</span>
                </button>
              </div>
            </div>
          ) : (
            <div className={`p-4 rounded-2xl border flex items-center justify-between ${
              isMerchantMode
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-blue-500/10 border-blue-500/30 text-blue-300'
            }`}>
              <div className="flex items-center gap-3">
                {isMerchantMode ? <Store size={24} className="text-amber-400" /> : <Package size={24} className="text-blue-400" />}
                <div>
                  <p className="font-black text-sm text-white">
                    {isMerchantMode ? 'Merchant Retail Platform' : 'Solo Seller & Services Platform'}
                  </p>
                  <p className="text-[11px] opacity-80">
                    {isMerchantMode
                      ? 'Escrow Vault Checkout • Bank Payouts Enabled'
                      : 'Direct WhatsApp & Call Handover • No Escrow'}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-black/30 flex items-center gap-1">
                <Lock size={11} /> Role Locked
              </span>
            </div>
          )}

          {/* AI Listing Assistant */}
          <div className="rounded-2xl border border-[#FF5A00]/30 bg-gradient-to-br from-[#0B132B] via-[#101C3B] to-[#1A130D] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#FF5A00]/20 text-[#FF5A00]">
                  <AiSparklesIcon size={16} />
                </span>
                <div>
                  <h3 className="text-sm font-black text-white">AI Listing Assistant</h3>
                  <p className="text-[11px] text-slate-400">
                    Auto-write SEO title, buyer-ready description, keywords &amp; ad caption in 1 click.
                  </p>
                </div>
              </div>
              {aiSource && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {aiSource === 'gemini' ? 'Gemini AI Ready' : 'Smart Draft Ready'}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g. Redmi 17 6GB 256GB 7500mAh brand new sealed Lagos"
                className="flex-1 bg-[#060B19] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#FF5A00]"
              />
              <button
                type="button"
                onClick={handleGenerateAiListing}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#e05000] text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {aiLoading ? <AiLoaderIcon size={15} className="animate-spin" /> : <AiSparklesIcon size={15} />}
                {aiLoading ? 'Generating...' : 'Generate with AI'}
              </button>
            </div>

            {seoKeywords.length > 0 && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-bold text-slate-300">SEO Keywords (auto-saved with listing):</p>
                <div className="flex flex-wrap gap-1.5">
                  {seoKeywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/5 border border-white/10 text-orange-200"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {aiCaption && (
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-300">WhatsApp / Facebook Caption:</p>
                  <button
                    type="button"
                    onClick={handleCopyAiCaption}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {copiedCaption ? <AiCheckIcon size={12} className="text-emerald-400" /> : <AiCopyIcon size={12} />}
                    {copiedCaption ? 'Copied!' : 'Copy Caption'}
                  </button>
                </div>
                <p className="text-xs text-slate-300 bg-[#060B19]/80 border border-slate-800 rounded-xl p-3 whitespace-pre-line">
                  {aiCaption}
                </p>
              </div>
            )}
          </div>

          {/* Title & Price */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider">
                {isMerchantMode ? 'Product Name' : 'Item or Service Name'}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder={isMerchantMode ? "e.g. Samsung Galaxy S24 Ultra" : "e.g. Bespoke Tailoring, Vulcanizer, or UK Used Phone"}
                className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider">
                {isMerchantMode ? 'Retail Price (₦)' : 'Price / Starting Fee (₦)'}
              </label>
              <input
                type="number"
                min="500"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                placeholder="e.g. 15000"
                className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Old / Original Price (₦) <span className="text-slate-500 font-normal">(Optional - for Strikethrough Discount)</span></label>
              <input type="number" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} placeholder="e.g. 25000 (Higher than selling price)" className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors font-mono" />
            </div>
          </div>

          {/* Affiliate Commission Slider (Merchants & CEO Only) */}
          {isMerchantMode && (
            <div className="p-4 rounded-2xl bg-[#FF5A00]/10 border border-[#FF5A00]/30 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-[#FF5A00]">
                  Affiliate Commission (Optional: 0% – 25%)
                </label>
                <span className="text-xs font-black text-white bg-[#0B132B] px-2.5 py-1 rounded-lg border border-slate-700">
                  {affiliateCommission}%
                </span>
              </div>
              <input
                type="range"
                min="500"
                max="25"
                step="1"
                value={affiliateCommission}
                onChange={(e) => setAffiliateCommission(Number(e.target.value))}
                className="w-full accent-[#FF5A00] cursor-pointer"
              />
              <p className="text-xs text-slate-300">
                {affiliateCommission > 0 && Number(price) > 0 ? (
                  <>
                    Affiliates earn{' '}
                    <strong className="text-emerald-400">
                      ₦{Math.round((Number(price) * affiliateCommission) / 100).toLocaleString()}
                    </strong>{' '}
                    per confirmed Escrow sale.
                  </>
                ) : (
                  'Leave at 0% to disable affiliate commissions, or slide up to 25% to let Bold.ng marketers promote this product.'
                )}
              </p>
            </div>
          )}

          {/* Condition */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Condition / Type</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] cursor-pointer"
            >
              {getConditionOptionsForCategory(category, subCategory).map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
            </select>
          </div>

          {/* Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-[#0B132B] border border-slate-700 rounded-2xl">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Layers size={14} /> Main Category
              </label>
              <select
                value={category}
                onChange={handleCategoryChange}
                className="w-full bg-[#16223F] border border-slate-600 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors cursor-pointer"
              >
                {Object.keys(activeCategoryMap).map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Subcategory</label>
              <select
                value={subCategory}
                onChange={(e) => { setSubCategory(e.target.value); setSpecs(INITIAL_SPECS); }}
                className="w-full bg-[#16223F] border border-slate-600 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors cursor-pointer"
              >
                {(activeCategoryMap[category] || []).map((subCat) => (
                  <option key={subCat} value={subCat}>{subCat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Structured Product Specifications */}
          <div className="p-5 bg-[#0B132B] border border-slate-700 rounded-2xl space-y-4">
                        <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Key Product Specifications (Optional Buyer Info)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Tailored buyer details for <span className="text-[#FF5A00] font-bold">{subCategory || category}</span> so customers can inspect key info before closing a deal.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {getSpecFieldsForSubCategory(category, subCategory).map((field) => (
                <input
                  key={field.key}
                  type="text"
                  value={specs[field.key] || ''}
                  onChange={(e) => handleSpecChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full bg-[#16223F] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF5A00]"
                />
              ))}
            </div>
          </div>

          {/* Direct File Upload via Cloudinary */}
          <div className="space-y-4">
            {/* Photos Upload */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <UploadCloud size={16} className="text-[#FF5A00]" /> Product Photos (Required - Up to {MAX_IMAGES})
                </span>
                <span className="text-[11px] text-slate-400">{imageFiles.length}/{MAX_IMAGES} selected</span>
              </label>

              {imageFiles.length < MAX_IMAGES && (
                <div className="bg-[#0B132B] border-2 border-dashed border-slate-700 hover:border-[#FF5A00] transition-colors rounded-2xl p-5 text-center relative cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImagesChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center gap-1 pointer-events-none">
                    <span className="text-white font-bold text-sm">
                      {imageFiles.length > 0 ? '+ Add More Photos' : 'Tap here to select product photos'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Instant preview enabled - Tap X on any photo to remove it
                    </span>
                  </div>
                </div>
              )}

              {/* Instant Photo Previews with Individual Delete */}
              {imageFiles.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 pt-1">
                  {imageFiles.map((file, idx) => (
                    <div
                      key={file.name + '-' + idx}
                      className="relative group rounded-xl overflow-hidden border border-slate-700 bg-[#0B132B] aspect-square"
                    >
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-[#FF5A00] text-white text-[9px] font-black px-1.5 py-0.5 rounded">
                          COVER
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        title="Remove photo"
                        className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-black shadow-md"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Video Upload (Optional) */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <UploadCloud size={16} className="text-[#FF5A00]" /> Product Video (Optional)
                </span>
                <span className="text-[11px] text-slate-500">Max {MAX_VIDEO_MB}MB (MP4/MOV/WebM)</span>
              </label>

              {!videoFile ? (
                <div className="bg-[#0B132B] border-2 border-dashed border-slate-700 hover:border-[#FF5A00] transition-colors rounded-2xl p-4 text-center relative cursor-pointer">
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleVideoChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center gap-1 pointer-events-none">
                    <span className="text-white font-bold text-sm">Tap here to add a short product video</span>
                    <span className="text-[10px] text-slate-500">Shows buyers the real item in action</span>
                  </div>
                </div>
              ) : (
                <div className="bg-[#0B132B] border border-slate-700 rounded-2xl p-3 space-y-2">
                  <video
                    src={URL.createObjectURL(videoFile)}
                    controls
                    className="w-full max-h-56 rounded-xl bg-black"
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-emerald-400 font-bold truncate">
                      {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(1)} MB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setVideoFile(null)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-lg font-bold shrink-0"
                    >
                      &times; Remove Video
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Description &amp; Details</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows="4"
              placeholder={isMerchantMode ? "Describe product specs, warranty, and box contents..." : "Describe your item condition, service coverage, or working hours..."}
              className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors resize-none"
            ></textarea>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <MapPin size={14} /> {isMerchantMode ? 'Escrow Fulfillment Hub' : 'Service Area / City & State'}
            </label>
            {isMerchantMode ? (
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors cursor-pointer"
              >
                <option value="Lagos Hub">Lagos Escrow Hub</option>
                <option value="Abuja Hub">Abuja Escrow Hub</option>
                <option value="Port Harcourt Hub">Port Harcourt Escrow Hub</option>
              </select>
            ) : (
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Surulere, Lagos or Wuse 2, Abuja"
                className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF5A00] transition-colors"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-4 rounded-xl transition-all shadow-[0_4px_20px_rgba(255,90,0,0.4)] disabled:opacity-50 cursor-pointer text-sm uppercase tracking-wider border-none mt-4 flex justify-center items-center gap-2"
          >
            {loading ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Uploading Media &amp; Publishing...</>
            ) : (
              <><ShieldCheck size={18} /> {isMerchantMode ? 'Publish Merchant Product' : 'Publish Classified Listing'}</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}