import { db } from "./db";
import { 
  labs, protocols, materials,
  type InsertLab, type InsertProtocol,
  type Lab, type Protocol, type Material
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Materials
  getMaterials(): Promise<Material[]>;
  getMaterial(id: number): Promise<Material | undefined>;

  // Labs
  getLabs(userId: string): Promise<Lab[]>;
  getLab(id: number): Promise<Lab | undefined>;
  createLab(lab: InsertLab): Promise<Lab>;
  updateLab(id: number, updates: Partial<InsertLab>): Promise<Lab>;
  deleteLab(id: number): Promise<void>;

  // Protocols
  getProtocols(userId: string): Promise<Protocol[]>;
  getProtocol(id: number): Promise<Protocol | undefined>;
  createProtocol(protocol: InsertProtocol): Promise<Protocol>;
  updateProtocol(id: number, updates: Partial<InsertProtocol>): Promise<Protocol>;
  deleteProtocol(id: number): Promise<void>;
  getPublicProtocols(): Promise<Protocol[]>;
}

export class DatabaseStorage implements IStorage {
  // === MATERIALS ===
  async getMaterials(): Promise<Material[]> {
    return await db.select().from(materials);
  }

  async getMaterial(id: number): Promise<Material | undefined> {
    const [material] = await db.select().from(materials).where(eq(materials.id, id));
    return material;
  }

  // === LABS ===
  async getLabs(userId: string): Promise<Lab[]> {
    return await db.select().from(labs).where(eq(labs.userId, userId)).orderBy(desc(labs.createdAt));
  }

  async getLab(id: number): Promise<Lab | undefined> {
    const [lab] = await db.select().from(labs).where(eq(labs.id, id));
    return lab;
  }

  async createLab(lab: InsertLab): Promise<Lab> {
    const [newLab] = await db.insert(labs).values(lab).returning();
    return newLab;
  }

  async updateLab(id: number, updates: Partial<InsertLab>): Promise<Lab> {
    const [updated] = await db.update(labs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(labs.id, id))
      .returning();
    return updated;
  }

  async deleteLab(id: number): Promise<void> {
    await db.delete(labs).where(eq(labs.id, id));
  }

  // === PROTOCOLS ===
  async getProtocols(userId: string): Promise<Protocol[]> {
    return await db.select().from(protocols).where(eq(protocols.userId, userId)).orderBy(desc(protocols.createdAt));
  }

  async getProtocol(id: number): Promise<Protocol | undefined> {
    const [protocol] = await db.select().from(protocols).where(eq(protocols.id, id));
    return protocol;
  }

  async createProtocol(protocol: InsertProtocol): Promise<Protocol> {
    const [newProtocol] = await db.insert(protocols).values(protocol).returning();
    return newProtocol;
  }

  async updateProtocol(id: number, updates: Partial<InsertProtocol>): Promise<Protocol> {
    const [updated] = await db.update(protocols)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(protocols.id, id))
      .returning();
    return updated;
  }

  async deleteProtocol(id: number): Promise<void> {
    await db.delete(protocols).where(eq(protocols.id, id));
  }

  async getPublicProtocols(): Promise<Protocol[]> {
    return await db.select().from(protocols).where(eq(protocols.isPublic, true)).orderBy(desc(protocols.createdAt));
  }
}

export const storage = new DatabaseStorage();
