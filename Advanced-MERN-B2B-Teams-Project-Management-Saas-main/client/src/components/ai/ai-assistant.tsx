import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Sparkles, SendHorizonal, Loader2, Bot, User2 } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import useWorkspaceId from "@/hooks/use-workspace-id";
import {
  AIChatTurn,
  aiChatMutationFn,
  getAIStatusQueryFn,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const SUGGESTIONS: string[] = [
  "Summarize this workspace's progress in 5 bullets.",
  "List the projects with the most overdue tasks.",
  "Draft a status update I can send to stakeholders.",
  "Suggest the next 3 tasks I should focus on this week.",
];

const AIAssistant = () => {
  const workspaceId = useWorkspaceId();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState<AIChatTurn[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: status } = useQuery({
    queryKey: ["ai-status"],
    queryFn: getAIStatusQueryFn,
    staleTime: 5 * 60 * 1000,
  });

  const enabled = status?.enabled ?? false;

  const chatMutation = useMutation({
    mutationFn: aiChatMutationFn,
    onSuccess: ({ reply }) => {
      setHistory((prev) => [...prev, { role: "assistant", content: reply }]);
    },
    onError: (err: any) => {
      toast({
        title: "AI assistant error",
        description:
          err?.response?.data?.message ?? err?.message ?? "Unknown error",
        variant: "destructive",
      });
      // Roll back the optimistic user turn so they can edit & resend.
      setHistory((prev) => {
        if (prev.length && prev[prev.length - 1].role === "user") {
          return prev.slice(0, -1);
        }
        return prev;
      });
    },
  });

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [history, chatMutation.isPending]);

  const send = (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || chatMutation.isPending) return;
    const nextHistory: AIChatTurn[] = [
      ...history,
      { role: "user", content: trimmed },
    ];
    setHistory(nextHistory);
    setDraft("");
    chatMutation.mutate({
      message: trimmed,
      workspaceId: workspaceId || undefined,
      history,
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(draft);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform hover:scale-105 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
          aria-label="Open AI assistant"
        >
          <Sparkles className="h-6 w-6" />
        </button>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Assistant
          </SheetTitle>
          <SheetDescription>
            {enabled
              ? `Ask anything about this workspace's projects, tasks, or progress.`
              : `Add GEMINI_API_KEY to backend/.env to enable the assistant.`}
          </SheetDescription>
        </SheetHeader>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
          {history.length === 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Try one of these prompts:
              </p>
              <div className="flex flex-col gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={!enabled || chatMutation.isPending}
                    onClick={() => send(s)}
                    className="rounded-md border bg-muted/40 px-3 py-2 text-left text-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {history.map((turn, i) => (
                <Message key={i} turn={turn} />
              ))}
              {chatMutation.isPending && (
                <Message
                  turn={{ role: "assistant", content: "Thinking…" }}
                  pending
                />
              )}
            </div>
          )}
        </div>

        <div className="border-t bg-background px-5 py-3">
          <div className="flex items-end gap-2">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={!enabled || chatMutation.isPending}
              placeholder={
                enabled
                  ? "Ask about projects, tasks, planning…"
                  : "AI is disabled — set GEMINI_API_KEY"
              }
              className="min-h-[44px] max-h-32 resize-none"
            />
            <Button
              type="button"
              size="icon"
              onClick={() => send(draft)}
              disabled={!enabled || chatMutation.isPending || !draft.trim()}
              aria-label="Send message"
            >
              {chatMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SendHorizonal className="h-4 w-4" />
              )}
            </Button>
          </div>
          {status?.model && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Model: {status.model}
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

const Message = ({
  turn,
  pending,
}: {
  turn: AIChatTurn;
  pending?: boolean;
}) => {
  const isUser = turn.role === "user";
  return (
    <div
      className={cn(
        "flex gap-2",
        isUser ? "flex-row-reverse text-right" : "flex-row"
      )}
    >
      <div
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground"
        )}
      >
        {isUser ? <User2 className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div
        className={cn(
          "max-w-[80%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground",
          pending && "italic text-muted-foreground"
        )}
      >
        {turn.content}
      </div>
    </div>
  );
};

export default AIAssistant;
