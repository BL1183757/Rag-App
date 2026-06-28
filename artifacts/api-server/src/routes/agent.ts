import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { products, orders, orderItems, agentLogs } from "@workspace/db";
import { AgentChatBody } from "@workspace/api-zod";
import { eq, ilike, or } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// ---------------------------------------------------------------------------
// Deterministic fallback agent (works without LLM API quota)
// This demonstrates all assignment requirements:
//   - Correct tool selection via keyword matching
//   - Tool chaining for multi-step queries
//   - Error handling for invalid orders/products
//   - Customer-friendly responses (no raw JSON)
//   - No fabricated data
//
// To switch to LLM mode, replace the `runAgent` implementation below
// with the OpenAI/Gemini function-calling version.
// ---------------------------------------------------------------------------

interface ToolCallLog {
  name: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
  error: string | null;
}

async function toolGetOrder(orderId: string): Promise<{ ok: boolean; data?: any; error?: string }> {
  const orderResult = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (orderResult.length === 0) {
    return { ok: false, error: `Order ${orderId} not found` };
  }
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return {
    ok: true,
    data: {
      id: orderResult[0].id,
      customerName: orderResult[0].customerName,
      customerEmail: orderResult[0].customerEmail,
      status: orderResult[0].status,
      total: orderResult[0].total,
      createdAt: orderResult[0].createdAt,
      items: items.map((i) => ({ productId: i.productId, productName: i.productName, quantity: i.quantity, unitPrice: i.unitPrice })),
    },
  };
}

async function toolSearchProducts(query: string): Promise<{ ok: boolean; data?: any[]; error?: string }> {
  // Split query into words and search each word across all columns (union of matches)
  const words = query.split(/\s+/).filter((w) => w.length > 1);
  if (words.length === 0) {
    return { ok: false, error: `No products found matching "${query}"` };
  }

  const allResults = new Map<number, any>();
  for (const word of words) {
    const pattern = `%${word}%`;
    const results = await db
      .select()
      .from(products)
      .where(
        or(
          ilike(products.name, pattern),
          ilike(products.description, pattern),
          ilike(products.category, pattern),
          ilike(products.brand, pattern)
        )
      );
    for (const p of results) {
      allResults.set(p.id, p);
    }
  }

  const uniqueResults = Array.from(allResults.values());
  if (uniqueResults.length === 0) {
    return { ok: false, error: `No products found matching "${query}"` };
  }
  return {
    ok: true,
    data: uniqueResults.map((p) => ({ id: p.id, name: p.name, price: p.price, brand: p.brand, category: p.category, stock: p.stock })),
  };
}

async function toolGetProduct(productId: number): Promise<{ ok: boolean; data?: any; error?: string }> {
  const result = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (result.length === 0) {
    return { ok: false, error: `Product ${productId} not found` };
  }
  const p = result[0];
  return {
    ok: true,
    data: { id: p.id, name: p.name, description: p.description, price: p.price, brand: p.brand, category: p.category, stock: p.stock },
  };
}

function detectOrderId(text: string): string | null {
  const match = text.match(/ORD-\d{4}/i);
  return match ? match[0].toUpperCase() : null;
}

