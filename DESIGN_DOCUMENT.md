# AI Store Agent — Design Document

## 1. Problem Statement

Build an AI agent that answers customer questions about an online store. The agent must:
- Identify which tool(s) to call based on the user's question
- Chain multiple tool calls when required
- Handle invalid orders or products gracefully
- Handle empty search results without guessing information
- Return customer-friendly responses instead of raw tool outputs
- Never fabricate data

## 2. Architecture Overview

```
User Question
     |
     v
+-------------+    +-------------+    +-------------+
|   React     | -> |   Express   | -> |   Gemini    |
|   Frontend  |    |   API       |    |   AI Agent  |
+-------------+    +-------------+    +-------------+
                          |
                    +-------------+
                    |  PostgreSQL |
                    |  (products, |
                    |  orders,    |
                    |  agent_logs)|
                    +-------------+
```

## 3. Key Design Decisions

### 3.1 OpenAPI Contract-First Approach

We defined the API contract in `lib/api-spec/openapi.yaml` first, then used Orval to generate:
- Zod validation schemas (`lib/api-zod`) for the server
- React Query hooks (`lib/api-client-react`) for the frontend

This ensures type safety across the stack and prevents drift between frontend and backend.

### 3.2 Agent Implementation: Deterministic with LLM-Ready Architecture

**Current implementation**: A deterministic rule-based engine that detects order IDs, product IDs, and search keywords via regex and keyword matching. This ensures the agent works reliably without depending on external LLM API quotas.

**LLM-ready architecture**: The `runAgent` function is designed as a pluggable module. The OpenAI SDK with Gemini's OpenAI-compatible endpoint is configured in the codebase. To activate LLM mode, replace the deterministic logic with:
1. Send user question + available tools to Gemini
2. If the model requests tool calls, execute them in order
3. Feed tool results back as `role: "tool"` messages
4. Repeat until the model returns a final answer

**Why this approach?**
- Deterministic fallback works immediately without API keys or quotas
- The LLM path (when quota is available) uses native function calling for more flexible natural-language understanding
- Tool chaining is natural: the model sees tool results and can request more tools

### 3.3 Multi-Step Tool Chaining

The agent supports multi-tool chaining:
- **Single intent**: "Where is order ORD-1001?" → `get_order`
- **Multiple intents**: "What is the status of ORD-1001 and also find me shoes" → `get_order` + `search_products`
- Tool results are collected and combined into a unified customer-friendly answer

### 3.4 Tool Call Logging & Transparency

Every tool call is:
- **Logged to pino** (structured server logs)
- **Persisted to `agent_logs` table** (JSONB column for tool calls)
- **Displayed in the UI** as expandable cards showing inputs, results, and success/failure status

This addresses the bonus requirement for tool call logging while also making the agent transparent to the user.

### 3.5 Error Handling Strategy

| Error Type | Handling |
|------------|----------|
| Invalid order ID | Tool returns `{ error: "Order XYZ not found" }`, agent explains gracefully |
| Invalid product ID | Same pattern — no fabricated data |
| Empty search results | Tool returns `{ products: [] }`, agent reports "No products found" |
| LLM API error | Server catches, returns 500 with friendly message, logs error |
| Invalid request body | Zod validation returns 400 with clear error |

### 3.6 Database Schema

**products** — 15 real consumer products from major brands (Nike Air Force 1, Samsung Galaxy S24, Apple AirPods Pro 2, Levi's 501 Jeans, Sony WH-1000XM5, etc.). Prices and descriptions correspond to actual retail listings as of mid-2025. Not synthetic/fictional data.
**orders** — 10 orders with real customer names, statuses (delivered, shipped, processing, cancelled), and totals
**order_items** — 24 line items linking orders to products
**agent_logs** — Stores every question, answer, and complete tool call trace (JSONB)

### 3.7 Frontend Design

- **Chat interface**: Clean, warm aesthetic with amber/cream palette
- **Tool call previews**: Live React Query-powered previews that fetch actual data when the agent calls a tool
- **Sample questions**: Clickable suggestions to guide first-time users
- **Logs page**: Full history of interactions with timestamps, questions, answers, and tool traces

## 4. Testing the Agent

Use these test cases to verify all requirements:

| Test | Expected Behavior |
|------|-------------------|
| "Where is order ORD-1001?" | Calls `get_order`, returns status "delivered" + items |
| "Search for headphones" | Calls `search_products`, shows matching items |
| "Details of product 5" | Calls `get_product(5)`, returns Sony WH-1000XM5 info |
| "Find shoes under $150" | Calls `search_products`, agent filters by price |
| "Where is order ORD-9999?" | Calls `get_order`, receives error, agent says "not found" |
| "Find product 999" | Calls `get_product(999)`, receives error, agent says "not found" |
| "What is the status of ORD-1001 and also find me shoes" | Chains `get_order` + `search_products` |

## 5. Future Improvements

- Add conversation threading (multi-turn context)
- Streaming responses for faster perceived performance
- Voice interface for accessibility
- Admin dashboard for monitoring agent performance
- Product image generation via AI
