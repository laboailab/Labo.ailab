import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";

import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // === INTEGRATIONS SETUP ===
  await setupAuth(app);
  registerAuthRoutes(app);
  registerChatRoutes(app);
  registerImageRoutes(app);
  registerObjectStorageRoutes(app);

  // === APP ROUTES ===

  // Materials
  app.get(api.materials.list.path, isAuthenticated, async (req: any, res) => {
    try {
      const materials = await storage.getMaterials();
      res.json(materials);
    } catch (err) {
      console.error("Error fetching materials:", err);
      res.status(500).json({ message: "Failed to fetch materials" });
    }
  });

  // Labs
  app.get(api.labs.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const labs = await storage.getLabs(userId);
    res.json(labs);
  });

  app.get(api.labs.get.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const lab = await storage.getLab(Number(req.params.id));
    
    if (!lab) {
      return res.status(404).json({ message: "Lab not found" });
    }
    // Simple permission check
    if (lab.userId !== userId) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    res.json(lab);
  });

  app.post(api.labs.react.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const lab = await storage.getLab(id);
      if (!lab) return res.status(404).json({ message: "Lab not found" });
      if (lab.userId !== req.user.claims.sub) return res.status(403).json({ message: "Unauthorized" });

      const input = api.labs.react.input.parse(req.body);
      
      const prompt = `You are a virtual science lab simulation engine. 
A user is combining the following materials in a virtual lab:
${JSON.stringify(input.materials)}
Conditions: ${JSON.stringify(input.conditions)}

Infer the reaction outcome. Be scientifically accurate.
If NO chemical reaction occurs, set "reaction" to false and list the original materials in the "products" array as they still exist in the mixture.

Return ONLY a JSON object in this format:
{
  "reaction": true | false,
  "reaction_type": "acid-base | precipitation | gas evolution | redox | none",
  "products": [
    {
      "name": "Full product name",
      "formula": "Chemical formula",
      "physical_state": "solid | liquid | gas",
      "color": "Color description",
      "smell": "Smell description",
      "chemical_properties": "Brief description of chemical properties",
      "hazards": ["hazard1", "hazard2"]
    }
  ],
  "visual": "description of visual changes (even if it's just 'no change')",
  "gas": "description of gas if any, else null",
  "smell": "description of smell if any",
  "temperature_change": "increase | decrease | none",
  "safety_warnings": ["warning1", "warning2"],
  "explanation": "student-friendly explanation of WHY a reaction happened or WHY it did not"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const reactionData = JSON.parse(response.choices[0]?.message?.content || "{}");
      res.json(reactionData);
    } catch (err) {
      console.error("AI Reaction Error:", err);
      res.status(500).json({ message: "Failed to simulate reaction" });
    }
  });

  app.post(api.labs.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.labs.create.input.parse({
        ...req.body,
        userId: req.user.claims.sub
      });
      const lab = await storage.createLab(input);
      res.status(201).json(lab);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.labs.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getLab(id);
      
      if (!existing) return res.status(404).json({ message: "Lab not found" });
      if (existing.userId !== req.user.claims.sub) return res.status(403).json({ message: "Unauthorized" });

      const input = api.labs.update.input.parse(req.body);
      const lab = await storage.updateLab(id, input);
      res.json(lab);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.labs.delete.path, isAuthenticated, async (req: any, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getLab(id);
    
    if (!existing) return res.status(404).json({ message: "Lab not found" });
    if (existing.userId !== req.user.claims.sub) return res.status(403).json({ message: "Unauthorized" });

    await storage.deleteLab(id);
    res.status(204).send();
  });

  // Protocols
  app.get(api.protocols.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const protocols = await storage.getProtocols(userId);
    res.json(protocols);
  });

  app.get(api.protocols.get.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const protocol = await storage.getProtocol(Number(req.params.id));
    
    if (!protocol) {
      return res.status(404).json({ message: "Protocol not found" });
    }
    // Allow public or owner access
    if (!protocol.isPublic && protocol.userId !== userId) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    res.json(protocol);
  });

  app.post(api.protocols.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.protocols.create.input.parse({
        ...req.body,
        userId: req.user.claims.sub
      });
      const protocol = await storage.createProtocol(input);
      res.status(201).json(protocol);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.protocols.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getProtocol(id);
      
      if (!existing) return res.status(404).json({ message: "Protocol not found" });
      if (existing.userId !== req.user.claims.sub) return res.status(403).json({ message: "Unauthorized" });

      const input = api.protocols.update.input.parse(req.body);
      const protocol = await storage.updateProtocol(id, input);
      res.json(protocol);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.protocols.delete.path, isAuthenticated, async (req: any, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getProtocol(id);
    
    if (!existing) return res.status(404).json({ message: "Protocol not found" });
    if (existing.userId !== req.user.claims.sub) return res.status(403).json({ message: "Unauthorized" });

    await storage.deleteProtocol(id);
    res.status(204).send();
  });

  return httpServer;
}
