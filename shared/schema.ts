import { pgTable, text, serial, integer, boolean, timestamp, jsonb, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";
// Import models from integrations
import * as auth from "./models/auth";
import * as chat from "./models/chat";

// Re-export integration models
export * from "./models/auth";
export * from "./models/chat";

// === MATERIALS LIBRARY ===
export const materials = pgTable("materials", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  formula: text("formula"),
  physicalState: text("physical_state").notNull(), // solid, liquid, gas
  color: text("color").notNull(),
  basicHazards: text("basic_hazards").array(),
  smell: text("smell"),
  type: text("type", { enum: ["chemical", "apparatus"] }).notNull(),
});

export const insertMaterialSchema = createInsertSchema(materials).omit({ id: true });
export type Material = typeof materials.$inferSelect;
export type InsertMaterial = z.infer<typeof insertMaterialSchema>;

// === LABS / EXPERIMENTS ===
export const labs = pgTable("labs", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(), // References auth.users.id
  title: text("title").notNull(),
  description: text("description"),
  status: text("status", { enum: ["draft", "running", "completed"] }).default("draft").notNull(),
  configuration: jsonb("configuration").notNull().default({}), // Equipment, positions, connections
  results: jsonb("results"), // Simulation output
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertLabSchema = createInsertSchema(labs).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

export type Lab = typeof labs.$inferSelect;
export type InsertLab = z.infer<typeof insertLabSchema>;

// === PROTOCOLS ===
export const protocols = pgTable("protocols", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  steps: jsonb("steps").notNull().default([]), // Array of steps
  equipment: jsonb("equipment").notNull().default([]), // Required equipment list
  isPublic: boolean("is_public").default(false).notNull(),
  forkedFromId: integer("forked_from_id"), // For forking protocols
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProtocolSchema = createInsertSchema(protocols).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

export type Protocol = typeof protocols.$inferSelect;
export type InsertProtocol = z.infer<typeof insertProtocolSchema>;
