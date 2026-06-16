import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, Trash2, HelpCircle, MessageSquare, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiSendChatMessage, ChatMessage } from "@/lib/api";
import { toast } from "sonner";

// Custom Gemini-like colorful glowing icon
const GeminiIcon = ({ className = "h-6 w-6" }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M12 2C12 2 12.5 7.5 18 12C12.5 16.5 12 22 12 22C12 22 11.5 16.5 6 12C11.5 7.5 12 2 12 2Z"
      fill="url(#gemini-gradient)"
    />
    <path
      d="M19 16C19 16 19.2 18 21 19.5C19.2 21 19 23 19 23C19 23 18.8 21 17 19.5C18.8 18 19 16 19 16Z"
      fill="url(#gemini-gradient-small)"
    />
    <defs>
      <linearGradient id="gemini-gradient" x1="6" y1="2" x2="18" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#3b82f6" />
        <stop offset="0.5" stopColor="#8b5cf6" />
        <stop offset="1" stopColor="#ec4899" />
      </linearGradient>
      <linearGradient id="gemini-gradient-small" x1="17" y1="16" x2="21" y2="23" gradientUnits="userSpaceOnUse">
        <stop stopColor="#3b82f6" />
        <stop offset="0.5" stopColor="#8b5cf6" />
        <stop offset="1" stopColor="#ec4899" />
      </linearGradient>
    </defs>
  </svg>
);

const Card = ({ children, className = "" }: any) => (
  <div className={`bg-card border border-border rounded-2xl p-6 shadow-card ${className}`}>
    {children}
  </div>
);

