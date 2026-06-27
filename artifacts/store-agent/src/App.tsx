import { useState, useCallback, useEffect, createContext, useContext, type ReactNode } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { ChatPage } from "@/pages/chat";
import { LogsPage } from "@/pages/logs";
import NotFound from "@/pages/not-found";

// ── Theme ─────────────────────────────────────────────────────────────────────

export type Theme = "light" | "dark" | "system";

interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
  resolvedTheme: "light" | "dark";
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

function getSystemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(resolved: "light" | "dark") {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
}

function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      return (localStorage.getItem("lumina-theme") as Theme) || "dark";
    } catch {
      return "dark";
    }
  });

  const resolvedTheme: "light" | "dark" = theme === "system" ? getSystemTheme() : theme;

  // Apply on mount and whenever resolved theme changes
  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  // Watch system preference changes when in system mode
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme(getSystemTheme());
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    try {
      localStorage.setItem("lumina-theme", t);
    } catch {}
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ── Chat Sessions ─────────────────────────────────────────────────────────────

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: { role: "user" | "agent"; content: string }[];
}

interface ChatContextType {
  sessions: ChatSession[];
  currentSessionId: string | null;
  createSession: () => string;
  switchSession: (id: string) => void;
  renameSession: (id: string, title: string) => void;
  deleteSession: (id: string) => void;
  addMessageToSession: (id: string, role: "user" | "agent", content: string) => void;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used within ChatProvider");
  return ctx;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem("lumina-sessions");
    return raw ? (JSON.parse(raw) as ChatSession[]) : [];
  } catch {
    return [];
  }
}

function loadCurrentId(sessions: ChatSession[]): string | null {
  try {
    const id = localStorage.getItem("lumina-current-session");
    return id && sessions.some((s) => s.id === id) ? id : sessions[0]?.id ?? null;
  } catch {
    return sessions[0]?.id ?? null;
  }
}

function ChatProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions());
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(() =>
    loadCurrentId(loadSessions())
  );

  // Persist sessions to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem("lumina-sessions", JSON.stringify(sessions));
    } catch {}
  }, [sessions]);

  // Persist current session ID
  useEffect(() => {
    try {
      if (currentSessionId) {
        localStorage.setItem("lumina-current-session", currentSessionId);
      } else {
        localStorage.removeItem("lumina-current-session");
      }
    } catch {}
  }, [currentSessionId]);

  const createSession = useCallback(() => {
    const id = `chat-${Date.now()}`;
    const session: ChatSession = {
      id,
      title: "New conversation",
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    setSessions((prev) => [session, ...prev]);
    setCurrentSessionId(id);
    return id;
  }, []);

  const switchSession = useCallback((id: string) => {
    setCurrentSessionId(id);
  }, []);

  const renameSession = useCallback((id: string, title: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title } : s))
    );
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== id);
        if (currentSessionId === id) {
          setCurrentSessionId(filtered[0]?.id ?? null);
        }
        return filtered;
      });
    },
    [currentSessionId]
  );

  const addMessageToSession = useCallback(
    (id: string, role: "user" | "agent", content: string) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                messages: [...s.messages, { role, content }],
                updatedAt: new Date().toISOString(),
                title:
                  s.title === "New conversation" && role === "user"
                    ? content.slice(0, 40) + (content.length > 40 ? "..." : "")
                    : s.title,
              }
            : s
        )
      );
    },
    []
  );

  return (
    <ChatContext.Provider
      value={{
        sessions,
        currentSessionId,
        createSession,
        switchSession,
        renameSession,
        deleteSession,
        addMessageToSession,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

interface SidebarContextType {
  open: boolean;
  toggle: () => void;
}

const SidebarContext = createContext<SidebarContextType>({ open: true, toggle: () => {} });
export function useSidebar() {
  return useContext(SidebarContext);
}

function SidebarProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem("lumina-sidebar") !== "closed";
    } catch {
      return true;
    }
  });

  const toggle = useCallback(() => {
    setOpen((prev) => {
      const next = !prev;
      try { localStorage.setItem("lumina-sidebar", next ? "open" : "closed"); } catch {}
      return next;
    });
  }, []);

  return (
    <SidebarContext.Provider value={{ open, toggle }}>
      {children}
    </SidebarContext.Provider>
  );
}

// ── Router & App ─────────────────────────────────────────────────────────────

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={ChatPage} />
        <Route path="/logs" component={LogsPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeProvider>
          <SidebarProvider>
            <ChatProvider>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                <Router />
              </WouterRouter>
            </ChatProvider>
          </SidebarProvider>
        </ThemeProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
