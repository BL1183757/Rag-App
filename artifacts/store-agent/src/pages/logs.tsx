import { useListAgentLogs } from "@workspace/api-client-react";
import { format } from "date-fns";
import { MessageSquare, Calendar, Wrench, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function LogsPage() {
  const { data: logs, isLoading } = useListAgentLogs();

  return (
    <div className="flex flex-col h-full bg-background overflow-y-auto">
      <div className="p-6 md:p-10 max-w-5xl mx-auto w-full space-y-8">
        
        <header className="space-y-2">
          <h1 className="text-3xl font-serif font-semibold text-foreground">Interaction Logs</h1>
          <p className="text-muted-foreground">History of agent conversations and tool executions.</p>
        </header>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-card border border-border rounded-xl animate-pulse" />
            ))}
          </div>
        ) : !logs || logs.length === 0 ? (
          <div className="text-center py-20 bg-card border border-border rounded-2xl">
            <Search className="h-10 w-10 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="font-semibold text-lg">No logs found</h3>
            <p className="text-sm text-muted-foreground">Agent interactions will appear here.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {logs.map((log, index) => (
              <div 
                key={log.id} 
                className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4"
                style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
              >
                <div className="bg-muted/30 px-5 py-3 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {format(new Date(log.createdAt), "MMM d, yyyy 'at' h:mm a")}
                  </div>
                  <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">
                    ID: {log.id}
                  </Badge>
                </div>
                
                <div className="p-5 space-y-6">
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                        <MessageSquare className="h-4 w-4 text-primary" />
                      </div>
                      <div className="pt-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">User Question</div>
                        <div className="font-medium text-foreground">{log.question}</div>
                      </div>
                    </div>
                    
                    <div className="flex gap-3">
                      <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center shrink-0 border border-border">
                        <img src="/agent-avatar.png" alt="Agent" className="h-full w-full object-cover rounded-full" onError={(e) => e.currentTarget.style.display = 'none'} />
                      </div>
                      <div className="pt-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Agent Response</div>
                        <div className="text-foreground/90 prose prose-sm dark:prose-invert max-w-none">{log.answer}</div>
                      </div>
                    </div>
                  </div>

                  {log.toolCalls && log.toolCalls.length > 0 && (
                    <div className="pt-4 border-t border-border/50">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                        <Wrench className="h-3 w-3" /> Tools Executed ({log.toolCalls.length})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {log.toolCalls.map((tc, idx) => (
                          <div key={idx} className="bg-background border border-border rounded-lg px-3 py-2 flex flex-col gap-1 w-fit min-w-[200px]">
                            <div className="flex items-center gap-2 justify-between">
                              <span className="font-mono text-xs font-semibold text-primary">{tc.name}</span>
                              {tc.error ? (
                                <span className="h-2 w-2 rounded-full bg-destructive" title="Failed" />
                              ) : (
                                <span className="h-2 w-2 rounded-full bg-green-500" title="Success" />
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-muted-foreground truncate max-w-[250px]">
                              {JSON.stringify(tc.arguments)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
