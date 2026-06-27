import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { orders, orderItems } from "@workspace/db";
import { GetOrderParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/orders/:id", async (req, res) => {
  const parsed = GetOrderParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid order ID" });
    return;
  }

  const orderResult = await db
    .select()
    .from(orders)
    .where(eq(orders.id, parsed.data.id))
    .limit(1);

  if (orderResult.length === 0) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const itemsResult = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, parsed.data.id));

  const order = orderResult[0];
  const response = {
    id: order.id,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    status: order.status,
    total: order.total,
    createdAt: order.createdAt,
    items: itemsResult.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
  };

  logger.info({ orderId: order.id }, "Fetched order");
  res.json(response);
});

export default router;
