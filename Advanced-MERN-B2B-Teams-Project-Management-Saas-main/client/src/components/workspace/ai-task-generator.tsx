import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Wand2, Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  aiGenerateTasksMutationFn,
  bulkCreateTasksMutationFn,
  GeneratedTaskSuggestion,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const PRIORITY_COLOR: Record<string, string> = {
  LOW: "bg-gray-200 text-gray-700",
  MEDIUM: "bg-amber-200 text-amber-800",
  HIGH: "bg-red-200 text-red-800",
};

type Members = { _id: string; name: string }[];

const dateNDaysFromNow = (days: number | null | undefined): string | null => {
  if (!days || days < 1) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

const matchAssigneeId = (
  hint: string | null | undefined,
  members: Members
): string | null => {
  if (!hint) return null;
  const lower = hint.toLowerCase();
  const exact = members.find((m) => m.name.toLowerCase() === lower);
  if (exact) return exact._id;
  const partial = members.find(
    (m) =>
      m.name.toLowerCase().includes(lower) ||
      lower.includes(m.name.toLowerCase())
  );
  return partial?._id ?? null;
};

const AITaskGenerator = ({
  workspaceId,
  projectId,
  trigger,
}: {
  workspaceId: string;
  projectId: string;
  trigger?: React.ReactNode;
}) => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [suggestions, setSuggestions] = useState<GeneratedTaskSuggestion[]>([]);
  const [members, setMembers] = useState<Members>([]);
  const [selected, setSelected] = useState<Record<number, boolean>>({});

  const generateMutation = useMutation({
    mutationFn: aiGenerateTasksMutationFn,
    onSuccess: ({ tasks, members: m }) => {
      setSuggestions(tasks);
      setMembers(m);
      const initial: Record<number, boolean> = {};
      tasks.forEach((_, i) => (initial[i] = true));
      setSelected(initial);
    },
    onError: (err: any) => {
      toast({
        title: "AI generation failed",
        description: err?.response?.data?.message ?? err?.message,
        variant: "destructive",
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: bulkCreateTasksMutationFn,
    onSuccess: ({ tasks }) => {
      toast({
        title: `Created ${tasks.length} task${tasks.length === 1 ? "" : "s"}`,
      });
      qc.invalidateQueries({ queryKey: ["board", workspaceId, projectId] });
      qc.invalidateQueries({ queryKey: ["all-tasks"] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
      reset();
      setOpen(false);
    },
    onError: (err: any) => {
      toast({
        title: "Create tasks failed",
        description: err?.response?.data?.message ?? err?.message,
        variant: "destructive",
      });
    },
  });

  const reset = () => {
    setDescription("");
    setSuggestions([]);
    setSelected({});
    setMembers([]);
  };

  const onGenerate = () => {
    if (description.trim().length < 10) {
      toast({
        title: "Add more context",
        description: "Please describe the project in at least 10 characters.",
      });
      return;
    }
    generateMutation.mutate({ workspaceId, description });
  };

  const onCreate = () => {
    const chosen = suggestions
      .map((s, i) => ({ s, i }))
      .filter(({ i }) => selected[i])
      .map(({ s }) => ({
        title: s.title,
        description: s.description,
        priority: s.priority,
        status: s.status,
        assignedTo: matchAssigneeId(s.assigneeHint, members),
        dueDate: dateNDaysFromNow(s.daysFromNow),
      }));
    if (chosen.length === 0) {
      toast({ title: "Pick at least one task to create" });
      return;
    }
    createMutation.mutate({ workspaceId, projectId, tasks: chosen });
  };

  const selectedCount = Object.values(selected).filter(Boolean).length;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm" className="gap-1">
            <Sparkles className="h-4 w-4" /> Generate with AI
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            AI Task Auto-Generator
          </DialogTitle>
          <DialogDescription>
            Describe what you want to build. Gemini will draft a list of
            actionable tasks — review, deselect anything you don't need, and
            create them all in one click.
          </DialogDescription>
        </DialogHeader>

        {suggestions.length === 0 ? (
          <div className="space-y-3">
            <Textarea
              autoFocus
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Launch a podcast for Q4 with weekly episodes on customer success stories. We need branding, equipment, hosting, an editorial calendar, and a launch plan."
              className="min-h-[140px]"
            />
            <div className="flex justify-end">
              <Button
                onClick={onGenerate}
                disabled={generateMutation.isPending || description.trim().length < 10}
                className="gap-2"
              >
                {generateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Generate tasks
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs text-muted-foreground">
              {suggestions.length} suggestion{suggestions.length === 1 ? "" : "s"} •{" "}
              {selectedCount} selected
            </div>
            <div className="max-h-[420px] space-y-2 overflow-y-auto rounded-md border p-2">
              {suggestions.map((s, i) => {
                const matchedAssignee = matchAssigneeId(s.assigneeHint, members);
                const matchedMember = members.find((m) => m._id === matchedAssignee);
                return (
                  <label
                    key={i}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-md border bg-background p-3 transition-colors hover:bg-muted/40",
                      selected[i] && "border-primary"
                    )}
                  >
                    <Checkbox
                      checked={!!selected[i]}
                      onCheckedChange={(v) =>
                        setSelected((prev) => ({ ...prev, [i]: !!v }))
                      }
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-medium leading-snug">
                          {s.title}
                        </div>
                        <Badge
                          className={cn(
                            "px-1.5 py-0 text-[10px] font-semibold",
                            PRIORITY_COLOR[s.priority] ?? PRIORITY_COLOR.MEDIUM
                          )}
                        >
                          {s.priority}
                        </Badge>
                      </div>
                      {s.description && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {s.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{s.status}</span>
                        {s.daysFromNow && (
                          <span>· due in {s.daysFromNow}d</span>
                        )}
                        {matchedMember ? (
                          <span>· {matchedMember.name}</span>
                        ) : s.assigneeHint ? (
                          <span className="italic">
                            · suggested: {s.assigneeHint} (no match)
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
            <DialogFooter className="flex-row sm:justify-between">
              <Button
                variant="ghost"
                onClick={() => {
                  setSuggestions([]);
                  setSelected({});
                }}
              >
                ← Edit description
              </Button>
              <Button
                onClick={onCreate}
                disabled={createMutation.isPending || selectedCount === 0}
                className="gap-2"
              >
                {createMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Create {selectedCount} task{selectedCount === 1 ? "" : "s"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AITaskGenerator;
