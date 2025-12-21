import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";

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
