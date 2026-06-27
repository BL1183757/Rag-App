import { useLocation } from "wouter";
import type { ReactNode } from "react";
import { useChatContext } from "@/App";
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
  ChevronRight,
  Sparkles,
  Palette,
  HelpCircle,
  LogOut,
  Pencil,
} from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const isChat = location === "/";

  return (
    <div className="min-h-[100dvh] w-full flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-[260px] shrink-0 bg-[hsl(210,11%,11%)] flex flex-col text-[hsl(210,9%,71%)]">
        <div className="p-3">
          <NewChatButton />
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-6">
          <ChatHistoryList />
        </div>

        <div className="p-3 border-t border-white/10">
          <UserProfile />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative flex flex-col h-[100dvh] overflow-hidden">
        {/* Top nav bar */}
        <div className="h-12 shrink-0 border-b border-border/50 flex items-center px-4 justify-between bg-background/50 backdrop-blur-sm z-10">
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
          <div className="flex items-center gap-2">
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

function NewChatButton() {
  const { createSession } = useChatContext();
  return (
    <button
      onClick={createSession}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-white/20 text-sm font-medium text-white/90 hover:bg-white/5 transition-colors"
    >
      <Plus className="h-4 w-4" />
      <span>New chat</span>
    </button>
  );
}

function ChatHistoryList() {
  const { sessions, currentSessionId, switchSession, deleteSession } = useChatContext();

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
            onClick={() => switchSession(session.id)}
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
            <span className="text-sm truncate flex-1">{session.title}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                deleteSession(session.id);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition-all"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function UserProfile() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors text-left">
          <div className="h-7 w-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
            <User className="h-3.5 w-3.5 text-primary" />
          </div>
          <span className="text-sm text-white/80">Guest User</span>
          <Settings className="h-3.5 w-3.5 ml-auto text-white/40" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-[220px] bg-[hsl(210,11%,13%)] border-white/10 text-white/80"
      >
        <DropdownMenuLabel className="text-white/50 text-xs font-normal">
          Guest User
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-white/10" />
        <DropdownMenuItem className="text-sm cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white gap-2">
          <Pencil className="h-3.5 w-3.5 text-white/50" />
          Rename user
        </DropdownMenuItem>
        <DropdownMenuItem className="text-sm cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white gap-2">
          <Palette className="h-3.5 w-3.5 text-white/50" />
          Appearance
        </DropdownMenuItem>
        <DropdownMenuItem className="text-sm cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white gap-2">
          <Settings className="h-3.5 w-3.5 text-white/50" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-white/10" />
        <DropdownMenuItem className="text-sm cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-white gap-2">
          <HelpCircle className="h-3.5 w-3.5 text-white/50" />
          Help & FAQ
        </DropdownMenuItem>
        <DropdownMenuItem className="text-sm cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-destructive gap-2 text-white/60">
          <LogOut className="h-3.5 w-3.5 text-white/50" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
