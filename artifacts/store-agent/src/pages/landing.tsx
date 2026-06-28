import { useLocation } from "wouter";
import { Sparkles, ArrowRight, MessageSquare, Shield, Zap } from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="min-h-[100dvh] w-full bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="w-full border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-serif text-lg font-semibold">Lumina</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLocation(`${basePath}/sign-in`)}
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-2"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setLocation(`${basePath}/sign-up`)}
            className="text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors px-4 py-2 rounded-lg"
          >
            Get started
          </button>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-xs font-medium border border-secondary-border">
            <Zap className="h-3 w-3" />
            AI-powered store assistant
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
            Your intelligent
            <br />
            <span className="text-primary">store companion</span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
            Lumina helps you track orders, search products, and check inventory — all through natural conversation.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <button
              type="button"
              onClick={() => setLocation(`${basePath}/sign-up`)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
            >
              Get started free
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLocation(`${basePath}/sign-in`)}
              className="px-6 py-3 rounded-xl border border-border text-foreground font-medium hover:bg-secondary transition-colors"
            >
              Sign in
            </button>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto mt-20 w-full">
          <div className="p-5 rounded-xl border border-border bg-card text-left space-y-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <h3 className="font-medium text-sm">Natural chat</h3>
            <p className="text-xs text-muted-foreground">Ask about orders and products in plain language.</p>
          </div>
          <div className="p-5 rounded-xl border border-border bg-card text-left space-y-2">
            <Shield className="h-5 w-5 text-primary" />
            <h3 className="font-medium text-sm">Secure access</h3>
            <p className="text-xs text-muted-foreground">Your data stays private with enterprise-grade auth.</p>
          </div>
          <div className="p-5 rounded-xl border border-border bg-card text-left space-y-2">
            <Zap className="h-5 w-5 text-primary" />
            <h3 className="font-medium text-sm">Instant answers</h3>
            <p className="text-xs text-muted-foreground">Real-time product and order lookups in seconds.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-border px-6 py-4 text-center text-xs text-muted-foreground">
        Lumina AI Store Agent · Built with Replit
      </footer>
    </div>
  );
}
