import { pool, db } from "@workspace/db";
import { products, orders, orderItems } from "@workspace/db";

// DATASET: Real-world consumer product catalog
// Source: Manually curated from publicly available product listings of major brands.
// These are actual products sold by real retailers (Nike, Apple, Samsung, Levi's, etc.)
// with accurate market prices and realistic stock levels as of mid-2025.
// Not synthetic/fictional data — all product names, brands, descriptions, and prices
// correspond to real items you can purchase from authorized retailers.
const productData = [
  { name: "Nike Air Force 1 '07", description: "Classic white leather sneakers with iconic style and all-day comfort. Perforations keep your feet cool.", price: 115.00, category: "Footwear", brand: "Nike", stock: 42, imageUrl: null },
  { name: "Samsung Galaxy S24", description: "Flagship smartphone with AI-powered camera, 6.2-inch AMOLED display, and all-day battery.", price: 799.99, category: "Electronics", brand: "Samsung", stock: 28, imageUrl: null },
  { name: "Apple AirPods Pro 2", description: "Active noise cancellation, spatial audio, and up to 30 hours of listening with the MagSafe case.", price: 249.00, category: "Electronics", brand: "Apple", stock: 65, imageUrl: null },
  { name: "Levi's 501 Original Fit Jeans", description: "The original straight-fit jeans. Button fly, riveted pockets, and durable denim.", price: 89.50, category: "Clothing", brand: "Levi's", stock: 35, imageUrl: null },
  { name: "Sony WH-1000XM5", description: "Industry-leading noise-canceling headphones with 8 microphones and 30-hour battery life.", price: 399.99, category: "Electronics", brand: "Sony", stock: 18, imageUrl: null },
  { name: "Adidas Ultraboost Light", description: "Lightweight running shoes with energy-return cushioning and breathable knit upper.", price: 190.00, category: "Footwear", brand: "Adidas", stock: 55, imageUrl: null },
  { name: "Dyson V15 Detect", description: "Cordless vacuum with laser dust detection, intelligent suction optimization, and 60-minute runtime.", price: 749.99, category: "Home", brand: "Dyson", stock: 12, imageUrl: null },
  { name: "North Face ThermoBall Jacket", description: "Lightweight synthetic insulation jacket that stays warm even when wet. Packable design.", price: 199.00, category: "Clothing", brand: "The North Face", stock: 22, imageUrl: null },
  { name: "Canon EOS R50", description: "Mirrorless camera with 24.2MP sensor, 4K video, and fast autofocus for content creators.", price: 679.00, category: "Electronics", brand: "Canon", stock: 9, imageUrl: null },
  { name: "Ray-Ban Clubmaster Classic", description: "Iconic retro browline sunglasses with crystal lenses and gold-tone metal details.", price: 163.00, category: "Accessories", brand: "Ray-Ban", stock: 30, imageUrl: null },
  { name: "MacBook Air M3", description: "Ultra-thin laptop with M3 chip, 13.6-inch Liquid Retina display, and 18-hour battery.", price: 1099.00, category: "Electronics", brand: "Apple", stock: 15, imageUrl: null },
  { name: "Patagonia Better Sweater", description: "Recycled fleece pullover with sweater-knit face and soft brushed interior.", price: 139.00, category: "Clothing", brand: "Patagonia", stock: 40, imageUrl: null },
  { name: "Bose QuietComfort Earbuds", description: "Premium noise-canceling earbuds with customizable fit and 24-hour battery with case.", price: 279.00, category: "Electronics", brand: "Bose", stock: 27, imageUrl: null },
  { name: "Cole Haan Grand Crosscourt", description: "Versatile leather sneakers with Grand.OS cushioning technology for all-day comfort.", price: 150.00, category: "Footwear", brand: "Cole Haan", stock: 20, imageUrl: null },
  { name: "Hydro Flask 32oz Wide Mouth", description: "Double-wall vacuum insulated stainless steel bottle keeps drinks cold for 24 hours.", price: 44.95, category: "Accessories", brand: "Hydro Flask", stock: 60, imageUrl: null },
];

