import { useState, useRef, useEffect } from "react";
import Draggable from "react-draggable";
import { useLocation } from "wouter";
import { 
  Beaker, 
  Pipette, 
  Thermometer, 
  Microscope, 
  Save, 
  Play, 
  RotateCcw,
  ArrowLeft,
  Settings2,
  Trash2,
  FlaskConical,
  TestTube,
  ChevronRight,
  AlertTriangle,
  Info,
  FileText
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateLab, useLab, useUpdateLab } from "@/hooks/use-labs";
import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const EQUIPMENT_ICONS: Record<string, any> = {
  beaker: Beaker,
  pipette: Pipette,
  heater: Thermometer,
  microscope: Microscope,
  'test tube': TestTube,
  'conical flask': FlaskConical,
  'measuring cylinder': TestTube,
  'dropper': Pipette,
  'stirring rod': Settings2,
  'thermometer': Thermometer,
};

export default function LabBuilder({ params }: { params?: { id: string } }) {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const isNew = !params?.id;
  const labId = params?.id ? parseInt(params.id) : null;

  const [labTitle, setLabTitle] = useState("Untitled Experiment");
  const [equipment, setEquipment] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  
  const createLab = useCreateLab();
  const updateLab = useUpdateLab();
  const { data: existingLab, isLoading: isLoadingLab } = useLab(labId || 0);

  const { data: materials = [] } = useQuery({
    queryKey: [api.materials.list.path],
    queryFn: async () => {
      const res = await fetch(api.materials.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch materials");
      return res.json();
    },
  });

  useEffect(() => {
    if (existingLab) {
      setLabTitle(existingLab.title);
      const config = existingLab.configuration as { equipment?: any[] };
      setEquipment(config?.equipment || []);
    }
  }, [existingLab]);

  const addMaterial = (material: any) => {
    const newItem = {
      id: `eq-${Date.now()}-${Math.random()}`,
      materialId: material.id,
      name: material.name,
      type: material.type,
      formula: material.formula,
      x: 50 + (equipment.length * 100) % 400,
      y: 50 + Math.floor(equipment.length / 4) * 100,
      properties: { 
        temperature: 25, 
        quantity: "10",
        unit: material.type === 'chemical' ? 'mL' : 'units'
      }
    };
    setEquipment([...equipment, newItem]);
  };

  const [aiComment, setAiComment] = useState<string | null>(null);

  const updateEquipmentPosition = (id: string, x: number, y: number) => {
    setEquipment(prev => {
      const movedItem = prev.find(item => item.id === id);
      if (!movedItem) return prev;

      // Only chemicals can be mixed
      if (movedItem.type !== 'chemical') {
        return prev.map(item => item.id === id ? { ...item, x, y } : item);
      }

      const otherItems = prev.filter(item => item.id !== id);
      const collidingItem = otherItems.find(item => {
        if (item.type !== 'chemical') return false;
        const dx = Math.abs(item.x - x);
        const dy = Math.abs(item.y - y);
        return dx < 70 && dy < 70; // Slightly larger threshold for better UX
      });

      if (collidingItem) {
        // Flatten components to handle mixing mixed items correctly
        const collidingComponents = collidingItem.isMixed ? collidingItem.components : [collidingItem.name];
        const movedComponents = movedItem.isMixed ? movedItem.components : [movedItem.name];
        
        const mixedItem = {
          ...collidingItem,
          name: `${collidingItem.name} + ${movedItem.name}`,
          formula: `${collidingItem.formula} + ${movedItem.formula}`,
          properties: {
            ...collidingItem.properties,
            quantity: (parseFloat(collidingItem.properties.quantity || "0") + parseFloat(movedItem.properties.quantity || "0")).toString()
          },
          isMixed: true,
          components: [...collidingComponents, ...movedComponents]
        };
        
        toast({
          title: "Materials Mixed",
          description: `Combined ${movedItem.name} with ${collidingItem.name}. Ready for simulation.`,
        });

        return prev.filter(item => item.id !== id && item.id !== collidingItem.id).concat(mixedItem);
      }

      return prev.map(item => item.id === id ? { ...item, x, y } : item);
    });
  };

  const updateEquipmentProperty = (id: string, key: string, value: string) => {
    setEquipment(prev => prev.map(item => 
      item.id === id ? { ...item, properties: { ...item.properties, [key]: value } } : item
    ));
  };

  const removeEquipment = (id: string) => {
    setEquipment(prev => prev.filter(item => item.id !== id));
    setSelectedId(null);
  };

  const handleSave = async () => {
    const payload = {
      title: labTitle,
      status: "draft" as const,
      configuration: { equipment }
    };

    if (isNew) {
      const result = await createLab.mutateAsync(payload);
      setLocation(`/labs/${result.id}`);
    } else if (labId) {
      await updateLab.mutateAsync({ id: labId, ...payload });
    }
  };

  const runSimulation = async () => {
    if (equipment.length === 0) return;
    
    let currentId = labId;
    if (isNew) {
      toast({
        title: "Saving Lab",
        description: "Your lab must be saved before simulating.",
      });
      try {
        const payload = {
          title: labTitle,
          status: "draft" as const,
          configuration: { equipment }
        };
        const result = await createLab.mutateAsync(payload);
        currentId = result.id;
        setLocation(`/labs/${result.id}`);
      } catch (err) {
        toast({
          title: "Save Failed",
          description: "Could not save lab to start simulation.",
          variant: "destructive"
        });
        return;
      }
    }

    setIsSimulating(true);
    setSimulationResult(null);
    setAiComment(null);

    try {
      const reactionParticipants = equipment.filter(e => e.type === 'chemical');
      
      const res = await fetch(buildUrl(api.labs.react.path, { id: currentId! }), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materials: reactionParticipants.flatMap(e => 
            e.isMixed ? e.components.map((name: string) => ({ name, quantity: "10mL" })) : [{ name: e.name, quantity: `${e.properties.quantity}${e.properties.unit}` }]
          ),
          conditions: {
            temperature: "25C",
            containerState: "open"
          }
        }),
        credentials: 'include'
      });

      if (!res.ok) throw new Error("Simulation failed");
      const result = await res.json();
      setSimulationResult(result);
      
      // Replace reactant cards with separate product cards if a reaction occurred
      if (result.reaction && result.products?.length > 0) {
        const productItems = result.products.map((p: any, idx: number) => {
          // Determine color based on product properties from reference list
          let color = "bg-blue-100/30"; // Default colorless/clear (very light blue tint)
          const name = p.name.toLowerCase();
          const formula = p.formula;
          const visualStr = (p.color || "").toLowerCase();
          const stateStr = (p.physical_state || "").toLowerCase();
          
          // Reference list matching
          if (name.includes('water') || formula === 'H2O') color = "bg-blue-100/30";
          else if (name.includes('sodium chloride') || formula === 'NaCl') color = "bg-slate-100";
          else if (name.includes('potassium chloride') || formula === 'KCl') color = "bg-slate-100";
          else if (name.includes('copper(ii) sulfate') || formula === 'CuSO4') color = "bg-blue-500";
          else if (name.includes('copper(ii) hydroxide') || formula === 'Cu(OH)2') color = "bg-blue-300";
          else if (name.includes('iron(iii) hydroxide') || formula === 'Fe(OH)3') color = "bg-orange-800";
          else if (name.includes('iron(ii) sulfate') || formula === 'FeSO4') color = "bg-green-200";
          else if (name.includes('potassium iodide') || formula === 'KI') color = "bg-blue-100/30";
          else if (name.includes('silver chloride') || formula === 'AgCl') color = "bg-white";
          else if (name.includes('silver nitrate') || formula === 'AgNO3') color = "bg-blue-100/30";
          else if (name.includes('sodium carbonate') || formula === 'Na2CO3') color = "bg-white";
          else if (name.includes('calcium carbonate') || formula === 'CaCO3') color = "bg-white";
          else if (name.includes('iodine') || formula === 'I2') color = "bg-purple-900";
          else if (name.includes('carbon dioxide') || formula === 'CO2') color = "bg-blue-100/10";
          else if (name.includes('hydrogen') || formula === 'H2') color = "bg-blue-100/10";
          else if (name.includes('ammonia') || formula === 'NH3') color = "bg-blue-100/30";
          else if (name.includes('potassium permanganate') || formula === 'KMnO4') color = "bg-purple-600";
          else if (name.includes('lead iodide') || formula === 'PbI2') color = "bg-yellow-400";
          else if (name.includes('nickel sulfate') || formula === 'NiSO4') color = "bg-green-500";
          else if (name.includes('manganese dioxide') || formula === 'MnO2') color = "bg-stone-800";
          // Fallback to visual color strings if not in list
          else if (visualStr.includes('white') || visualStr.includes('cloudy')) color = "bg-white";
          else if (visualStr.includes('yellow')) color = "bg-yellow-400";
          else if (visualStr.includes('green')) color = "bg-green-500";
          else if (visualStr.includes('blue')) color = "bg-blue-500";
          else if (visualStr.includes('brown')) color = "bg-amber-900";
          
          return {
            id: `prod-${Date.now()}-${idx}`,
            name: `${p.name} (${p.formula})`,
            type: 'chemical',
            formula: p.formula,
            x: 100 + (idx * 120),
            y: 200,
            properties: { 
              quantity: "10",
              unit: 'mL'
            },
            isProduct: true,
            productColor: color,
            isGas: stateStr.includes('gas') || name.includes('dioxide') || formula === 'H2' || formula === 'CO2'
          };
        });

        // Keep apparatus, remove reactants
        setEquipment(prev => [
          ...prev.filter(item => item.type !== 'chemical'),
          ...productItems
        ]);
      }

      // Generate AI comment and follow-up
      let comment = "";
      if (result.reaction) {
        comment = `You just created a ${result.reaction_type}! ${result.explanation} Based on this, can you explain what happened at the molecular level?`;
      } else {
        comment = "I noticed you combined these materials but no reaction occurred. They seem to be stable together. What do you think would happen if we added a catalyst?";
      }
      setAiComment(comment);

      if (result.safety_warnings?.length > 0) {
        result.safety_warnings.forEach((warn: string) => {
          toast({
            title: "Safety Warning",
            description: warn,
            variant: "destructive"
          });
        });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to simulate reaction.",
        variant: "destructive"
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const selectedItem = equipment.find(e => e.id === selectedId);

  if (isLoadingLab) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <FlaskConical className="w-12 h-12 text-primary animate-pulse" />
          <p className="text-sm font-mono text-muted-foreground animate-pulse tracking-widest uppercase">Calibrating Lab Equipment...</p>
        </div>
      </div>
    );
  }

  if (!isNew && isLoadingLab) {
    return <div className="flex items-center justify-center h-full text-foreground">Loading workbench...</div>;
  }

  return (
    <div className="h-[calc(100vh-theme(spacing.24))] flex flex-col font-sans">
      <div className="flex-1 flex gap-6 overflow-hidden">
        <div className="w-72 bg-card rounded-xl border p-4 flex flex-col gap-4 overflow-y-auto shadow-sm">
          <div>
            <h3 className="font-semibold text-muted-foreground text-[10px] uppercase tracking-widest mb-3">Chemicals</h3>
            <div className="grid grid-cols-1 gap-2">
              {materials.filter((m: any) => m.type === 'chemical').map((m: any) => (
                <button
                  key={m.id}
                  onClick={() => addMaterial(m)}
                  className="flex items-center gap-3 p-2 bg-background rounded-lg border hover:border-primary/50 hover:bg-primary/5 transition-all text-left group"
                >
                  <div className="w-8 h-8 rounded-md border flex items-center justify-center bg-white group-hover:border-primary transition-colors">
                    <FlaskConical className="w-4 h-4 text-foreground" />
                  </div>
                  <div>
                    <div className="text-xs font-bold">{m.name}</div>
                    <div className="text-[9px] text-muted-foreground font-mono">{m.formula}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-muted-foreground text-[10px] uppercase tracking-widest mb-3">Apparatus</h3>
            <div className="grid grid-cols-2 gap-2">
              {materials.filter((m: any) => m.type === 'apparatus').map((m: any) => {
                const Icon = EQUIPMENT_ICONS[m.name.toLowerCase()] || Beaker;
                return (
                  <button
                    key={m.id}
                    onClick={() => addMaterial(m)}
                    className="flex flex-col items-center justify-center p-3 bg-background rounded-lg border hover:border-primary/50 hover:bg-primary/5 transition-all group"
                  >
                    <Icon className="w-6 h-6 mb-1 text-foreground" />
                    <span className="text-[9px] font-bold text-center leading-tight">{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
          
          <div className="mt-auto p-4 bg-primary/5 border rounded-xl">
            <h4 className="text-primary font-bold text-[10px] mb-3 flex items-center gap-2 uppercase tracking-tight">
              <Settings2 className="w-3 h-3" /> Properties
            </h4>
            {selectedItem ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-primary/10 pb-2">
                  <span className="text-[10px] font-bold uppercase">{selectedItem.name}</span>
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground">Quantity</label>
                  <div className="flex gap-2">
                    <Input 
                      type="number" 
                      value={selectedItem.properties.quantity} 
                      onChange={(e) => updateEquipmentProperty(selectedId!, 'quantity', e.target.value)}
                      className="h-8 text-xs rounded-md border bg-white" 
                    />
                    <Select 
                      value={selectedItem.properties.unit}
                      onValueChange={(val) => updateEquipmentProperty(selectedId!, 'unit', val)}
                    >
                      <SelectTrigger className="h-8 w-20 text-xs rounded-md border bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mL">mL</SelectItem>
                        <SelectItem value="g">g</SelectItem>
                        <SelectItem value="units">units</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  className="w-full h-8 text-[10px] uppercase font-bold rounded-md"
                  onClick={() => removeEquipment(selectedId!)}
                >
                  Remove Item
                </Button>
              </div>
            ) : (
              <p className="text-[9px] text-muted-foreground italic font-medium uppercase tracking-tight text-center">Select item to config</p>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-6 overflow-hidden">
          <div className="flex-1 bg-white rounded-xl border relative overflow-hidden grid-bg shadow-inner">
            <header className="h-12 border-b flex items-center justify-between px-4 bg-primary/5">
              <div className="flex items-center gap-3">
                <FlaskConical className="w-5 h-5 text-primary" />
                <h1 className="font-display font-bold tracking-tight text-base uppercase">{labTitle}</h1>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  onClick={runSimulation}
                  disabled={isSimulating || equipment.length === 0}
                  className="rounded-md bg-primary text-primary-foreground font-bold h-8 px-6 text-xs shadow-sm"
                >
                  {isSimulating ? "Simulating..." : "Run"}
                </Button>
                <Button 
                  onClick={() => {
                    setEquipment([]);
                    setSimulationResult(null);
                    setAiComment(null);
                  }}
                  variant="outline"
                  className="rounded-md border-primary/20 bg-transparent font-bold h-8 px-4 text-foreground hover:bg-primary/10 text-xs"
                >
                  Reset
                </Button>
                <Button 
                  onClick={handleSave}
                  variant="secondary"
                  className="rounded-md font-bold h-8 px-4 text-xs"
                >
                  Save
                </Button>
              </div>
            </header>

            <main className="flex-1 relative h-[calc(100%-3rem)]">
              {equipment.map((item) => {
                const Icon = item.type === 'chemical' ? FlaskConical : (EQUIPMENT_ICONS[item.name.toLowerCase()] || FlaskConical);
                const isAcidBase = simulationResult?.reaction_type?.toLowerCase().includes('acid-base');
                const isPrecipitate = simulationResult?.visual?.toLowerCase().includes('precipitate') || simulationResult?.visual?.toLowerCase().includes('cloudy');
                const isGas = item.isGas || (simulationResult?.visual?.toLowerCase().includes('gas') || simulationResult?.visual?.toLowerCase().includes('bubble'));
                
                return (
                  <Draggable
                    key={item.id}
                    position={{ x: item.x, y: item.y }}
                    onStop={(_, data) => updateEquipmentPosition(item.id, data.x, data.y)}
                  >
                    <motion.div 
                      initial={item.isProduct ? { opacity: 0, scale: 0.8 } : false}
                      animate={{ opacity: 1, scale: selectedId === item.id ? 1.1 : 1 }}
                      transition={{ duration: 0.5 }}
                      onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}
                      className={cn(
                        "absolute p-4 cursor-move transition-all flex flex-col items-center gap-2 group z-10"
                      )}
                    >
                      <div className={cn(
                        "w-20 h-20 border rounded-2xl bg-white flex items-center justify-center relative shadow-sm transition-all overflow-hidden",
                        selectedId === item.id && "border-primary ring-4 ring-primary/10",
                        item.isMixed && "bg-gradient-to-tr from-primary/5 to-white border-primary/30",
                        item.isProduct && item.productColor
                      )}>
                        {/* Gas bubbles animation overlay */}
                        {isGas && item.type === 'chemical' && (
                          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                            <motion.div 
                              animate={{ y: [-10, -40], opacity: [0, 1, 0] }}
                              transition={{ repeat: Infinity, duration: 2 }}
                              className="w-2 h-2 rounded-full bg-white/50 absolute top-1/2 left-1/4"
                            />
                            <motion.div 
                              animate={{ y: [-5, -35], opacity: [0, 1, 0] }}
                              transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }}
                              className="w-1.5 h-1.5 rounded-full bg-white/50 absolute top-1/2 left-1/2"
                            />
                            <motion.div 
                              animate={{ y: [-15, -45], opacity: [0, 1, 0] }}
                              transition={{ repeat: Infinity, duration: 2.5, delay: 0.5 }}
                              className="w-2.5 h-2.5 rounded-full bg-white/50 absolute top-1/2 left-3/4"
                            />
                          </div>
                        )}
                        
                        <Icon 
                          className={cn(
                            "w-10 h-10 text-foreground transition-all duration-1000 ease-in-out", 
                            item.type === 'chemical' && "opacity-80",
                            !item.isProduct && simulationResult && isAcidBase && item.type === 'chemical' && "text-green-500",
                            !item.isProduct && simulationResult && isPrecipitate && item.type === 'chemical' && "text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] filter grayscale brightness-150 blur-[1px]",
                            !item.isProduct && simulationResult && !isAcidBase && !isPrecipitate && simulationResult.reaction && item.type === 'chemical' && "text-primary",
                            item.isProduct && "text-foreground/60"
                          )} 
                        />
                        {item.isMixed && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-[9px]">
                            {item.components?.length}
                          </div>
                        )}
                      </div>
                      <span className={cn(
                        "text-[9px] font-bold uppercase tracking-wider bg-background/80 backdrop-blur-sm border rounded px-2 py-0.5",
                        item.isProduct && "border-primary/50 text-primary"
                      )}>
                        {item.name}
                      </span>
                    </motion.div>
                  </Draggable>
                );
              })}
              
              {equipment.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center opacity-10">
                    <FlaskConical className="w-32 h-32 mx-auto mb-4" />
                    <p className="font-display font-bold text-4xl uppercase tracking-widest text-foreground">Workbench</p>
                  </div>
                </div>
              )}
            </main>
          </div>

          <div className="flex gap-4 h-64 overflow-hidden">
            <div className="flex-1 bg-card border rounded-xl p-6 shadow-sm overflow-y-auto animate-in slide-in-from-bottom-4 relative">
              {simulationResult ? (
                <div className="flex items-start gap-6">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Info className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 space-y-4 text-left">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h4 className="font-display font-bold text-lg uppercase tracking-tight">Report</h4>
                      <span className={cn(
                        "text-[10px] font-bold px-3 py-1 rounded-full border uppercase tracking-widest",
                        simulationResult.reaction ? "bg-primary/20 text-primary border-primary/30" : "bg-muted text-muted-foreground"
                      )}>
                        {simulationResult.reaction ? simulationResult.reaction_type : "No Reaction"}
                      </span>
                    </div>
                    {!simulationResult.reaction && (
                      <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-widest bg-primary/5 border rounded px-3 py-1 w-fit">
                        <AlertTriangle className="w-4 h-4" />
                        Stable Mixture
                      </div>
                    )}
                    <p className="text-sm font-medium leading-relaxed text-foreground">
                      {simulationResult.explanation}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
                      <div>
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Visual Observations</div>
                        <div className="text-xs font-medium leading-snug">{simulationResult.visual}</div>
                      </div>
                      <div className="space-y-4">
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">
                          {simulationResult.reaction ? "Reaction Products" : "Substance Inventory"}
                        </div>
                        <div className="space-y-3">
                          {simulationResult.products.map((product: any, idx: number) => (
                            <div key={idx} className="border rounded-lg p-3 bg-background shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-bold uppercase tracking-tight">{product.name}</span>
                                <span className="text-[9px] font-mono font-bold bg-muted text-muted-foreground px-1 rounded">{product.formula}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-[9px] font-semibold uppercase tracking-tight">
                                <span className="text-muted-foreground">State: <span className="text-foreground">{product.physical_state}</span></span>
                                <span className="text-muted-foreground">Color: <span className="text-foreground">{product.color}</span></span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                  <FileText className="w-12 h-12 mb-2" />
                  <p className="font-display font-bold text-lg uppercase tracking-widest">Awaiting Analysis</p>
                  <p className="text-xs">Run simulation to generate experiment report</p>
                </div>
              )}
            </div>

            <div className="w-80 bg-primary/5 border border-primary/20 rounded-xl p-6 shadow-sm flex flex-col overflow-hidden">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                  <FlaskConical className="w-4 h-4 text-primary-foreground" />
                </div>
                <span className="font-display font-bold text-xs uppercase tracking-widest">LABO AI</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                {aiComment ? (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="text-xs font-medium italic text-muted-foreground leading-relaxed"
                  >
                    "{aiComment}"
                  </motion.div>
                ) : (
                  <p className="text-xs font-medium text-muted-foreground/60 leading-relaxed italic">
                    I'm monitoring your experiment. Run a reaction and I'll analyze the results with you.
                  </p>
                )}
              </div>
              {aiComment && (
                <Button variant="outline" size="sm" className="mt-4 text-[10px] uppercase font-bold h-8">
                  Respond to AI
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
