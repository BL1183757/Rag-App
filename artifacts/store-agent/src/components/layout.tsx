import { Link, useLocation } from "wouter";
import { MessageSquare, Clock, Store } from "lucide-react";
import type { ReactNode } from "react";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] w-full flex flex-col md:flex-row bg-background">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-card border-b md:border-b-0 md:border-r border-border shrink-0 flex flex-col z-20">
        <div className="p-6 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif font-semibold text-lg text-foreground leading-tight">Lumina</h1>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Store Assistant</p>
          </div>
        </div>
        
        <nav className="flex-1 px-4 pb-6 flex flex-row md:flex-col gap-2 overflow-x-auto">
          <Link href="/" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium whitespace-nowrap ${location === '/' ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
            <MessageSquare className="h-4 w-4" />
            <span>Active Chat</span>
          </Link>
          <Link href="/logs" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium whitespace-nowrap ${location === '/logs' ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
            <Clock className="h-4 w-4" />
            <span>Interaction Logs</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative flex flex-col h-[100dvh] md:h-screen overflow-hidden">
        {children}
      </main>
    </div>
  );
}
