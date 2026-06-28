import { useLocation } from "wouter";
import { useState, useEffect, type ReactNode } from "react";
import { useUser, useClerk } from "@clerk/react";
import { useChatContext, useTheme, useSidebar, type Theme } from "@/App";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  MessageSquare,
  Trash2,
  Clock,
  Settings,
  User,
  Sparkles,
  HelpCircle,
  LogOut,
  Sun,
  Moon,
  Monitor,
  PanelLeft,
  Check,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// ── Layout ────────────────────────────────────────────────────────────────────

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const isChat = location === "/";
  const { open, toggle } = useSidebar();

  return (
    <div className="min-h-[100dvh] w-full flex bg-background text-foreground">
      {/* Sidebar */}
      <aside
        className={`shrink-0 bg-[hsl(210,11%,11%)] flex flex-col text-[hsl(210,9%,71%)] transition-all duration-200 overflow-hidden ${
          open ? "w-[260px]" : "w-0"
        }`}
      >
        <div className="w-[260px] flex flex-col h-full">
          <div className="p-3">
            <NewChatButton />
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-6">
            <ChatHistoryList />
          </div>

          <div className="p-3 border-t border-white/10">
            <UserProfile />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative flex flex-col h-[100dvh] overflow-hidden min-w-0">
        {/* Top nav bar */}
        <div className="h-12 shrink-0 border-b border-border/50 flex items-center px-3 gap-2 justify-between bg-background/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2">
            {/* Sidebar toggle */}
            <button
              onClick={toggle}
              title={open ? "Close sidebar" : "Open sidebar"}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-sm font-medium text-foreground/80">
              {isChat ? (
                <>
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span>Lumina</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>Interaction Logs</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Theme picker in header */}
            <ThemeToggle />
            <a
              href="/logs"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-muted"
            >
              Logs
            </a>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}

// ── Theme toggle (header) ─────────────────────────────────────────────────────

const THEME_OPTIONS: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark",  label: "Dark",  Icon: Moon },
  { value: "system", label: "System default", Icon: Monitor },
];

