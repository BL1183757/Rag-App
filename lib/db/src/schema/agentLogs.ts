import { pgTable, serial, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const agentLogs = pgTable("agent_logs", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  toolCalls: jsonb("tool_calls").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type AgentLog = typeof agentLogs.$inferSelect;
export type InsertAgentLog = typeof agentLogs.$inferInsert;
