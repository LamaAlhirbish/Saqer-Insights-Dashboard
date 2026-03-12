import { useState } from "react";
import { useAiInsightsData } from "@/hooks/use-dashboard";
import { Sparkles, Brain, AlertTriangle, Crosshair, Send, Bot } from "lucide-react";
import { motion } from "framer-motion";

export function AiInsightsPanel() {
  const { data } = useAiInsightsData();
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<{role: 'user'|'ai', text: string}[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = () => {
    if (!query.trim()) return;
    
    setMessages(prev => [...prev, { role: 'user', text: query }]);
    setQuery("");
    setIsTyping(true);
    
    setTimeout(() => {
      setMessages(prev => [...prev, { 
        role: 'ai', 
        text: "Saqer AI has analyzed current operations. The primary driver of SLA breaches today is an undocumented API change causing failures in the L2 Support queue. Reassigning 2 agents from Billing to L2 could mitigate 40% of the risk." 
      }]);
      setIsTyping(false);
    }, 1500);
  };

  const handleChipClick = (text: string) => {
    setQuery(text);
  };

  if (!data) return null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
      {/* Left Panel: Smart Insights */}
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-gradient-to-br from-card to-card/50 rounded-xl border border-border shadow-lg p-6 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl pointer-events-none transform translate-x-1/3 -translate-y-1/3" />
        
        <div className="flex items-center gap-3 mb-6 relative z-10">
          <div className="p-2 bg-accent/20 text-accent rounded-lg">
            <Brain className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-display font-semibold text-foreground">Executive AI Summary</h3>
        </div>

        <div className="space-y-4 relative z-10">
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex gap-3 items-start">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-1">Critical Bottleneck</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{data.mainBottleneck}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-background rounded-lg border border-border p-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">High Delay Categories</h4>
              <ul className="space-y-1.5">
                {data.highDelayCategories.map(cat => (
                  <li key={cat} className="text-sm text-foreground flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent" /> {cat}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-background rounded-lg border border-border p-4">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Likely to Escalate</h4>
              <ul className="space-y-1.5">
                {data.likelyToEscalate.map(esc => (
                  <li key={esc} className="text-sm text-foreground flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-destructive" /> {esc}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex gap-3 items-start">
            <Crosshair className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-1">Suggested Focus Areas</h4>
              <ul className="space-y-1 mt-2">
                {data.suggestedFocusAreas.map(area => (
                  <li key={area} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-primary mt-0.5">•</span> {area}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Right Panel: Natural Language Query */}
      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-card rounded-xl border border-border shadow-lg p-6 flex flex-col h-[500px]"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/20 text-primary rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-display font-semibold text-foreground">Ask Saqer AI</h3>
          </div>
        </div>

        <div className="flex-1 bg-background rounded-lg border border-border overflow-y-auto p-4 mb-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <Bot className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm mb-4">
                Ask natural language queries about operations, SLAs, or specific teams.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "How many CRM emails are delayed?",
                  "Which team has the highest backlog?",
                  "What are the top root causes this week?"
                ].map(chip => (
                  <button 
                    key={chip}
                    onClick={() => handleChipClick(chip)}
                    className="text-xs bg-muted text-muted-foreground hover:text-primary hover:bg-primary/10 border border-transparent hover:border-primary/20 transition-colors px-3 py-1.5 rounded-full"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  msg.role === 'user' 
                    ? 'bg-primary text-primary-foreground rounded-br-sm' 
                    : 'bg-muted text-foreground rounded-bl-sm border border-border'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))
          )}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                <div className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your operational query..."
            className="w-full bg-input border border-border rounded-xl pl-4 pr-12 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-foreground placeholder:text-muted-foreground"
          />
          <button 
            onClick={handleSend}
            disabled={!query.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
