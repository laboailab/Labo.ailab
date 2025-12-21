import { db } from "../server/db";
import { labs, protocols } from "../shared/schema";

async function seed() {
  console.log("Seeding database...");

  // Seed a sample protocol
  await db.insert(protocols).values({
    userId: "demo-user",
    title: "Basic Titration",
    description: "Standard protocol for acid-base titration.",
    steps: [
      { id: 1, text: "Fill burette with NaOH solution." },
      { id: 2, text: "Add 25ml of HCl to a conical flask." },
      { id: 3, text: "Add 2 drops of phenolphthalein indicator." },
      { id: 4, text: "Titrate until faint pink color persists." }
    ],
    equipment: ["Burette", "Conical Flask", "Pipette"],
    isPublic: true,
  });

  // Seed a sample lab
  await db.insert(labs).values({
    userId: "demo-user",
    title: "Titration Experiment 1",
    description: "Testing the concentration of unknown HCl sample.",
    status: "draft",
    configuration: {
      items: [
        { id: "item-1", type: "beaker", x: 100, y: 100, properties: { volume: 500 } },
        { id: "item-2", type: "flask", x: 300, y: 100, properties: { contents: "HCl" } }
      ]
    }
  });

  console.log("Seeding complete!");
}

seed().catch(console.error);
