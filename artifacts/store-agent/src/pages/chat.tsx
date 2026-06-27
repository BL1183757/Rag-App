import { useState, useRef, useEffect } from "react";
import { useAgentChat } from "@workspace/api-client-react";
import type { ToolCall } from "@workspace/api-client-react/src/generated/api.schemas";
import { Send, Sparkles, Box, Search, Receipt, AlertCircle, ChevronRight, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ToolPreview } from "@/components/tool-preview";
import { Badge } from "@/components/ui/badge";

interface Message {
  id: string;
  role: "user" | "agent";
  content: string;
  toolCalls?: ToolCall[];
}

const SAMPLE_QUESTIONS = [
  "Where is order ORD-1001?",
  "Search for headphones in stock",
  "Get details for product 2",
  "Find me Adidas shoes cheaper than $150"
];

export function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "agent",
      content: "Hello! I'm Lumina, your store assistant. How can I help you today?"
    }
  ]);
  const [input, setInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  const chatMutation = useAgentChat();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;
    
    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput("");

    chatMutation.mutate(
      { data: { question: text } },
      {
        onSuccess: (res) => {
          setMessages(prev => [
            ...prev,
            {
              id: Date.now().toString() + "-agent",
              role: "agent",
              content: res.answer,
              toolCalls: res.toolCalls,
            }
          ]);
        },
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden">
      
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8 pb-10">
          
          {messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
              {/* Message Bubble */}
              <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 shadow-sm ${
                msg.role === "user" 
                  ? "bg-primary text-primary-foreground rounded-tr-sm" 
                  : "bg-card border border-border text-card-foreground rounded-tl-sm"
              }`}>
                <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none">
                  {msg.content}
                </div>
              </div>

              {/* Tool Calls Log Container (Only for Agent) */}
              {msg.role === "agent" && msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="mt-3 w-full max-w-[85%] md:max-w-[75%] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider pl-1">
                    <Activity className="h-3 w-3" />
                    <span>Agent Operations</span>
                  </div>
                  {msg.toolCalls.map((tc, idx) => (
                    <div key={idx} className="bg-muted/40 border border-border/60 rounded-xl overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                      {/* Tool Header */}
                      <div className="flex items-center justify-between bg-muted/60 px-4 py-2 border-b border-border/50">
                        <div className="flex items-center gap-2">
                          <ToolIcon name={tc.name} />
                          <span className="font-mono text-xs font-semibold text-foreground/80">{tc.name}</span>
                        </div>
                        {tc.error ? (
                          <Badge variant="destructive" className="h-5 text-[10px] uppercase">Failed</Badge>
                        ) : (
                          <Badge variant="secondary" className="h-5 text-[10px] uppercase bg-green-500/10 text-green-700 dark:text-green-400 hover:bg-green-500/20 border-green-500/20">Success</Badge>
                        )}
                      </div>
                      
                      {/* Tool Preview & Raw Args */}
                      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Inputs</div>
                          <pre className="text-xs bg-background p-2 rounded-md border border-border/50 overflow-x-auto text-foreground/70 font-mono">
                            {JSON.stringify(tc.arguments, null, 2)}
                          </pre>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Result Preview</div>
                          <div className="bg-card rounded-md border border-border/50 h-full min-h-[80px] p-1">
                            {tc.error ? (
                              <div className="p-3 text-xs text-destructive flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{tc.error}</span>
                              </div>
                            ) : (
                              <ToolPreview tool={tc} />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {chatMutation.isPending && (
            <div className="flex flex-col items-start animate-in fade-in">
              <div className="max-w-[75%] rounded-2xl bg-card border border-border px-5 py-4 rounded-tl-sm flex items-center gap-3">
                <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                <span className="text-sm text-muted-foreground font-medium">Lumina is thinking...</span>
              </div>
            </div>
          )}
          
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="shrink-0 bg-background/80 backdrop-blur-xl border-t border-border p-4 md:p-6 z-10">
        <div className="max-w-4xl mx-auto space-y-4">
          
          {messages.length === 1 && (
            <div className="flex flex-wrap gap-2">
              {SAMPLE_QUESTIONS.map(q => (
                <button
                  key={q}
                  onClick={() => handleSend(q)}
                  className="text-xs font-medium bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground px-3 py-1.5 rounded-full transition-colors border border-border/50 flex items-center gap-1.5"
                >
                  {q} <ChevronRight className="h-3 w-3 opacity-50" />
                </button>
              ))}
            </div>
          )}

          <div className="relative group">
            <Textarea 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about products, orders, or inventory..."
              className="min-h-[60px] max-h-[200px] resize-none pr-14 pb-4 pt-4 rounded-xl border-border focus-visible:ring-primary shadow-sm bg-card text-base transition-all group-hover:border-primary/30"
            />
            <Button 
              size="icon" 
              className="absolute bottom-3 right-3 h-10 w-10 rounded-lg shadow-sm"
              disabled={!input.trim() || chatMutation.isPending}
              onClick={() => handleSend(input)}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <div className="text-center text-[10px] text-muted-foreground font-medium uppercase tracking-widest">
            AI-powered store intelligence
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolIcon({ name }: { name: string }) {
  switch (name) {
    case 'get_order': return <Receipt className="h-3.5 w-3.5 text-blue-500" />;
    case 'get_product': return <Box className="h-3.5 w-3.5 text-amber-500" />;
    case 'search_products': return <Search className="h-3.5 w-3.5 text-emerald-500" />;
    default: return <Activity className="h-3.5 w-3.5 text-muted-foreground" />;
  }
}
