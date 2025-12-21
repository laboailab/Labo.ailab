import { Link } from "wouter";
import { Plus, Search, FlaskConical, MoreVertical, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLabs, useDeleteLab } from "@/hooks/use-labs";
import { cn } from "@/lib/utils";

export default function LabsList() {
  const { data: labs, isLoading } = useLabs();
  const deleteLab = useDeleteLab();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Virtual Labs</h1>
          <p className="text-muted-foreground mt-1">Manage your experiments and simulation environments.</p>
        </div>
        <div className="flex gap-3">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search labs..." className="pl-10 bg-card border-border/50" />
          </div>
          <Button asChild className="bg-primary text-primary-foreground">
            <Link href="/labs/new">
              <Plus className="mr-2 h-4 w-4" /> New Lab
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-card/50 animate-pulse border border-border/50" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {labs?.map((lab) => (
            <div 
              key={lab.id} 
              className="group relative bg-card rounded-xl border border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 overflow-hidden flex flex-col h-full"
            >
              {/* Card Header Background */}
              <div className="h-24 bg-gradient-to-r from-secondary to-card relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(0,255,255,0.05),transparent_50%)]" />
                <div className="absolute right-4 top-4 p-2 bg-background/20 backdrop-blur-sm rounded-lg border border-white/10">
                  <FlaskConical className="w-6 h-6 text-primary" />
                </div>
              </div>

              {/* Content */}
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider border",
                    lab.status === 'running' ? "bg-primary/10 text-primary border-primary/20" :
                    lab.status === 'completed' ? "bg-green-500/10 text-green-500 border-green-500/20" :
                    "bg-secondary text-muted-foreground border-border"
                  )}>
                    {lab.status}
                  </span>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2 text-muted-foreground hover:text-foreground">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/labs/${lab.id}`} className="cursor-pointer">
                          <Edit className="w-4 h-4 mr-2" /> Open Workbench
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="text-red-500 focus:text-red-500 focus:bg-red-500/10 cursor-pointer"
                        onClick={() => deleteLab.mutate(lab.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <h3 className="text-xl font-bold font-display mb-2 text-foreground group-hover:text-primary transition-colors">
                  {lab.title}
                </h3>
                <p className="text-sm text-muted-foreground mb-6 line-clamp-2 flex-1">
                  {lab.description || "No description provided."}
                </p>

                <div className="pt-4 border-t border-border/50 flex justify-between items-center text-xs text-muted-foreground">
                  <span className="font-mono">{new Date(lab.createdAt).toLocaleDateString()}</span>
                  <Link href={`/labs/${lab.id}`}>
                    <Button variant="outline" size="sm" className="h-8 border-border/50 group-hover:border-primary/50 group-hover:text-primary">
                      Open Lab
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
          
          {labs?.length === 0 && (
            <div className="col-span-full py-20 text-center border border-dashed border-border rounded-xl">
              <FlaskConical className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">No active experiments</h3>
              <p className="text-muted-foreground mb-6">Start a new simulation to see it here.</p>
              <Button asChild>
                <Link href="/labs/new">Create New Lab</Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
