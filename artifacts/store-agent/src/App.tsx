import { useState, useCallback, useEffect, createContext, useContext, type ReactNode, useRef } from "react";
import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { ChatPage } from "@/pages/chat";
import { LogsPage } from "@/pages/logs";
import LandingPage from "@/pages/landing";
import NotFound from "@/pages/not-found";

// ── Clerk config ──────────────────────────────────────────────────────────────

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk" as const,
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(30 90% 45%)",
    colorForeground: "hsl(210 20% 12%)",
    colorMutedForeground: "hsl(40 10% 45%)",
    colorDanger: "hsl(0 84% 60%)",
    colorBackground: "hsl(40 35% 97%)",
    colorInput: "hsl(40 30% 93%)",
    colorInputForeground: "hsl(210 20% 12%)",
    colorNeutral: "hsl(40 20% 84%)",
    fontFamily: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[hsl(40,35%,97%)] dark:bg-[hsl(210,11%,9%)] rounded-2xl w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "font-serif text-xl",
    headerSubtitle: "text-sm",
    socialButtonsBlockButtonText: "text-sm font-medium",
    formFieldLabel: "text-sm font-medium",
    footerActionLink: "text-sm font-medium hover:underline",
    footerActionText: "text-sm",
    dividerText: "text-xs",
    formButtonPrimary: "font-medium",
    formFieldInput: "border",
    main: "p-6",
  },
};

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

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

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

  useEffect(() => {
    try {
      localStorage.setItem("lumina-sessions", JSON.stringify(sessions));
    } catch {}
  }, [sessions]);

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

// ── Sidebar ─────────────────────────────────────────────────────────────────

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

// ── Clerk cache invalidator ───────────────────────────────────────────────────

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

// ── Auth pages ────────────────────────────────────────────────────────────────

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

// ── Route wrappers ────────────────────────────────────────────────────────────

function HomePage() {
  return (
    <>
      <Show when="signed-in">
        <Layout>
          <ChatPage />
        </Layout>
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

function LogsPageRoute() {
  return (
    <>
      <Show when="signed-in">
        <Layout>
          <LogsPage />
        </Layout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

// ── Clerk provider wrapper ────────────────────────────────────────────────────

function ClerkProviderWithRoutes({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back to Lumina",
            subtitle: "Sign in to chat with your AI store assistant",
          },
        },
        signUp: {
          start: {
            title: "Create your Lumina account",
            subtitle: "Get started with your AI store assistant",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      {children}
    </ClerkProvider>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <ThemeProvider>
              <SidebarProvider>
                <ChatProvider>
                  <ClerkQueryClientCacheInvalidator />
                  <Switch>
                    <Route path="/sign-in/*?" component={SignInPage} />
                    <Route path="/sign-up/*?" component={SignUpPage} />
                    <Route path="/" component={HomePage} />
                    <Route path="/logs" component={LogsPageRoute} />
                    <Route component={NotFound} />
                  </Switch>
                </ChatProvider>
              </SidebarProvider>
            </ThemeProvider>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </ClerkProviderWithRoutes>
    </WouterRouter>
  );
}

export default App;
