import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  FlaskConical, 
  FileText, 
  Bot, 
  Settings, 
  LogOut, 
  Menu,
  X,
  LayoutDashboard
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface LayoutShellProps {
  children: ReactNode;
}

export function LayoutShell({ children }: LayoutShellProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/labs", label: "Virtual Labs", icon: FlaskConical },
    { href: "/protocols", label: "Protocols", icon: FileText },
    { href: "/assistant", label: "AI Research Assistant", icon: Bot },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-card border-r border-border/50 text-foreground">
      <div className="p-6 border-b border-border/50">
        <h1 className="text-2xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
          VIRTUAL<span className="text-primary">LAB</span>
        </h1>
        <p className="text-xs text-muted-foreground font-mono mt-1">RESEARCH PLATFORM v1.0</p>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group font-medium",
              isActive 
                ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_15px_rgba(0,255,255,0.1)]" 
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}>
              <item.icon className={cn("w-5 h-5", isActive && "text-primary animate-pulse")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50 bg-secondary/20">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent p-[2px]">
            <img 
              src={user?.profileImageUrl || `https://ui-avatars.com/api/?name=${user?.firstName}+${user?.lastName}&background=0D1117&color=fff`} 
              alt="Profile" 
              className="w-full h-full rounded-full bg-background object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate text-foreground">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-muted-foreground truncate font-mono">{user?.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="w-full justify-start gap-2 border-border/50" asChild>
            <Link href="/settings">
              <Settings className="w-4 h-4" /> Settings
            </Link>
          </Button>
          <Button variant="destructive" size="icon" className="shrink-0" onClick={() => logout()}>
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden font-body">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-72 h-full shrink-0 z-20 shadow-xl">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden absolute top-4 left-4 z-30">
            <Menu className="w-6 h-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-72 border-r border-border/50">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className="flex-1 h-full overflow-hidden flex flex-col relative">
        <div className="absolute inset-0 grid-bg pointer-events-none opacity-20 z-0"></div>
        <div className="flex-1 overflow-auto z-10 p-4 md:p-8">
          <div className="max-w-7xl mx-auto h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
