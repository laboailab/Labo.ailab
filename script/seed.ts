import { db } from "../server/db";
import { labs, protocols, materials } from "../shared/schema";

async function seed() {
  console.log("Seeding database...");

  // Seed materials library
  const chemicals = [
    { name: "Hydrochloric Acid", formula: "HCl", physicalState: "liquid", color: "colorless", basicHazards: ["corrosive", "irritant"], smell: "pungent", type: "chemical" as const },
    { name: "Sulfuric Acid", formula: "H2SO4", physicalState: "liquid", color: "colorless", basicHazards: ["corrosive", "oxidizing"], smell: "odorless", type: "chemical" as const },
    { name: "Sodium Hydroxide", formula: "NaOH", physicalState: "solid", color: "white", basicHazards: ["corrosive"], smell: "odorless", type: "chemical" as const },
    { name: "Potassium Hydroxide", formula: "KOH", physicalState: "solid", color: "white", basicHazards: ["corrosive"], smell: "odorless", type: "chemical" as const },
    { name: "Sodium Chloride", formula: "NaCl", physicalState: "solid", color: "white", basicHazards: [], smell: "odorless", type: "chemical" as const },
    { name: "Sodium Carbonate", formula: "Na2CO3", physicalState: "solid", color: "white", basicHazards: ["irritant"], smell: "odorless", type: "chemical" as const },
    { name: "Copper(II) Sulfate", formula: "CuSO4", physicalState: "solid", color: "blue", basicHazards: ["harmful", "environmental hazard"], smell: "odorless", type: "chemical" as const },
    { name: "Silver Nitrate", formula: "AgNO3", physicalState: "solid", color: "white", basicHazards: ["corrosive", "oxidizing"], smell: "odorless", type: "chemical" as const },
    { name: "Potassium Iodide", formula: "KI", physicalState: "solid", color: "white", basicHazards: [], smell: "odorless", type: "chemical" as const },
    { name: "Barium Chloride", formula: "BaCl2", physicalState: "solid", color: "white", basicHazards: ["toxic"], smell: "odorless", type: "chemical" as const },
    { name: "Ammonium Chloride", formula: "NH4Cl", physicalState: "solid", color: "white", basicHazards: ["harmful"], smell: "odorless", type: "chemical" as const },
    { name: "Water", formula: "H2O", physicalState: "liquid", color: "colorless", basicHazards: [], smell: "odorless", type: "chemical" as const },
    { name: "Hydrogen Peroxide", formula: "H2O2", physicalState: "liquid", color: "colorless", basicHazards: ["oxidizing", "corrosive"], smell: "sharp", type: "chemical" as const },
    { name: "Potassium Permanganate", formula: "KMnO4", physicalState: "solid", color: "purple", basicHazards: ["oxidizing", "harmful"], smell: "odorless", type: "chemical" as const },
  ];

  const apparatus = [
    { name: "Beaker", physicalState: "solid", color: "clear", basicHazards: [], smell: "none", type: "apparatus" as const },
    { name: "Test Tube", physicalState: "solid", color: "clear", basicHazards: [], smell: "none", type: "apparatus" as const },
    { name: "Conical Flask", physicalState: "solid", color: "clear", basicHazards: [], smell: "none", type: "apparatus" as const },
    { name: "Measuring Cylinder", physicalState: "solid", color: "clear", basicHazards: [], smell: "none", type: "apparatus" as const },
    { name: "Dropper", physicalState: "solid", color: "clear/rubber", basicHazards: [], smell: "none", type: "apparatus" as const },
    { name: "Stirring Rod", physicalState: "solid", color: "clear", basicHazards: [], smell: "none", type: "apparatus" as const },
    { name: "Thermometer", physicalState: "solid", color: "clear/red", basicHazards: [], smell: "none", type: "apparatus" as const },
  ];

  await db.insert(materials).values([...chemicals, ...apparatus]);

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

  console.log("Seeding complete!");
}

seed().catch(console.error);
