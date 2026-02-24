import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { 
  FlaskConical, 
  Plus, 
  Activity 
} from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useLabs } from "@/hooks/use-labs";
import { useProtocols } from "@/hooks/use-protocols";
import { useAuth } from "@/hooks/use-auth";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: labs, isLoading: loadingLabs } = useLabs();
  const { data: protocols, isLoading: loadingProtocols } = useProtocols();

  if (loadingLabs || loadingProtocols) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center gap-4">
          <Activity className="w-8 h-8 text-primary animate-pulse" />
          <p className="text-sm font-mono text-muted-foreground animate-pulse tracking-widest uppercase">Initializing Systems...</p>
        </div>
      </div>
    );
  }

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-foreground pb-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground tracking-tight">
            Dashboard
          </h1>
          <p className="text-muted-foreground font-sans text-sm mt-1">
            System Status: Optimal // User: {user?.firstName}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild className="rounded-md font-medium uppercase text-xs h-9">
            <Link href="/labs/new">
              New Lab
            </Link>
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-4 gap-6"
      >
        <motion.div variants={item} className="md:col-span-1 p-6 border bg-card hover:bg-primary/5 transition-colors group cursor-pointer text-left rounded-xl shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-widest mb-4 text-muted-foreground">Navigation</p>
          <nav className="space-y-4">
            <Link href="/labs" className="block font-display font-semibold text-lg hover:text-primary transition-colors">Lesson</Link>
            <Link href="/labs" className="block font-display font-semibold text-lg hover:text-primary transition-colors">Labo AI</Link>
            <Link href="/profile" className="block font-display font-semibold text-lg hover:text-primary transition-colors">Account</Link>
          </nav>
        </motion.div>

        <motion.div variants={item} className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6 text-center">
          <div className="p-10 border bg-primary text-primary-foreground relative overflow-hidden group rounded-xl shadow-sm">
            <div className="relative z-10 text-left">
              <h3 className="text-6xl font-display font-bold tracking-tighter">80%</h3>
              <p className="font-sans text-xs uppercase mt-2 font-semibold tracking-wider">Chemistry Progress</p>
            </div>
          </div>
          <div className="p-10 border bg-card text-foreground relative overflow-hidden group rounded-xl shadow-sm">
            <div className="relative z-10 text-left">
              <h3 className="text-6xl font-display font-bold tracking-tighter">60%</h3>
              <p className="font-sans text-xs uppercase mt-2 font-semibold tracking-wider">Biology Progress</p>
            </div>
          </div>
          
          <div className="md:col-span-2 p-6 border bg-card rounded-xl shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-widest mb-4 text-muted-foreground text-left">Recent Activity</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {labs?.slice(0, 3).map((lab: any) => (
                <Link key={lab.id} href={`/labs/${lab.id}`}>
                  <div className="aspect-square border p-4 flex flex-col justify-between hover:border-primary hover:bg-primary/5 transition-all group cursor-pointer text-left rounded-lg">
                    <FlaskConical className="w-6 h-6 group-hover:text-primary transition-colors" />
                    <span className="text-xs font-semibold leading-tight truncate">{lab.title}</span>
                  </div>
                </Link>
              ))}
              <Link href="/labs/new">
                <div className="aspect-square border border-dashed p-4 flex flex-col items-center justify-center hover:border-primary hover:bg-primary/5 transition-all group cursor-pointer rounded-lg">
                  <Plus className="w-6 h-6 text-muted-foreground group-hover:text-primary" />
                  <span className="text-xs font-semibold mt-2">New Lab</span>
                </div>
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