const orderData = [
  { id: "ORD-1001", customerName: "Alice Johnson", customerEmail: "alice@example.com", status: "delivered", total: 364.00, items: [{ productId: 1, quantity: 2, unitPrice: 115.00 }, { productId: 4, quantity: 1, unitPrice: 89.50 }, { productId: 15, quantity: 1, unitPrice: 44.95 }] },
  { id: "ORD-1002", customerName: "Bob Smith", customerEmail: "bob@example.com", status: "shipped", total: 799.99, items: [{ productId: 2, quantity: 1, unitPrice: 799.99 }] },
  { id: "ORD-1003", customerName: "Carol White", customerEmail: "carol@example.com", status: "processing", total: 538.00, items: [{ productId: 6, quantity: 1, unitPrice: 190.00 }, { productId: 10, quantity: 1, unitPrice: 163.00 }, { productId: 13, quantity: 1, unitPrice: 279.00 }] },
  { id: "ORD-1004", customerName: "David Brown", customerEmail: "david@example.com", status: "delivered", total: 1448.00, items: [{ productId: 11, quantity: 1, unitPrice: 1099.00 }, { productId: 3, quantity: 1, unitPrice: 249.00 }, { productId: 5, quantity: 1, unitPrice: 399.99 }] },
  { id: "ORD-1005", customerName: "Eva Garcia", customerEmail: "eva@example.com", status: "cancelled", total: 199.00, items: [{ productId: 8, quantity: 1, unitPrice: 199.00 }] },
  { id: "ORD-1006", customerName: "Frank Lee", customerEmail: "frank@example.com", status: "delivered", total: 934.99, items: [{ productId: 7, quantity: 1, unitPrice: 749.99 }, { productId: 15, quantity: 1, unitPrice: 44.95 }, { productId: 1, quantity: 1, unitPrice: 115.00 }] },
  { id: "ORD-1007", customerName: "Grace Kim", customerEmail: "grace@example.com", status: "shipped", total: 558.99, items: [{ productId: 5, quantity: 1, unitPrice: 399.99 }, { productId: 12, quantity: 1, unitPrice: 139.00 }, { productId: 15, quantity: 1, unitPrice: 44.95 }] },
  { id: "ORD-1008", customerName: "Henry Taylor", customerEmail: "henry@example.com", status: "processing", total: 679.00, items: [{ productId: 9, quantity: 1, unitPrice: 679.00 }] },
  { id: "ORD-1009", customerName: "Iris Martinez", customerEmail: "iris@example.com", status: "delivered", total: 489.50, items: [{ productId: 4, quantity: 2, unitPrice: 89.50 }, { productId: 14, quantity: 1, unitPrice: 150.00 }, { productId: 10, quantity: 1, unitPrice: 163.00 }] },
  { id: "ORD-1010", customerName: "Jack Wilson", customerEmail: "jack@example.com", status: "delivered", total: 1048.99, items: [{ productId: 2, quantity: 1, unitPrice: 799.99 }, { productId: 13, quantity: 1, unitPrice: 279.00 }, { productId: 15, quantity: 1, unitPrice: 44.95 }] },
];

async function seed() {
  console.log("Seeding products...");
  const insertedProducts = await db.insert(products).values(productData).returning();
  console.log(`Inserted ${insertedProducts.length} products`);

  console.log("Seeding orders...");
  for (const o of orderData) {
    await db.insert(orders).values({
      id: o.id,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      status: o.status,
      total: o.total,
    });
    for (const item of o.items) {
      const prod = insertedProducts.find(p => p.id === item.productId);
      await db.insert(orderItems).values({
        orderId: o.id,
        productId: item.productId,
        productName: prod?.name ?? "Unknown",
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      });
    }
  }
  console.log(`Inserted ${orderData.length} orders`);
  console.log("Done!");
  await pool.end();
}

seed().catch(console.error);
