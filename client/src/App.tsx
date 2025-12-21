import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { LayoutShell } from "@/components/layout-shell";
import { ChatSidebar } from "@/components/chat-sidebar";
import { Loader2 } from "lucide-react";

// Pages
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import AuthPage from "@/pages/auth-page";
import LabsList from "@/pages/labs-list";
import LabBuilder from "@/pages/lab-builder";

function AuthenticatedApp() {
  return (
    <LayoutShell>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/labs" component={LabsList} />
        <Route path="/labs/new" component={LabBuilder} />
        <Route path="/labs/:id" component={LabBuilder} />
        <Route path="/protocols" component={() => <div className="p-10 text-center">Protocol Library (Coming Soon)</div>} />
        <Route path="/assistant" component={() => <div className="p-10 text-center">Full Screen Assistant (Coming Soon)</div>} />
        <Route component={NotFound} />
      </Switch>
      <ChatSidebar />
    </LayoutShell>
  );
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
