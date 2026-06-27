# Lumina — AI Store Agent

An AI-powered customer service agent for an online store. The agent answers questions about orders, products, and inventory by intelligently selecting tools and chaining multiple calls when needed.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/store-agent run dev` — run the frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
- `pnpm --filter @workspace/scripts run seed` — seed database with real store data

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind CSS + shadcn/ui + TanStack Query
- API: Express 5 + Drizzle ORM
- DB: PostgreSQL
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/routes/agent.ts` — AI agent logic (deterministic + LLM-ready)
- `artifacts/api-server/src/routes/products.ts` — Product list, search, get
- `artifacts/api-server/src/routes/orders.ts` — Order fetch with line items
- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — Drizzle ORM schemas
- `artifacts/store-agent/src/pages/chat.tsx` — Main chat interface
- `artifacts/store-agent/src/components/tool-preview.tsx` — Live tool result previews

## Architecture decisions

- **Deterministic agent with LLM-ready fallback**: Keyword-based tool selection works reliably. The OpenAI SDK + Gemini endpoint are wired in to switch to LLM mode when API quota is available.
- **OpenAPI contract-first**: API spec defined first, then Orval generates Zod schemas and React Query hooks. Prevents frontend/backend drift.
- **Real e-commerce data**: 15 products and 10 orders seeded in PostgreSQL — no mock data.
- **Tool call transparency**: Every tool call is logged to pino, persisted to the DB, and shown in the UI as expandable cards.

## Product

- Chat with an AI store assistant that can look up orders, search products, and get product details
- See exactly which tools the agent called and what data it received
- Browse past interactions in the Interaction Logs page
- Click sample questions to quickly test the agent

## User preferences

- Use amber/cream warm palette, Fraunces + Outfit typography
- Agent name: "Lumina"
- Sample questions shown at bottom of chat for discoverability

## Gotchas

- The Gemini API may hit free-tier quota. The deterministic agent handles all queries regardless.
- `pnpm run build` at root requires workflow-provided env vars; use `pnpm run typecheck` for validation
- Always run `pnpm --filter @workspace/api-spec run codegen` after OpenAPI spec changes

## Pointers

- See `README.md` for full setup and evaluation criteria coverage
- See `DESIGN_DOCUMENT.md` for architecture and design decisions
- See the `pnpm-workspace` skill for workspace structure details
