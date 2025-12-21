import { useState, useEffect, useRef } from "react";
import { Send, Sparkles, Loader2, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";

// Define local types matching server schema
type Message = {
  role: "user" | "assistant";
  content: string;
};

type Conversation = {
  id: number;
  title: string;
  messages: Message[];
};

export function ChatSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // 1. Fetch active conversation (mocking ID 1 for MVP simplicity)
  const conversationId = 1; 

  const { data: conversation, isLoading } = useQuery<Conversation>({
    queryKey: ["/api/conversations", conversationId],
    queryFn: async () => {
      // First ensure conversation exists
      try {
        const res = await fetch(`/api/conversations/${conversationId}`, { credentials: "include" });
        if (res.ok) return await res.json();
        
        // If not found, create one
        const createRes = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "Research Assistant" }),
          credentials: "include"
        });
        const newConv = await createRes.json();
        return { ...newConv, messages: [] };
      } catch (e) {
        return null;
      }
    },
    // Only refetch occasionally to keep sync
    refetchInterval: 5000 
  });

  // 2. Setup streaming mutation manually since generic hook doesn't handle SSE easily
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedContent, setStreamedContent] = useState("");

  const sendMessage = async () => {
    if (!input.trim() || isStreaming) return;
    
    const userMessage = input;
    setInput("");
    setIsStreaming(true);
    setStreamedContent("");

    // Optimistic update
    queryClient.setQueryData(["/api/conversations", conversationId], (old: Conversation | undefined) => {
      if (!old) return old;
      return {
        ...old,
        messages: [...old.messages, { role: "user", content: userMessage }]
      };
    });

    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage }),
        credentials: "include"
      });

      if (!res.ok) throw new Error("Failed to send");

      // Handle SSE
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      
      if (!reader) return;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n\n");
        
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                setStreamedContent(prev => prev + data.content);
              }
              if (data.done) {
                // Invalidate to get clean DB state
                queryClient.invalidateQueries({ queryKey: ["/api/conversations", conversationId] });
              }
            } catch (e) {
              // ignore parse errors
            }
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsStreaming(false);
      setStreamedContent("");
    }
  };

  // Auto scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation?.messages, streamedContent, isOpen]);

  return (
    <div className={cn(
      "fixed bottom-4 right-4 z-50 flex flex-col transition-all duration-300 ease-in-out shadow-2xl border border-primary/20 rounded-xl overflow-hidden bg-card/95 backdrop-blur-xl",
      isOpen ? "w-[400px] h-[600px]" : "w-14 h-14 rounded-full"
    )}>
      {/* Header / Toggle */}
      <div 
        className={cn(
          "flex items-center justify-between p-4 bg-primary/10 cursor-pointer hover:bg-primary/20 transition-colors",
          !isOpen && "h-full w-full justify-center p-0"
        )}
        onClick={() => !isOpen && setIsOpen(true)}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
            <Sparkles className="w-5 h-5" />
          </div>
          {isOpen && <span className="font-display font-bold text-foreground">AI ASSISTANT</span>}
        </div>
        {isOpen && (
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}>
            <Minimize2 className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Chat Area */}
      {isOpen && (
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-sm" ref={scrollRef}>
            {isLoading ? (
              <div className="flex justify-center p-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {conversation?.messages.map((msg, idx) => (
                  <div key={idx} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "max-w-[85%] p-3 rounded-xl",
                      msg.role === "user" 
                        ? "bg-primary text-primary-foreground rounded-tr-none" 
                        : "bg-secondary text-secondary-foreground rounded-tl-none border border-border"
                    )}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isStreaming && streamedContent && (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] p-3 rounded-xl bg-secondary text-secondary-foreground rounded-tl-none border border-border animate-pulse">
                      {streamedContent}
                      <span className="inline-block w-1.5 h-4 ml-1 bg-primary align-middle animate-blink" />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="p-3 border-t border-border bg-card">
            <form 
              className="flex gap-2"
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            >
              <Input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about experimental design..."
                className="bg-secondary/50 border-border focus:ring-primary font-mono text-sm"
              />
              <Button type="submit" size="icon" disabled={!input.trim() || isStreaming} className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90">
                {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
