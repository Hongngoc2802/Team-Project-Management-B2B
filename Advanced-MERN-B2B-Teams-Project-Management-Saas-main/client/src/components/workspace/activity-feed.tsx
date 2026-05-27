import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  ActivityItem,
  getWorkspaceActivityQueryFn,
} from "@/lib/api";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";
import { cn } from "@/lib/utils";

const verbToText = (item: ActivityItem): string => {
  const t = item.snapshot?.title || item.snapshot?.name;
  switch (item.verb) {
    case "task.created":
      return `created task "${t ?? item.snapshot?.taskCode ?? ""}"`;
    case "task.updated":
      return `updated task "${t ?? ""}"`;
    case "task.moved":
      return `moved "${t ?? ""}" → ${item.snapshot?.toStatus ?? ""}`;
    case "task.deleted":
      return `deleted task "${t ?? ""}"`;
    case "project.created":
      return `created project "${t ?? ""}"`;
    case "project.updated":
      return `updated project "${t ?? ""}"`;
    case "project.deleted":
      return `deleted project "${t ?? ""}"`;
    default:
      return item.verb;
  }
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

const ActivityFeed = () => {
  const workspaceId = useWorkspaceId();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const { data } = useQuery({
    queryKey: ["activity", workspaceId],
    queryFn: () => getWorkspaceActivityQueryFn(workspaceId),
    enabled: !!workspaceId,
    staleTime: 15_000,
  });

  // Increment unread badge whenever a live activity event arrives & the panel
  // is closed.
  useEffect(() => {
    if (!workspaceId) return;
    const socket = getSocket();
    const onAct = () => {
      if (!open) setUnread((u) => u + 1);
    };
    socket.on(SOCKET_EVENTS.Activity, onAct);
    return () => {
      socket.off(SOCKET_EVENTS.Activity, onAct);
    };
  }, [workspaceId, open]);

  const items = data?.activities ?? [];

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setUnread(0);
      }}
    >
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Activity feed"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-md">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Live activity
          </SheetTitle>
          <SheetDescription>
            Workspace events — appears in real time as your teammates work.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No activity yet. Create or move a task to see it here.
            </p>
          ) : (
            <ul className="space-y-3">
              {items.map((it) => (
                <li
                  key={it._id}
                  className={cn(
                    "flex items-start gap-3 rounded-md border bg-background p-3"
                  )}
                >
                  <Avatar className="h-7 w-7">
                    {it.actor.profilePicture && (
                      <AvatarImage src={it.actor.profilePicture} />
                    )}
                    <AvatarFallback className="text-[10px]">
                      {initials(it.actor.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm leading-snug">
                      <span className="font-medium">{it.actor.name}</span>{" "}
                      <span className="text-muted-foreground">
                        {verbToText(it)}
                      </span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDistanceToNow(new Date(it.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ActivityFeed;
