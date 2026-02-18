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
  Info
} from "lucide-react";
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
  const { data: existingLab, isLoading } = useLab(labId || 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <FlaskConical className="w-12 h-12 text-primary animate-pulse" />
          <p className="text-sm font-mono text-muted-foreground animate-pulse tracking-widest uppercase">Calibrating Lab Equipment...</p>
        </div>
      </div>
    );
  }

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
      id: `eq-${Date.now()}`,
      materialId: material.id,
      name: material.name,
      type: material.type,
      formula: material.formula,
      x: 100 + (equipment.length * 20),
      y: 100 + (equipment.length * 20),
      properties: { 
        temperature: 25, 
        quantity: "10",
        unit: material.type === 'chemical' ? 'mL' : 'units'
      }
    };
    setEquipment([...equipment, newItem]);
  };

  const updateEquipmentPosition = (id: string, x: number, y: number) => {
    setEquipment(prev => {
      const movedItem = prev.find(item => item.id === id);
      if (!movedItem) return prev;

      const otherItems = prev.filter(item => item.id !== id);
      const collidingItem = otherItems.find(item => {
        const dx = Math.abs(item.x - x);
        const dy = Math.abs(item.y - y);
        return dx < 60 && dy < 60; // Mixing threshold
      });

      if (collidingItem && movedItem.type === 'chemical' && collidingItem.type === 'chemical') {
        const mixedItem = {
          ...collidingItem,
          name: `${collidingItem.name} + ${movedItem.name}`,
          formula: `${collidingItem.formula} + ${movedItem.formula}`,
          properties: {
            ...collidingItem.properties,
            quantity: (parseFloat(collidingItem.properties.quantity || "0") + parseFloat(movedItem.properties.quantity || "0")).toString()
          },
          isMixed: true,
          components: [...(collidingItem.components || [collidingItem.name]), movedItem.name]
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

  if (!isNew && isLoading) {
    return <div className="flex items-center justify-center h-full">Loading workbench...</div>;
  }

  const selectedItem = equipment.find(e => e.id === selectedId);

  return (
    <div className="h-[calc(100vh-theme(spacing.24))] flex flex-col font-body">
      <div className="flex-1 flex gap-4 overflow-hidden">
        <div className="w-72 bg-card rounded-none border-2 border-foreground p-4 flex flex-col gap-4 overflow-y-auto shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <div>
            <h3 className="font-display font-black text-foreground text-[10px] uppercase tracking-[0.2em] mb-3">Chemicals</h3>
            <div className="grid grid-cols-1 gap-2">
              {materials.filter((m: any) => m.type === 'chemical').map((m: any) => (
                <button
                  key={m.id}
                  onClick={() => addMaterial(m)}
                  className="flex items-center gap-3 p-2 bg-background rounded-none border-2 border-foreground hover:bg-primary transition-all text-left group shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none"
                >
                  <div className="w-8 h-8 border-2 border-foreground flex items-center justify-center bg-white">
                    <FlaskConical className="w-4 h-4 text-black" />
                  </div>
                  <div>
                    <div className="text-xs font-black uppercase tracking-tight">{m.name}</div>
                    <div className="text-[9px] text-muted-foreground font-mono font-bold">{m.formula}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display font-black text-foreground text-[10px] uppercase tracking-[0.2em] mb-3">Apparatus</h3>
            <div className="grid grid-cols-2 gap-2">
              {materials.filter((m: any) => m.type === 'apparatus').map((m: any) => {
                const Icon = EQUIPMENT_ICONS[m.name.toLowerCase()] || Beaker;
                return (
                  <button
                    key={m.id}
                    onClick={() => addMaterial(m)}
                    className="flex flex-col items-center justify-center p-3 bg-background rounded-none border-2 border-foreground hover:bg-primary transition-all group shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none"
                  >
                    <Icon className="w-6 h-6 mb-1 text-black" />
                    <span className="text-[9px] font-black uppercase text-center leading-tight tracking-tighter">{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
          
          <div className="mt-auto p-4 bg-primary border-2 border-foreground shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <h4 className="text-black font-display font-black text-[10px] mb-3 flex items-center gap-2 uppercase tracking-widest italic">
              <Settings2 className="w-3 h-3" /> PROPERTIES
            </h4>
            {selectedItem ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-black/20 pb-2">
                  <span className="text-[10px] font-black uppercase italic tracking-tighter">{selectedItem.name}</span>
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] uppercase font-black tracking-widest text-black/60">Quantity</label>
                  <div className="flex gap-2">
                    <Input 
                      type="number" 
                      value={selectedItem.properties.quantity} 
                      onChange={(e) => updateEquipmentProperty(selectedId!, 'quantity', e.target.value)}
                      className="h-8 text-xs rounded-none border-2 border-foreground bg-white" 
                    />
                    <Select 
                      value={selectedItem.properties.unit}
                      onValueChange={(val) => updateEquipmentProperty(selectedId!, 'unit', val)}
                    >
                      <SelectTrigger className="h-8 w-20 text-xs rounded-none border-2 border-foreground bg-white">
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
                  className="w-full h-8 text-[10px] uppercase font-black rounded-none border-2 border-foreground shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none"
                  onClick={() => removeEquipment(selectedId!)}
                >
                  REMOVE
                </Button>
              </div>
            ) : (
              <p className="text-[9px] text-black/60 italic font-bold uppercase tracking-tighter">Select item to config</p>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="flex-1 bg-white rounded-none border-2 border-foreground relative overflow-hidden grid-bg shadow-[inset_4px_4px_10px_rgba(0,0,0,0.05)]">
            <header className="h-12 border-b-2 border-foreground flex items-center justify-between px-4 bg-primary">
              <div className="flex items-center gap-3">
                <FlaskConical className="w-5 h-5 text-black" />
                <h1 className="font-display font-black italic tracking-tighter text-base uppercase text-black">{labTitle}</h1>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  onClick={runSimulation}
                  disabled={isSimulating || equipment.length === 0}
                  className="rounded-none border-2 border-foreground bg-white text-black hover:bg-black hover:text-white font-black h-8 px-6 text-xs italic tracking-tighter shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none"
                >
                  {isSimulating ? "SIMULATING..." : "RUN"}
                </Button>
                <Button 
                  onClick={() => setEquipment([])}
                  variant="outline"
                  className="rounded-none border-2 border-foreground bg-transparent font-black h-8 px-4 text-black hover:bg-black hover:text-primary text-xs italic tracking-tighter"
                >
                  RESET
                </Button>
                <Button 
                  onClick={handleSave}
                  className="rounded-none border-2 border-foreground bg-black text-white font-black h-8 px-4 text-xs italic tracking-tighter"
                >
                  SAVE
                </Button>
              </div>
            </header>

            <main className="flex-1 relative h-[calc(100%-3rem)]">
              {equipment.map((item) => {
                const Icon = EQUIPMENT_ICONS[item.name.toLowerCase()] || FlaskConical;
                return (
                  <Draggable
                    key={item.id}
                    position={{ x: item.x, y: item.y }}
                    onStop={(_, data) => updateEquipmentPosition(item.id, data.x, data.y)}
                  >
                    <div 
                      onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}
                      className={cn(
                        "absolute p-4 cursor-move transition-all flex flex-col items-center gap-2 group z-10",
                        selectedId === item.id ? "scale-110" : "hover:scale-105"
                      )}
                    >
                      <div className={cn(
                        "w-20 h-20 border-2 border-foreground bg-white flex items-center justify-center relative shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all",
                        selectedId === item.id && "bg-primary border-black ring-4 ring-primary/20",
                        item.isMixed && "bg-gradient-to-tr from-primary/20 to-white"
                      )}>
                        <Icon className={cn("w-10 h-10 text-black", item.type === 'chemical' && "opacity-80")} />
                        {item.isMixed && (
                          <div className="absolute -top-2 -right-2 w-6 h-6 bg-black text-white border-2 border-white rounded-none flex items-center justify-center font-black text-[10px]">
                            {item.components?.length}
                          </div>
                        )}
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-[0.2em] bg-black text-white px-2 py-0.5 italic">
                        {item.name}
                      </span>
                    </div>
                  </Draggable>
                );
              })}
              
              {equipment.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center opacity-10">
                    <FlaskConical className="w-32 h-32 mx-auto mb-4" />
                    <p className="font-display font-black italic text-4xl uppercase tracking-tighter">WORKBENCH</p>
                  </div>
                </div>
              )}
            </main>
          </div>

          {simulationResult && (
            <div className="h-56 bg-white border-2 border-foreground p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] overflow-y-auto animate-in slide-in-from-bottom-4">
              <div className="flex items-start gap-6">
                <div className="w-12 h-12 border-2 border-foreground bg-primary flex items-center justify-center flex-shrink-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                  <Info className="w-6 h-6 text-black" />
                </div>
                <div className="flex-1 space-y-4 text-left">
                  <div className="flex items-center justify-between border-b-2 border-black/10 pb-2">
                    <h4 className="font-display font-black text-lg uppercase tracking-tighter italic italic">REPORT</h4>
                    <span className={cn(
                      "text-[10px] font-black px-3 py-1 border-2 border-foreground uppercase tracking-widest italic",
                      simulationResult.reaction ? "bg-primary text-black" : "bg-white text-muted-foreground"
                    )}>
                      {simulationResult.reaction ? simulationResult.reaction_type : "NO REACTION"}
                    </span>
                  </div>
                  {!simulationResult.reaction && (
                    <div className="flex items-center gap-2 text-black font-black text-xs uppercase tracking-widest bg-yellow-400 border-2 border-foreground px-3 py-1 w-fit shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                      <AlertTriangle className="w-4 h-4" />
                      STABLE MIXTURE
                    </div>
                  )}
                  <p className="text-sm font-bold leading-relaxed text-foreground italic">
                    {simulationResult.explanation}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t-2 border-black/10">
                    <div>
                      <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2 italic">Visual Observations</div>
                      <div className="text-xs font-bold leading-snug">{simulationResult.visual}</div>
                    </div>
                    <div className="space-y-4">
                      <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2 italic">
                        {simulationResult.reaction ? "Reaction Products" : "Substance Inventory"}
                      </div>
                      <div className="space-y-3">
                        {simulationResult.products.map((product: any, idx: number) => (
                          <div key={idx} className="border-2 border-foreground p-3 bg-background shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-black uppercase italic tracking-tighter">{product.name}</span>
                              <span className="text-[9px] font-mono font-bold bg-black text-white px-1">{product.formula}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[9px] font-bold uppercase tracking-tighter">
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