function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const CurrentIcon = resolvedTheme === "dark" ? Moon : Sun;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          title="Change theme"
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <CurrentIcon className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-[170px]">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Appearance
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {THEME_OPTIONS.map(({ value, label, Icon }) => (
          <DropdownMenuItem
            key={value}
            className="cursor-pointer gap-2"
            onSelect={() => setTheme(value)}
          >
            <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="flex-1">{label}</span>
            {theme === value && <Check className="h-3.5 w-3.5 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ── New Chat button ───────────────────────────────────────────────────────────

function NewChatButton() {
  const { sessions, currentSessionId, createSession } = useChatContext();
  const [, navigate] = useLocation();

  const handleClick = () => {
    // Reuse existing empty session instead of stacking duplicates
    const currentSession = sessions.find((s) => s.id === currentSessionId);
    const hasMessages = currentSession && currentSession.messages.length > 0;

    if (!hasMessages) {
      // Already on a blank session (or no session at all) — just go home
      navigate("/");
    } else {
      // Current session has content — create a fresh one
      createSession();
      navigate("/");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-white/20 text-sm font-medium text-white/90 hover:bg-white/5 active:bg-white/10 transition-colors cursor-pointer"
    >
      <Plus className="h-4 w-4" />
      <span>New chat</span>
    </button>
  );
}

// ── Chat history list ─────────────────────────────────────────────────────────

function ChatHistoryList() {
  const { sessions, currentSessionId, switchSession, deleteSession } = useChatContext();
  const [, navigate] = useLocation();

  if (sessions.length === 0) {
    return (
      <div className="px-3 py-6 text-center">
        <MessageSquare className="h-8 w-8 mx-auto mb-3 text-white/20" />
        <p className="text-xs text-white/40">No conversations yet</p>
        <p className="text-[10px] text-white/25 mt-1">Start a new chat to begin</p>
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/40">
        Recent
      </div>
      {sessions.map((session) => {
        const isActive = session.id === currentSessionId;
        return (
          <div
            key={session.id}
            className={`group flex items-center gap-2 px-3 py-2 rounded-md cursor-pointer transition-colors ${
              isActive
                ? "bg-white/10 text-white"
                : "text-white/70 hover:bg-white/5 hover:text-white/90"
            }`}
            onClick={() => {
              switchSession(session.id);
              navigate("/");
            }}
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
            <span className="text-sm truncate flex-1">{session.title}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                deleteSession(session.id);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition-all cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ── User profile dropdown ─────────────────────────────────────────────────────

function UserProfile() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"settings" | "help">("settings");
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  const displayName = isLoaded && user ? user.firstName || user.username || user.emailAddresses[0]?.emailAddress || "User" : "User";
  const avatarUrl = user?.imageUrl;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 active:bg-white/10 transition-colors text-left cursor-pointer"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt=""
                className="h-7 w-7 rounded-full shrink-0 object-cover"
              />
            ) : (
              <div className="h-7 w-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
                <User className="h-3.5 w-3.5 text-primary" />
              </div>
            )}
            <span className="text-sm text-white/80 flex-1 truncate">{displayName}</span>
            <Settings className="h-3.5 w-3.5 shrink-0 text-white/40" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={8}
          className="w-[200px] bg-[hsl(210,11%,14%)] border-white/10 text-white/80"
        >
          <DropdownMenuLabel className="text-white/40 text-xs font-normal">
            Signed in as {displayName}
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-white/10" />

          <DropdownMenuItem
            className="cursor-pointer gap-2 text-sm hover:bg-white/10 focus:bg-white/10 focus:text-white"
            onSelect={() => { setActiveTab("settings"); setDialogOpen(true); }}
          >
            <Settings className="h-3.5 w-3.5 text-white/50" />
            Settings
          </DropdownMenuItem>

          <DropdownMenuSeparator className="bg-white/10" />

          <DropdownMenuItem
            className="cursor-pointer gap-2 text-sm hover:bg-white/10 focus:bg-white/10 focus:text-white"
            onSelect={() => { setActiveTab("help"); setDialogOpen(true); }}
          >
            <HelpCircle className="h-3.5 w-3.5 text-white/50" />
            Help & FAQ
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer gap-2 text-sm text-white/60 hover:bg-white/10 focus:bg-white/10 focus:text-white"
            onSelect={() => {
              signOut({ redirectUrl: basePath || "/" });
            }}
          >
            <LogOut className="h-3.5 w-3.5 text-white/50" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SettingsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} activeTab={activeTab} />
    </>
  );
}

function SettingsDialog({
  open,
  onClose,
  activeTab,
}: {
  open: boolean;
  onClose: () => void;
  activeTab: "settings" | "help";
}) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [tab, setTab] = useState(activeTab);

  useEffect(() => {
    setTab(activeTab);
  }, [activeTab]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-[420px] p-0 overflow-hidden border-border bg-card">
        <DialogHeader className="sr-only">
          <DialogTitle>{tab === "settings" ? "Settings" : "Help & FAQ"}</DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex border-b border-border/50">
          <button
            type="button"
            onClick={() => setTab("settings")}
            className={`flex-1 px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === "settings"
                ? "text-foreground border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => setTab("help")}
            className={`flex-1 px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === "help"
                ? "text-foreground border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Help & FAQ
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto">
          {tab === "settings" ? (
            <>
              {/* Theme */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Appearance</label>
                <div className="grid grid-cols-3 gap-2">
                  {THEME_OPTIONS.map(({ value, label, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setTheme(value)}
                      className={`flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        theme === value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border/60 bg-background/50 text-muted-foreground hover:border-border hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-px bg-border/50" />

              {/* Profile */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Profile</label>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-foreground font-medium">Guest User</p>
                    <p className="text-xs text-muted-foreground">Signed in as guest</p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4 text-sm text-foreground/80">
              <p className="text-foreground font-medium">What can Lumina do?</p>
              <ul className="space-y-2 list-disc pl-4">
                <li>Look up orders by ID (e.g., "Where is ORD-1001?")</li>
                <li>Search products by name, brand, or category</li>
                <li>Get detailed info on specific products</li>
                <li>Check stock availability</li>
                <li>Help with general questions about our store</li>
              </ul>
              <p className="text-muted-foreground text-xs pt-2">
                Tip: Click any of the sample question buttons below the welcome screen to get started quickly.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