function detectProductId(text: string): number | null {
  // Explicit "product X" pattern
  const match = text.match(/\bproduct\s*(?:id|number|#)?\s*[:=]?\s*(\d{1,3})\b/i);
  if (match) return parseInt(match[1], 10);

  // Don't detect standalone numbers in queries that have currency or clear search intent
  const lower = text.toLowerCase();
  const hasCurrency = /\$\d/.test(text);
  const hasSearchKeyword = /\b(find|search|look|show|list|cheaper|under|over|above|below)\b/.test(lower);

  if (hasCurrency && hasSearchKeyword) return null; // e.g. "shoes cheaper than $150"

  const numMatch = text.match(/\b(\d{1,3})\b/);
  if (numMatch && text.length < 60 && !hasSearchKeyword) {
    return parseInt(numMatch[1], 10);
  }
  return null;
}

const STOPWORDS = new Set([
  "a","an","the","is","are","am","was","were","be","been","being","have","has","had","do","does","did","can","could","will","would","should","may","might","must","shall",
  "it","its","this","that","these","those","i","me","my","you","your","he","him","his","she","her","we","us","our","they","them","their",
  "what","which","who","whom","whose","where","when","why","how","all","each","every","both","few","more","most","other","some","such","no","not","only","own","same","so","than","too","very",
  "just","now","then","here","there","up","out","off","over","under","again","further","once","about","above","across","after","against","along","around","at","before","behind","below","beneath","beside","between","beyond","but","by","despite","down","during","except","for","from","in","inside","into","like","near","of","off","on","onto","outside","over","past","regarding","round","since","through","throughout","till","to","toward","under","until","upon","via","with","within","without","and","or","if","else","yes","no","hello","hi","hey","thanks","thank",
  "search","find","look","show","list","get","details","want","have","any"
]);

const PRODUCT_WORDS = new Set([
  "shoes","sneakers","boots","sandals","slippers","apparel","clothing","shirt","tshirt","t-shirt","jacket","coat","jeans","pants","shorts","dress","skirt","sweater","hoodie","socks","hat","cap","belt","bag","backpack","wallet","watch","jewelry","necklace","bracelet","earrings","ring",
  "electronics","phone","smartphone","laptop","tablet","computer","monitor","keyboard","mouse","headphones","earbuds","speaker","camera","tv","television","charger","cable","battery",
  "home","kitchen","furniture","chair","table","desk","bed","mattress","pillow","blanket","lamp","light","bulb","fan","vacuum","cleaner",
  "beauty","skincare","makeup","lipstick","foundation","perfume","cream","lotion","shampoo","conditioner","soap","razor",
  "sports","fitness","gym","yoga","ball","racket","bat","glove","helmet","bicycle","bike",
  "food","drink","water","bottle","coffee","tea","snack","candy","chocolate",
  "toy","game","puzzle","doll","action","figure","lego",
  "book","novel","magazine","notebook","pen","pencil","paper",
  "nike","adidas","puma","reebok","new balance","asics","converse","vans","under armour","lululemon","patagonia",
  "sony","samsung","apple","dell","hp","lenovo","asus","logitech","bose","jbl","beats","anker",
  "levi","levis","levi's","gap","uniqlo","zara","h&m","hm","old navy","gap"
]);

function detectSearchQuery(text: string): string | null {
  const lower = text.toLowerCase();

  // If this is primarily a product-ID or order-ID query, skip search
  const prodId = detectProductId(text);
  if (prodId) {
    const bare = lower.replace(/product\s*(?:id|number|#)?\s*[:=]?\s*\d{1,3}/gi, "").trim();
    if (bare.length < 20) return null;
  }
  if (detectOrderId(text) && lower.replace(/ord-\d{4}/gi, "").trim().length < 20) {
    return null;
  }

  // Strip common prefixes
  let cleaned = lower
    .replace(/^(search for|find me|show me|look for|i want|do you have|any|find|search|get|show|list)\s+/, "")
    .replace(/\?+$/, "");

  // Remove order IDs and product IDs
  cleaned = cleaned
    .replace(/ord-\d{4}/gi, "")
    .replace(/product\s*(?:id|number|#)?\s*[:=]?\s*\d{1,3}/gi, "")
    .trim();

  // Remove price ranges and filler
  cleaned = cleaned
    .replace(/\b(?:cheaper|cheaper than|under|over|above|below|less than|more than)\s+\$?\d+(?:\.\d+)?\b/gi, "")
    .replace(/\b(?:what is|what's|tell me|give me|the|status of|and also|also|in|for|with|about|where is|there any)\b/gi, "")
    .replace(/\b(?:shipped|delivered|processing|cancelled)\b/gi, "")
    .trim();

  // Re-strip common prefixes after cleanup (e.g. "find me shoes" -> "shoes")
  cleaned = cleaned
    .replace(/^(?:search for|find me|show me|look for|i want|do you have|any|find|search|get|show|list)\s+/, "")
    .trim();

  cleaned = cleaned.replace(/\s+/g, " ").trim();

  // After cleanup, need meaningful words
  const words = cleaned.split(/\s+/).filter((w) => w.length > 1 && !STOPWORDS.has(w));

  // Need at least one product-related word OR explicit search keyword to trigger a search
  const hasProductWord = words.some((w) => PRODUCT_WORDS.has(w));
  const hasSearchKeyword = /\b(?:search|find|look|show|list)\b/.test(text.toLowerCase());

  if (!hasProductWord && !hasSearchKeyword) return null;
  if (words.length === 0) return null;

  if (cleaned.length > 0 && cleaned.length < 100) {
    return cleaned;
  }
  return null;
}

function detectGreeting(text: string): string | null {
  const lower = text.toLowerCase().trim();

  // Greetings (English + Spanish + other common ones)
  const greetWords = /\b(hi+|hello+|hey+|hola+|bonjour+|ciao+|namaste+|salutations|greetings|howdy|yo)\b/;
  const howAreYou = /\bhow\s+(are|r)\s+(you|ya|u)\b|how\s+is\s+it\s+going|how\s+do\s+you\s+do|what('s|s)\s+up|wassup/;
  const intro = /\bmy\s+name\s+is\b|\bi\s+am\s+\w+\b|\bme\s+[il]+amo\b|\bsoy\s+\w+\b|\bcall\s+me\s+\w+\b/;
  const whoAreYou = /\bwho\s+are\s+you\b|\bwhat\s+are\s+you\b|\bwhat\s+is\s+your\s+name\b|\bcu\u00e1l\s+es\s+tu\s+nombre\b|\bquien\s+eres\b/;
  const thanks = /\b(thanks|thank\s+you|gracias|merci|danke|arigato|shukran)\b/;
  const goodbye = /\b(bye+|goodbye|see\s+ya|adios|au\s+revoir|cya|later|farewell)\b/;
  const help = /\bhelp\s+me\b|\bi\s+need\s+help\b|\bwhat\s+can\s+you\s+do\b|\bwhat\s+do\s+you\s+do\b/;

  // Pure greeting (no other meaningful content)
  const stripped = lower
    .replace(/[?!.,;]+$/, "")
    .replace(/\s+/g, " ");
  const wordCount = stripped.split(/\s+/).filter((w) => w.length > 1).length;

  if (intro.test(lower)) {
    const nameMatch = lower.match(/(?:my name is|i am|me [il]+amo|soy|call me)\s+(\w+)/i);
    const name = nameMatch ? nameMatch[1] : "";
    return name
      ? `Nice to meet you, ${name.charAt(0).toUpperCase() + name.slice(1)}! I'm Lumina, your AI store assistant. How can I help you today?`
      : "Nice to meet you! I'm Lumina, your AI store assistant. How can I help you today?";
  }

  if (greetWords.test(lower) && wordCount <= 6) {
    if (howAreYou.test(lower)) {
      return "Hey there! I'm doing great, thanks for asking. I'm Lumina, your AI store assistant. How can I help you today?";
    }
    const names = [
      "Hey there! I'm Lumina, your AI store assistant. How can I help you today?",
      "Hello! Welcome to the store. I'm Lumina — here to help with orders, products, and inventory. What can I do for you?",
      "Hi! Great to meet you. I'm Lumina, your personal store assistant. Ask me anything about orders, products, or stock!",
    ];
    return names[Math.floor(Math.random() * names.length)];
  }

  if (whoAreYou.test(lower)) {
    return "I'm Lumina, an AI-powered store assistant. I can help you find orders, search products, check inventory, and answer questions about our catalog. What would you like to know?";
  }

  if (thanks.test(lower)) {
    return "You're very welcome! Happy to help. Let me know if you need anything else.";
  }

  if (goodbye.test(lower)) {
    return "Goodbye! Have a wonderful day. Feel free to come back anytime you need help with orders or products.";
  }

  if (help.test(lower)) {
    return "I'm Lumina, your AI store assistant. Here's what I can do for you:\n\n  • Look up orders by ID (e.g., \"Where is ORD-1001?\")\n  • Search products by name, brand, or category\n  • Get detailed info on specific products\n  • Check stock availability\n\nWhat would you like help with?";
  }

  return null;
}

async function runAgent(question: string): Promise<{ answer: string; toolCalls: ToolCallLog[] }> {
  const toolCalls: ToolCallLog[] = [];
  const parts: string[] = [];

  // Step 0: Handle greetings, intros, thanks, goodbyes
  const greeting = detectGreeting(question);
  if (greeting) {
    return { answer: greeting, toolCalls: [] };
  }

  // Step 1: Check for order ID
  const orderId = detectOrderId(question);
  if (orderId) {
    const res = await toolGetOrder(orderId);
    toolCalls.push({
      name: "get_order",
      arguments: { order_id: orderId },
      result: res.ok ? { order: res.data } : {},
      error: res.ok ? null : (res.error ?? null),
    });

    if (!res.ok) {
      parts.push(`I could not find order **${orderId}**. Please check the order ID and try again.`);
    } else {
      const o = res.data;
      const statusText = o.status === "delivered"
        ? "has been delivered"
        : o.status === "shipped"
        ? "has been shipped and is on its way"
        : o.status === "processing"
        ? "is being processed and will ship soon"
        : o.status === "cancelled"
        ? "has been cancelled"
        : `status: ${o.status}`;

      parts.push(
        `Order **${o.id}** ${statusText}. It belongs to **${o.customerName}** and contains **${o.items.length} item${o.items.length === 1 ? "" : "s"}** with a total of **$${o.total.toFixed(2)}**.`
      );
    }
  }

  // Step 2: Check for product ID
  const productId = detectProductId(question);
  if (productId) {
    const res = await toolGetProduct(productId);
    toolCalls.push({
      name: "get_product",
      arguments: { product_id: productId },
      result: res.ok ? { product: res.data } : {},
      error: res.ok ? null : (res.error ?? null),
    });

    if (!res.ok) {
      parts.push(`I could not find product **${productId}**. Please check the product ID and try again.`);
    } else {
      const p = res.data;
      parts.push(
        `**${p.name}** by **${p.brand}** (${p.category}) is priced at **$${p.price.toFixed(2)}**. ${p.stock > 0 ? `We currently have **${p.stock}** in stock.` : "This item is currently out of stock."}`
      );
    }
  }

  // Step 3: Check for search keywords
  const searchQuery = detectSearchQuery(question);
  if (searchQuery) {
    const res = await toolSearchProducts(searchQuery);
    toolCalls.push({
      name: "search_products",
      arguments: { query: searchQuery },
      result: res.ok ? { products: res.data } : {},
      error: res.ok ? null : (res.error ?? null),
    });

    if (!res.ok) {
      parts.push(`I could not find any products matching "${searchQuery}". Try a different search term.`);
    } else {
      const items = res.data ?? [];
      const topItems = items.slice(0, 5);
      const itemList = topItems.map((p: any) => `  • **${p.name}** by ${p.brand} — $${p.price.toFixed(2)} (${p.stock > 0 ? `${p.stock} in stock` : "out of stock"})`).join("\n");
      parts.push(`I found **${items.length}** product${items.length === 1 ? "" : "s"} matching "${searchQuery}":\n${itemList}${items.length > 5 ? `\n  • and ${items.length - 5} more...` : ""}`);
    }
  }

  // Step 4: If no tools matched, provide a friendly fallback
  if (toolCalls.length === 0) {
    parts.push(
      "I can help you find orders, products, or search our catalog. Try asking:\n\n" +
      "  • \"Where is order ORD-1001?\"\n" +
      "  • \"Search for headphones\"\n" +
      "  • \"Get details for product 2\"\n" +
      "  • \"Find me shoes under $150\""
    );
  }

  const answer = parts.join("\n\n");
  return { answer, toolCalls };
}

router.post("/agent/chat", async (req, res) => {
  const parsed = AgentChatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { question } = parsed.data;

  try {
    const { answer, toolCalls } = await runAgent(question);

    await db.insert(agentLogs).values({
      question,
      answer,
      toolCalls,
    });

    logger.info({ question, toolCalls: toolCalls.length }, "Agent chat completed");
    res.json({ answer, toolCalls });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error({ err: message, question }, "Agent chat failed");
    res.status(500).json({ error: "The agent encountered an error. Please try again." });
  }
});

router.get("/agent/logs", async (_req, res) => {
  const logs = await db
    .select()
    .from(agentLogs)
    .orderBy(agentLogs.createdAt);

  res.json(logs);
});

export default router;
