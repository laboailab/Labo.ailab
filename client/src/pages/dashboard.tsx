import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { 
  FlaskConical, 
  FileText, 
  Plus, 
  Clock, 
  Activity, 
  ChevronRight 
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Welcome back, {user?.firstName}
          </h1>
          <p className="text-muted-foreground mt-1">
            Your laboratory is running at optimal efficiency.
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline" className="border-primary/20 hover:border-primary/50">
            <Link href="/protocols/new">
              <FileText className="mr-2 h-4 w-4" /> New Protocol
            </Link>
          </Button>
          <Button asChild className="bg-primary text-primary-foreground shadow-[0_0_20px_rgba(0,255,255,0.2)]">
            <Link href="/labs/new">
              <Plus className="mr-2 h-4 w-4" /> Start Experiment
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <motion.div variants={item} className="p-6 rounded-2xl bg-card border border-border/50 tech-border hover:bg-card/80 transition-colors relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <FlaskConical size={100} />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-mono text-primary uppercase tracking-wider">Active Experiments</p>
            <h3 className="text-4xl font-display font-bold mt-2">{labs?.filter(l => l.status === 'running').length || 0}</h3>
            <p className="text-sm text-muted-foreground mt-2">
              {labs?.filter(l => l.status === 'completed').length || 0} completed this week
            </p>
          </div>
        </motion.div>

        <motion.div variants={item} className="p-6 rounded-2xl bg-card border border-border/50 tech-border hover:bg-card/80 transition-colors relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <FileText size={100} />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-mono text-accent uppercase tracking-wider">Saved Protocols</p>
            <h3 className="text-4xl font-display font-bold mt-2">{protocols?.length || 0}</h3>
            <p className="text-sm text-muted-foreground mt-2">
              Ready for deployment
            </p>
          </div>
        </motion.div>

        <motion.div variants={item} className="p-6 rounded-2xl bg-card border border-border/50 tech-border hover:bg-card/80 transition-colors relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Activity size={100} />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-mono text-green-400 uppercase tracking-wider">Lab Status</p>
            <h3 className="text-4xl font-display font-bold mt-2 text-green-400">ONLINE</h3>
            <p className="text-sm text-muted-foreground mt-2">
              All systems nominal
            </p>
          </div>
        </motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-panel rounded-2xl p-6"
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-display font-bold">Recent Experiments</h3>
            <Link href="/labs" className="text-xs font-mono text-primary hover:underline flex items-center">
              VIEW ALL <ChevronRight size={14} />
            </Link>
          </div>

          <div className="space-y-4">
            {loadingLabs ? (
              <div className="text-muted-foreground text-center py-10">Loading telemetry...</div>
            ) : labs?.length === 0 ? (
              <div className="text-muted-foreground text-center py-10 border border-dashed border-border rounded-xl">
                No experiments recorded.
              </div>
            ) : (
              labs?.slice(0, 4).map((lab: any) => (
                <Link key={lab.id} href={`/labs/${lab.id}`}>
                  <div className="flex items-center p-3 rounded-lg hover:bg-white/5 transition-colors border border-transparent hover:border-border/50 cursor-pointer group">
                    <div className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mr-4",
                      lab.status === 'running' ? "bg-primary/20 text-primary" : 
                      lab.status === 'completed' ? "bg-green-500/20 text-green-500" :
                      "bg-secondary text-muted-foreground"
                    )}>
                      <FlaskConical size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm truncate group-hover:text-primary transition-colors">{lab.title}</h4>
                      <p className="text-xs text-muted-foreground truncate">{new Date(lab.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-xs font-mono uppercase px-2 py-1 rounded bg-secondary text-muted-foreground">
                      {lab.status}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </motion.div>

        {/* Quick Protocols */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-panel rounded-2xl p-6"
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-display font-bold">Protocol Library</h3>
            <Link href="/protocols" className="text-xs font-mono text-primary hover:underline flex items-center">
              VIEW ALL <ChevronRight size={14} />
            </Link>
          </div>

          <div className="space-y-4">
            {loadingProtocols ? (
              <div className="text-muted-foreground text-center py-10">Loading database...</div>
            ) : protocols?.length === 0 ? (
              <div className="text-muted-foreground text-center py-10 border border-dashed border-border rounded-xl">
                No protocols defined.
              </div>
            ) : (
              protocols?.slice(0, 4).map((protocol: any) => (
                <Link key={protocol.id} href={`/protocols/${protocol.id}`}>
                  <div className="flex items-center p-3 rounded-lg hover:bg-white/5 transition-colors border border-transparent hover:border-border/50 cursor-pointer group">
                    <div className="w-10 h-10 rounded-lg bg-accent/20 text-accent flex items-center justify-center shrink-0 mr-4">
                      <FileText size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm truncate group-hover:text-accent transition-colors">{protocol.title}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{protocol.steps?.length || 0} steps</span>
                        <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                        <span className="text-xs text-muted-foreground">{protocol.equipment?.length || 0} items</span>
                      </div>
                    </div>
                    <Button size="icon" variant="ghost" className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <ChevronRight size={16} />
                    </Button>
                  </div>
                </Link>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