const Chatbot = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("neuroplan-chatbot-history");
    return saved ? JSON.parse(saved) : [];
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("neuroplan-chatbot-history", JSON.stringify(messages));
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text) return;

    if (!textToSend) setInput("");
    setErrorMsg("");

    const newMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const response = await apiSendChatMessage(newMessages);
      setMessages([...newMessages, { role: "assistant", content: response.reply }]);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to get response from Gemini.");
      toast.error("An error occurred. Check .env configurations.");
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setErrorMsg("");
    localStorage.removeItem("neuroplan-chatbot-history");
    toast.success("Chat history cleared.");
  };

  // Simple Markdown parser for bold (**text**) and code blocks (```code```)
  const renderMessageContent = (text: string) => {
    const parts = text.split(/(```[\s\S]*?```)/g);
    return parts.map((part, index) => {
      if (part.startsWith("```")) {
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const language = match ? match[1] : "";
        const code = match ? match[2] : part.slice(3, -3);
        return (
          <div key={index} className="my-3 rounded-xl overflow-hidden border border-border bg-slate-900 dark:bg-slate-950 font-mono text-xs text-slate-100 shadow-lg">
            {language && (
              <div className="bg-slate-800 dark:bg-slate-900/50 px-4 py-1.5 flex justify-between items-center text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800/80">
                <span>{language}</span>
              </div>
            )}
            <pre className="p-4 overflow-x-auto whitespace-pre-wrap">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      // Parse bold text **bold** and inline `code` and newlines
      const lines = part.split("\n").map((line, lIdx) => {
        const lineParts = line.split(/(\*\*.*?\*\*|`.*?`)/g);
        return (
          <span key={lIdx} className="block min-h-[1.2rem]">
            {lineParts.map((subPart, sIdx) => {
              if (subPart.startsWith("**") && subPart.endsWith("**")) {
                return <strong key={sIdx} className="font-semibold text-foreground">{subPart.slice(2, -2)}</strong>;
              }
              if (subPart.startsWith("`") && subPart.endsWith("`")) {
                return (
                  <code key={sIdx} className="bg-muted px-1.5 py-0.5 rounded font-mono text-xs text-primary font-semibold">
                    {subPart.slice(1, -1)}
                  </code>
                );
              }
              return subPart;
            })}
          </span>
        );
      });

      return <span key={index}>{lines}</span>;
    });
  };

  const suggestions = [
    { title: "Study planner", text: "Create a study plan for organic chemistry" },
    { title: "Explain concepts", text: "Explain how neural networks process visual data" },
    { title: "Improve focus", text: "Give me 5 techniques to maintain absolute focus while studying" },
    { title: "Review helper", text: "Create a list of short questions to quiz me on general physics" },
  ];

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-soft grid place-items-center shadow-glow">
            <GeminiIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl flex items-center gap-1.5">
              NeuroPlan AI Coach
            </h1>
            <p className="text-xs text-muted-foreground">Powered by Google Gemini 1.5 Flash</p>
          </div>
        </div>
        
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearChat} className="text-muted-foreground hover:text-danger rounded-xl">
            <Trash2 className="h-4 w-4 mr-2" />
            Clear Chat
          </Button>
        )}
      </div>

      {/* Main Workspace */}
      <div className="flex-1 overflow-y-auto scrollbar-thin py-6 space-y-6 px-1">
        {messages.length === 0 ? (
          /* Empty state - Gemini Welcome */
          <div className="h-full flex flex-col justify-center items-center py-8">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", duration: 0.8 }}
              className="text-center space-y-4 max-w-lg"
            >
              <div className="inline-flex h-16 w-16 rounded-3xl bg-gradient-soft items-center justify-center shadow-glow mb-2">
                <GeminiIcon className="h-10 w-10 animate-float" />
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                Hello, Student!
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                I am your Gemini-powered AI Coach. Ask me to explain concepts, organize your study calendar, quiz you, or help you debug your learning blocks.
              </p>
            </motion.div>

            {/* Suggestions */}
            <div className="grid md:grid-cols-2 gap-4 w-full max-w-2xl mt-12">
              {suggestions.map((s, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  onClick={() => handleSend(s.text)}
                  className="group cursor-pointer rounded-2xl border border-border p-4 hover:border-primary/50 hover:bg-gradient-soft transition-all duration-300 flex items-start gap-3 bg-card/50"
                >
                  <div className="mt-1 h-7 w-7 rounded-lg bg-primary/10 grid place-items-center group-hover:bg-primary/20 shrink-0">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold group-hover:text-primary transition-colors">{s.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{s.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        ) : (
          /* Chat History */
          <div className="space-y-6">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-4 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {/* Assistant Avatar */}
                  {msg.role === "assistant" && (
                    <div className="h-8 w-8 rounded-lg bg-gradient-soft grid place-items-center shrink-0 border border-primary/20 shadow-glow self-start">
                      <GeminiIcon className="h-5 w-5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                      msg.role === "user"
                        ? "bg-gradient-brand text-primary-foreground rounded-tr-none font-medium"
                        : "bg-card border border-border rounded-tl-none text-foreground leading-relaxed"
                    }`}
                  >
                    <div className="text-sm prose dark:prose-invert">
                      {renderMessageContent(msg.content)}
                    </div>
                  </div>

                  {/* User Avatar */}
                  {msg.role === "user" && (
                    <div className="h-8 w-8 rounded-lg bg-primary/10 grid place-items-center shrink-0 self-start text-primary font-bold text-xs border border-primary/20">
                      U
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4 justify-start">
                <div className="h-8 w-8 rounded-lg bg-gradient-soft grid place-items-center shrink-0 border border-primary/20 shadow-glow">
                  <GeminiIcon className="h-5 w-5 animate-spin" style={{ animationDuration: "3s" }} />
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-tl-none px-5 py-4 flex items-center gap-2 text-sm text-muted-foreground shadow-sm">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Gemini is thinking...
                </div>
              </motion.div>
            )}

            {errorMsg && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Card className="border-danger/30 bg-danger/5 text-danger flex gap-3 items-start p-4">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold">Gemini API Error</h4>
                    <p className="text-xs text-muted-foreground mt-1">{errorMsg}</p>
                    <p className="text-xs font-semibold text-danger/80 mt-2">
                      💡 Make sure your Gemini API Key is correctly configured in your <code>.env</code> file under the variable <code>GEMINI_API_KEY</code>.
                    </p>
                  </div>
                </Card>
              </motion.div>
            )}

            <div ref={chatEndRef} />
          </div>
        )}
      </div>

      {/* Input Form */}
      <div className="pt-4 border-t border-border bg-background">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything..."
            disabled={loading}
            className="pr-14 pl-4 h-12 rounded-2xl border-border focus-visible:ring-primary shadow-sm"
          />
          <div className="absolute right-2 flex items-center gap-1">
            <Button
              type="submit"
              size="icon"
              disabled={loading || !input.trim()}
              className="h-8.5 w-8.5 h-8 w-8 rounded-xl bg-gradient-brand hover:opacity-90 transition-opacity"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
        <p className="text-center text-[10px] text-muted-foreground mt-2">
          Gemini may display inaccurate info. Double-check important study materials.
        </p>
      </div>
    </div>
  );
};

export default Chatbot;
