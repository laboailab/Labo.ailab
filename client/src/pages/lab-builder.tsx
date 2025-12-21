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
  Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle,
  SheetTrigger
} from "@/components/ui/sheet";
import { useCreateLab, useLab, useUpdateLab } from "@/hooks/use-labs";
import { cn } from "@/lib/utils";

// Equipment Definitions
const EQUIPMENT_TYPES = [
  { id: 'beaker', name: 'Beaker', icon: Beaker, color: 'text-cyan-400' },
  { id: 'pipette', name: 'Pipette', icon: Pipette, color: 'text-purple-400' },
  { id: 'heater', name: 'Heater', icon: Thermometer, color: 'text-red-400' },
  { id: 'microscope', name: 'Microscope', icon: Microscope, color: 'text-green-400' },
];

export default function LabBuilder({ params }: { params?: { id: string } }) {
  const [location, setLocation] = useLocation();
  const isNew = !params?.id;
  const labId = params?.id ? parseInt(params.id) : null;

  // State
  const [labTitle, setLabTitle] = useState("Untitled Experiment");
  const [equipment, setEquipment] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  // Hooks
  const createLab = useCreateLab();
  const updateLab = useUpdateLab();
  const { data: existingLab, isLoading } = useLab(labId || 0);

  // Load existing data
  useEffect(() => {
    if (existingLab) {
      setLabTitle(existingLab.title);
      setEquipment(existingLab.configuration?.equipment || []);
    }
  }, [existingLab]);

  // Actions
  const addEquipment = (type: string) => {
    const newItem = {
      id: `eq-${Date.now()}`,
      type,
      x: 100,
      y: 100,
      properties: { temperature: 25, volume: 0 }
    };
    setEquipment([...equipment, newItem]);
  };

  const updateEquipmentPosition = (id: string, x: number, y: number) => {
    setEquipment(prev => prev.map(item => 
      item.id === id ? { ...item, x, y } : item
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

  if (!isNew && isLoading) {
    return <div className="flex items-center justify-center h-full">Loading workbench...</div>;
  }

  return (
    <div className="h-[calc(100vh-theme(spacing.24))] flex flex-col">
      {/* Toolbar */}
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
            <Save className="w-4 h-4 mr-2" /> Save Configuration
          </Button>
          <Button className="bg-green-600 hover:bg-green-700 text-white">
            <Play className="w-4 h-4 mr-2" /> Run Simulation
          </Button>
        </div>
      </div>

      <div className="flex-1 flex gap-4 overflow-hidden">
        {/* Sidebar Palette */}
        <div className="w-64 bg-card rounded-xl border border-border/50 p-4 flex flex-col gap-4">
          <h3 className="font-display font-bold text-muted-foreground text-sm uppercase tracking-wider">Equipment Library</h3>
          <div className="grid grid-cols-2 gap-3">
            {EQUIPMENT_TYPES.map(type => (
              <button
                key={type.id}
                onClick={() => addEquipment(type.id)}
                className="flex flex-col items-center justify-center p-4 bg-secondary/50 rounded-lg border border-transparent hover:border-primary/50 hover:bg-secondary transition-all group"
              >
                <type.icon className={cn("w-8 h-8 mb-2 group-hover:scale-110 transition-transform", type.color)} />
                <span className="text-xs font-medium">{type.name}</span>
              </button>
            ))}
          </div>
          
          <div className="mt-auto p-4 bg-primary/10 rounded-lg border border-primary/20">
            <h4 className="text-primary font-bold text-sm mb-2 flex items-center gap-2">
              <Settings2 className="w-4 h-4" /> Properties
            </h4>
            {selectedId ? (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">ID: {selectedId}</p>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Temperature (°C)</label>
                  <Input type="number" defaultValue={25} className="h-8" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Volume (mL)</label>
                  <Input type="number" defaultValue={0} className="h-8" />
                </div>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  className="w-full mt-2"
                  onClick={() => removeEquipment(selectedId)}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Remove Item
                </Button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Select an item on the workbench to configure properties.</p>
            )}
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 bg-[#1a1b26] rounded-xl border border-border/50 relative overflow-hidden grid-bg shadow-inner">
          <div className="absolute inset-0 pointer-events-none border-[20px] border-black/5 z-0" />
          
          {equipment.map(item => {
            const def = EQUIPMENT_TYPES.find(t => t.id === item.type);
            const Icon = def?.icon || Beaker;
            const isSelected = selectedId === item.id;

            return (
              <Draggable
                key={item.id}
                defaultPosition={{ x: item.x, y: item.y }}
                onStop={(e, data) => updateEquipmentPosition(item.id, data.x, data.y)}
                bounds="parent"
              >
                <div 
                  onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}
                  className={cn(
                    "absolute cursor-move p-4 rounded-lg transition-all duration-200 group z-10",
                    isSelected ? "bg-primary/20 ring-2 ring-primary shadow-[0_0_20px_rgba(0,255,255,0.3)]" : "hover:bg-white/5"
                  )}
                >
                  <Icon className={cn("w-12 h-12", def?.color)} />
                  {/* Connection Points */}
                  <div className="absolute -right-1 top-1/2 w-2 h-2 bg-white/50 rounded-full opacity-0 group-hover:opacity-100" />
                  <div className="absolute -left-1 top-1/2 w-2 h-2 bg-white/50 rounded-full opacity-0 group-hover:opacity-100" />
                </div>
              </Draggable>
            );
          })}

          {equipment.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center opacity-20">
                <Beaker className="w-24 h-24 mx-auto mb-4" />
                <h3 className="text-2xl font-display font-bold">WORKBENCH EMPTY</h3>
                <p>Drag equipment from the library to begin</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
