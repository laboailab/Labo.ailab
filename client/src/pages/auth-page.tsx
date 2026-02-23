import { useState } from "react";
import { useLocation } from "wouter";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();

  if (!isLoading && isAuthenticated) {
    setLocation("/");
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Visual Side */}
      <div className="flex-1 bg-secondary relative overflow-hidden flex items-center justify-center p-8">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="relative z-10 max-w-lg text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-4 mb-6">
            <div className="p-4 bg-primary/20 rounded-2xl backdrop-blur border border-primary/30">
              <FlaskConical size={48} className="text-primary" />
            </div>
            <h1 className="text-5xl font-display font-bold text-white tracking-tight">
              VIRTUAL<br/>LAB
            </h1>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
            Accelerate your research with AI-powered simulation.
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Design experiments, simulate results, and collaborate on protocols in a seamless virtual environment.
          </p>
          
          <div className="grid grid-cols-2 gap-4 text-left">
            {[
              "Real-time Simulation",
              "AI Research Assistant",
              "Protocol Management",
              "Secure Data Storage"
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-white/80 font-mono">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                {feature}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Login Side */}
      <div className="w-full md:w-[480px] p-8 md:p-12 flex flex-col justify-center bg-card border-l border-border/50">
        <div className="max-w-sm mx-auto w-full space-y-8">
          <div className="text-center">
            <h3 className="text-2xl font-bold font-display">Access Terminal</h3>
            <p className="text-sm text-muted-foreground mt-2">Sign in to access your laboratory</p>
          </div>

          <div className="space-y-4">
            <Button 
              className="w-full h-12 text-base font-medium bg-[#fff] text-black hover:bg-[#eee]"
              onClick={() => window.location.href = "/api/login"}
            >
              <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Continue with Google
            </Button>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            <Button 
              variant="outline" 
              className="w-full h-12 text-base font-medium border-border hover:bg-secondary"
              onClick={() => window.location.href = "/api/login"}
            >
              Continue with Replit
            </Button>

            <Button 
              variant="ghost" 
              className="w-full h-12 text-base font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              onClick={() => window.location.href = "/api/auth/guest"}
            >
              Continue as Guest
            </Button>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            By continuing, you agree to our Terms of Service and Privacy Protocol.
          </p>
        </div>
      </div>
    </div>
  );
}
