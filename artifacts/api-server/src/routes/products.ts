import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { products } from "@workspace/db";
import { ListProductsQueryParams, GetProductParams } from "@workspace/api-zod";
import { ilike, or, eq } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/products", async (req, res) => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }
  const q = parsed.data.q;

  let results;
  if (q) {
    const pattern = `%${q}%`;
    results = await db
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
  } else {
    results = await db.select().from(products);
  }

  logger.info({ count: results.length, q: q ?? null }, "Listed products");
  res.json(results);
});

router.get("/products/:id", async (req, res) => {
  const parsed = GetProductParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const result = await db
    .select()
    .from(products)
    .where(eq(products.id, parsed.data.id))
    .limit(1);

  if (result.length === 0) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(result[0]);
});

export default router;
