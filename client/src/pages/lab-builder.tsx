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
      <div className="flex items-center justify-between mb-4 bg-card p-4 rounded-xl border border-border/50">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/labs')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Input 
            value={labTitle} 
            onChange={(e) => setLabTitle(e.target.value)}
            className="text-xl font-display font-bold bg-transparent border-none focus-visible:ring-0 px-0 h-auto w-[300px]"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEquipment([])}>
            <RotateCcw className="w-4 h-4 mr-2" /> Reset
          </Button>
          <Button onClick={handleSave} disabled={createLab.isPending || updateLab.isPending}>
            <Save className="w-4 h-4 mr-2" /> Save
          </Button>
          <Button 
            onClick={runSimulation} 
            disabled={isSimulating || equipment.length === 0}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Play className="w-4 h-4 mr-2" /> {isSimulating ? "Simulating..." : "Run Simulation"}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex gap-4 overflow-hidden">
        <div className="w-72 bg-card rounded-xl border border-border/50 p-4 flex flex-col gap-4 overflow-y-auto">
          <div>
            <h3 className="font-display font-bold text-muted-foreground text-xs uppercase tracking-wider mb-3">Chemicals</h3>
            <div className="grid grid-cols-1 gap-2">
              {materials.filter((m: any) => m.type === 'chemical').map((m: any) => (
                <button
                  key={m.id}
                  onClick={() => addMaterial(m)}
                  className="flex items-center gap-3 p-2 bg-secondary/30 rounded-lg border border-transparent hover:border-primary/50 transition-all text-left group"
                >
                  <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center group-hover:bg-primary/20">
                    <FlaskConical className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">{m.name}</div>
                    <div className="text-[10px] text-muted-foreground font-mono">{m.formula}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-muted-foreground text-xs uppercase tracking-wider mb-3">Apparatus</h3>
            <div className="grid grid-cols-2 gap-2">
              {materials.filter((m: any) => m.type === 'apparatus').map((m: any) => {
                const Icon = EQUIPMENT_ICONS[m.name.toLowerCase()] || Beaker;
                return (
                  <button
                    key={m.id}
                    onClick={() => addMaterial(m)}
                    className="flex flex-col items-center justify-center p-3 bg-secondary/30 rounded-lg border border-transparent hover:border-primary/50 transition-all group"
                  >
                    <Icon className="w-6 h-6 mb-1 text-muted-foreground group-hover:text-primary transition-colors" />
                    <span className="text-[10px] font-bold text-center leading-tight">{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
          
          <div className="mt-auto p-4 bg-primary/5 rounded-lg border border-primary/10">
            <h4 className="text-primary font-display font-bold text-xs mb-3 flex items-center gap-2 uppercase tracking-tight">
              <Settings2 className="w-3 h-3" /> Item Properties
            </h4>
            {selectedItem ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase">{selectedItem.name}</span>
                  <span className="text-[10px] font-mono text-muted-foreground">{selectedItem.formula}</span>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-muted-foreground">Quantity</label>
                  <div className="flex gap-2">
                    <Input 
                      type="number" 
                      value={selectedItem.properties.quantity} 
                      onChange={(e) => updateEquipmentProperty(selectedId!, 'quantity', e.target.value)}
                      className="h-8 text-xs" 
                    />
                    <Select 
                      value={selectedItem.properties.unit}
                      onValueChange={(val) => updateEquipmentProperty(selectedId!, 'unit', val)}
                    >
                      <SelectTrigger className="h-8 w-20 text-xs">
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
                  className="w-full h-8 text-[10px] uppercase font-bold"
                  onClick={() => removeEquipment(selectedId!)}
                >
                  <Trash2 className="w-3 h-3 mr-2" /> Remove Item
                </Button>
              </div>
            ) : (
              <p className="text-[10px] text-muted-foreground italic">Select an item on the workbench to configure.</p>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="flex-1 bg-[#0d1117] rounded-xl border border-border/50 relative overflow-hidden grid-bg shadow-inner">
            <div className="absolute inset-0 pointer-events-none border-[20px] border-black/5 z-0" />
            
            {equipment.map(item => {
              const Icon = EQUIPMENT_ICONS[item.name.toLowerCase()] || Beaker;
              const isSelected = selectedId === item.id;

              return (
                <Draggable
                  key={item.id}
                  position={{ x: item.x, y: item.y }}
                  onStop={(e, data) => updateEquipmentPosition(item.id, data.x, data.y)}
                  bounds="parent"
                >
                  <div 
                    onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}
                    className={cn(
                      "absolute cursor-move p-4 rounded-xl transition-all duration-200 group z-10 flex flex-col items-center",
                      isSelected ? "bg-primary/10 ring-1 ring-primary/50 shadow-[0_0_15px_rgba(0,255,255,0.15)]" : "hover:bg-white/5",
                      item.isMixed && "bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border border-primary/30"
                    )}
                  >
                    <div className="relative">
                      <Icon className={cn("w-14 h-14", item.type === 'chemical' ? "text-cyan-400" : "text-muted-foreground")} />
                      {item.isMixed && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center shadow-lg">
                          <span className="text-[8px] font-bold text-primary-foreground">{item.components?.length}</span>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] mt-1 font-bold opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 px-1 rounded uppercase tracking-tighter max-w-[120px] truncate">
                      {item.name}
                    </span>
                  </div>
                </Draggable>
              );
            })}

            {equipment.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center opacity-10">
                  <Beaker className="w-32 h-32 mx-auto mb-4" />
                  <h3 className="text-3xl font-display font-bold uppercase tracking-widest">Workbench</h3>
                </div>
              </div>
            )}
          </div>

          {simulationResult && (
            <div className="h-48 bg-card rounded-xl border border-primary/20 p-4 overflow-y-auto animate-in slide-in-from-bottom-4 duration-300">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Info className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-sm uppercase tracking-wider">Simulation Report</h4>
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-tighter",
                      simulationResult.reaction ? "bg-green-500/20 text-green-400" : "bg-yellow-500/20 text-yellow-400"
                    )}>
                      {simulationResult.reaction ? simulationResult.reaction_type : "No Reaction"}
                    </span>
                  </div>
                  {!simulationResult.reaction && (
                    <div className="flex items-center gap-2 text-yellow-500 font-bold text-sm mb-2">
                      <AlertTriangle className="w-4 h-4" />
                      No reactions occurs :(
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {simulationResult.explanation}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 pt-3 border-t border-border/50">
                    <div>
                      <div className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Visual Changes</div>
                      <div className="text-xs">{simulationResult.visual}</div>
                    </div>
                    <div className="space-y-3">
                      <div className="text-[10px] font-bold text-muted-foreground uppercase mb-1">
                        {simulationResult.reaction ? "Detailed Products" : "Substances Present"}
                      </div>
                      <div className="space-y-2">
                        {simulationResult.products.map((product: any, idx: number) => (
                          <div key={idx} className="bg-secondary/20 p-2 rounded-lg border border-border/50">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-xs font-bold text-primary">{product.name}</span>
                              <span className="text-[10px] font-mono text-muted-foreground">{product.formula}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
                              <span className="text-muted-foreground">State: <span className="text-foreground capitalize">{product.physical_state}</span></span>
                              <span className="text-muted-foreground">Color: <span className="text-foreground">{product.color}</span></span>
                              <span className="text-muted-foreground">Smell: <span className="text-foreground">{product.smell}</span></span>
                              <span className="text-muted-foreground">Prop: <span className="text-foreground">{product.chemical_properties}</span></span>
                            </div>
                            {product.hazards?.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {product.hazards.map((h: string, i: number) => (
                                  <span key={i} className="bg-red-500/10 text-red-500 text-[8px] px-1 rounded border border-red-500/20">{h}</span>
                                ))}
                              </div>
                            )}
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
