import { useState, useRef, useEffect } from "react";
import { useAgentChat } from "@workspace/api-client-react";
import type { ToolCall } from "@workspace/api-client-react";
import { useChatContext } from "@/App";
import { Send, Sparkles, Box, Search, Receipt, AlertCircle, ChevronDown, ChevronUp, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Message {
  id: string;
  role: "user" | "agent";
  content: string;
  toolCalls?: ToolCall[];
}

const SAMPLE_QUESTIONS = [
  "Where is order ORD-1001?",
  "Search for headphones",
  "Get details for product 2",
  "Find me Adidas shoes",
];

export function ChatPage() {
  const { currentSessionId, createSession, addMessageToSession, sessions } = useChatContext();

  // Initialize first session if none exists
  useEffect(() => {
    if (!currentSessionId && sessions.length === 0) {
      createSession();
    }
  }, [currentSessionId, sessions.length, createSession]);

  const session = sessions.find((s) => s.id === currentSessionId);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const chatMutation = useAgentChat();

  // Load messages when switching sessions
  useEffect(() => {
    if (session) {
      const loaded = session.messages.map((m, i) => ({
        id: `${session.id}-${i}`,
        role: m.role,
        content: m.content,
      }));
      setMessages(loaded);
    } else {
      setMessages([]);
    }
  }, [currentSessionId, session?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending]);

  const handleSend = (text: string) => {
    if (!text.trim() || !currentSessionId) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    addMessageToSession(currentSessionId, "user", text);
    setInput("");

    chatMutation.mutate(
      { data: { question: text } },
      {
        onSuccess: (res) => {
          const agentMsg: Message = {
            id: Date.now().toString() + "-agent",
            role: "agent",
            content: res.answer,
            toolCalls: res.toolCalls,
          };
          setMessages((prev) => [...prev, agentMsg]);
          addMessageToSession(currentSessionId, "agent", res.answer);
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

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        {!hasMessages ? (
          /* Empty state - centered welcome */
          <div className="flex flex-col items-center justify-center h-full px-4">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold text-foreground">Lumina</h1>
            </div>
            <p className="text-muted-foreground text-sm mb-10 max-w-md text-center">
              Your AI-powered store assistant. Ask about orders, products, or inventory.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
              {SAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => handleSend(q)}
                  className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-border/60 bg-card hover:bg-muted transition-colors text-sm text-left"
                >
                  <span className="text-foreground/80">{q}</span>
                  <ChevronDown className="h-3.5 w-3.5 rotate-[-90deg] text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Chat messages */
          <div className="max-w-3xl mx-auto w-full">
            {messages.map((msg) => (
              <div key={msg.id}>
                {msg.role === "user" ? (
                  <div className="px-4 py-6">
                    <div className="max-w-3xl mx-auto flex gap-4">
                      <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5 border border-border">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 text-foreground leading-relaxed text-[15px]">
                        {msg.content}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="px-4 py-6 border-b border-border/40">
                    <div className="max-w-3xl mx-auto flex gap-4">
                      <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5 border border-primary/20">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <div className="flex-1 space-y-4">
                        {/* Agent answer */}
                        <div className="prose prose-sm max-w-none text-foreground/90 leading-relaxed text-[15px]">
                          <AnswerContent content={msg.content} />
                        </div>

                        {/* Tool calls */}
                        {msg.toolCalls && msg.toolCalls.length > 0 && (
                          <ToolCallLog toolCalls={msg.toolCalls} />
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {chatMutation.isPending && (
              <div className="px-4 py-6 border-b border-border/40">
                <div className="max-w-3xl mx-auto flex gap-4">
                  <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                    <Sparkles className="h-3.5 w-3.5 text-primary animate-pulse" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="shrink-0 px-4 py-4 bg-gradient-to-t from-background via-background to-transparent">
        <div className="max-w-3xl mx-auto relative">
          <div className="relative flex items-end gap-2 rounded-2xl border border-border/60 bg-card shadow-sm px-3 py-2 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/20 transition-all">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Lumina..."
              className="min-h-[24px] max-h-[200px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 p-1 text-[15px] leading-relaxed"
              rows={1}
            />
            <Button
              size="icon"
              className="h-8 w-8 rounded-lg shrink-0 mb-0.5"
              disabled={!input.trim() || chatMutation.isPending}
              onClick={() => handleSend(input)}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-center text-[11px] text-muted-foreground/60 mt-2">
            Lumina can make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </div>
  );
}

/* Parse markdown-style bold text */
function AnswerContent({ content }: { content: string }) {
  if (!content) return null;
  const lines = content.split("\n");
  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        if (line.startsWith("  \u2022 ") || line.startsWith("\u2022 ")) {
          return (
            <div key={i} className="flex gap-2 text-foreground/80">
              <span className="text-muted-foreground shrink-0">\u2022</span>
              <span>{parseBold(line.replace(/^[\s]*\u2022\s*/, ""))}</span>
            </div>
          );
        }
        if (line.trim() === "") return <div key={i} className="h-1" />;
        return (
          <p key={i} className="text-foreground/90">
            {parseBold(line)}
          </p>
        );
      })}
    </div>
  );
}

function parseBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

function ToolCallLog({ toolCalls }: { toolCalls: ToolCall[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-border/50 bg-muted/30 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        <span>{toolCalls.length} tool call{toolCalls.length > 1 ? "s" : ""} executed</span>
        <span className="ml-auto flex items-center gap-1.5">
          {toolCalls.map((tc, i) => (
            <span key={i} className="flex items-center gap-1">
              <ToolIconSmall name={tc.name} />
              {tc.error ? (
                <AlertCircle className="h-3 w-3 text-destructive" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              )}
            </span>
          ))}
        </span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-border/30">
          {toolCalls.map((tc, i) => (
            <div key={i} className="pt-2">
              <div className="flex items-center gap-2 text-[11px] font-mono text-foreground/70">
                <ToolIconSmall name={tc.name} />
                <span className="font-semibold">{tc.name}</span>
                <span className="text-muted-foreground">{JSON.stringify(tc.arguments)}</span>
                {tc.error ? (
                  <span className="text-destructive text-[10px]">Failed</span>
                ) : (
                  <span className="text-green-600 text-[10px]">Success</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ToolIconSmall({ name }: { name: string }) {
  const cls = "h-3 w-3";
  switch (name) {
    case "get_order": return <Receipt className={`${cls} text-blue-500`} />;
    case "get_product": return <Box className={`${cls} text-amber-500`} />;
    case "search_products": return <Search className={`${cls} text-emerald-500`} />;
    default: return <Sparkles className={`${cls} text-muted-foreground`} />;
  }
}
