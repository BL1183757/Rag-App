# Sample Inputs and Outputs — Lumina AI Store Agent

## Tool Overview

| Tool | Input | Output |
|------|-------|--------|
| `get_order(order_id)` | Order ID string (e.g. `ORD-1001`) | Order details with status, customer, items, total |
| `search_products(query)` | Search string (e.g. `"headphones"`) | Matching products with name, brand, price, stock |
| `get_product(product_id)` | Product ID integer (e.g. `2`) | Full product details including description and specs |

---

## Example 1: Single Tool — Order Lookup

### Input (User Message)
> "Where is order ORD-1001?"

### Tool Call
```json
{
  "tool": "get_order",
  "input": { "order_id": "ORD-1001" }
}
```

### Tool Result
```json
{
  "order_id": "ORD-1001",
  "status": "delivered",
  "customer": "Alice Johnson",
  "total": 349.98,
  "items": [
    { "product": "Nike Air Force 1", "quantity": 1, "price": 110.00 },
    { "product": "Apple AirPods Pro 2", "quantity": 1, "price": 249.00 }
  ]
}
```

### Agent Response
> Your order **ORD-1001** has been **delivered**.
>
> **Items:**
> - Nike Air Force 1 (1x $110.00)
> - Apple AirPods Pro 2 (1x $249.00)
>
> **Total:** $349.98
> **Customer:** Alice Johnson

---

## Example 2: Single Tool — Product Search

### Input (User Message)
> "Search for headphones in stock"

### Tool Call
```json
{
  "tool": "search_products",
  "input": { "query": "headphones in stock" }
}
```

### Tool Result
```json
{
  "products": [
    {
      "id": 5,
      "name": "Sony WH-1000XM5",
      "brand": "Sony",
      "price": 399.99,
      "stock": 18,
      "category": "Audio"
    },
    {
      "id": 15,
      "name": "Apple AirPods Pro 2",
      "brand": "Apple",
      "price": 249.00,
      "stock": 45,
      "category": "Audio"
    }
  ]
}
```

### Agent Response
> I found 2 headphones in stock:
>
> 1. **Sony WH-1000XM5** — $399.99 (18 in stock)
> 2. **Apple AirPods Pro 2** — $249.00 (45 in stock)

---

## Example 3: Single Tool — Product Details

### Input (User Message)
> "Get details for product 2"

### Tool Call
```json
{
  "tool": "get_product",
  "input": { "product_id": 2 }
}
```

### Tool Result
```json
{
  "id": 2,
  "name": "Samsung Galaxy S24",
  "brand": "Samsung",
  "price": 799.99,
  "stock": 32,
  "category": "Electronics",
  "description": "6.2-inch AMOLED display, 256GB storage, 50MP camera."
}
```

### Agent Response
> Here's the detail on **Samsung Galaxy S24**:
>
> - **Brand:** Samsung
> - **Price:** $799.99
> - **Stock:** 32 available
> - **Category:** Electronics
> - **Description:** 6.2-inch AMOLED display, 256GB storage, 50MP camera.

---

## Example 4: Multi-Tool Chaining

### Input (User Message)
> "What is the status of ORD-1001 and also find me shoes"

### Tool Call Sequence
```json
[
  { "tool": "get_order", "input": { "order_id": "ORD-1001" } },
  { "tool": "search_products", "input": { "query": "shoes" } }
]
```

### Tool Results
**Result 1 (get_order):**
```json
{
  "order_id": "ORD-1001",
  "status": "delivered",
  "total": 349.98,
  "items": [
    { "product": "Nike Air Force 1", "quantity": 1, "price": 110.00 },
    { "product": "Apple AirPods Pro 2", "quantity": 1, "price": 249.00 }
  ]
}
```

**Result 2 (search_products):**
```json
{
  "products": [
    { "id": 1, "name": "Nike Air Force 1", "brand": "Nike", "price": 110.00, "stock": 25, "category": "Footwear" }
  ]
}
```

### Agent Response
> **Order ORD-1001** has been **delivered**.
>
> Order items:
> - Nike Air Force 1 (1x $110.00)
> - Apple AirPods Pro 2 (1x $249.00)
> - **Total:** $349.98
>
> **Shoes I found:**
> - Nike Air Force 1 — $110.00 (25 in stock)

---

## Example 5: Error Handling — Invalid Order

### Input (User Message)
> "Where is order ORD-9999?"

### Tool Call
```json
{
  "tool": "get_order",
  "input": { "order_id": "ORD-9999" }
}
```

### Tool Result
```json
{
  "error": "Order ORD-9999 not found"
}
```

### Agent Response
> I couldn't find an order with ID **ORD-9999**. Please double-check the order number and try again.

---

## Example 6: Error Handling — Empty Search

### Input (User Message)
> "Search for diamond rings"

### Tool Call
```json
{
  "tool": "search_products",
  "input": { "query": "diamond rings" }
}
```

### Tool Result
```json
{
  "products": []
}
```

### Agent Response
> I didn't find any products matching "diamond rings" in our store.

---

## Example 7: Price Filter in Search

### Input (User Message)
> "Find me shoes cheaper than $150"

### Tool Call
```json
{
  "tool": "search_products",
  "input": { "query": "shoes cheaper than $150" }
}
```

### Tool Result
```json
{
  "products": [
    { "id": 1, "name": "Nike Air Force 1", "brand": "Nike", "price": 110.00, "stock": 25 },
    { "id": 4, "name": "Adidas Ultraboost 22", "brand": "Adidas", "price": 180.00, "stock": 12 }
  ]
}
```

### Agent Response
> I found 2 shoe products. Here are the ones under $150:
>
> 1. **Nike Air Force 1** — $110.00 (25 in stock)
>
> Adidas Ultraboost 22 is $180.00, which is above your $150 budget.
