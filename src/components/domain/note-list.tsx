"use client";

import * as React from "react";
import { Pin } from "lucide-react";
import type { Note } from "@/domain";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EmptyState } from "@/components/primitives/empty-state";
import { useI18n } from "@/lib/i18n/provider";

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("");
}

/** Investigator notes. Pinned notes float to the top; body is Arabic prose. */
export function NoteList({ notes, className }: { notes: Note[]; className?: string }) {
  const { locale } = useI18n();
  const ordered = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return +new Date(b.createdAt) - +new Date(a.createdAt);
  });

  if (ordered.length === 0) return <EmptyState title="لا توجد ملاحظات" compact />;

  return (
    <ul className={cn("flex flex-col gap-3", className)}>
      {ordered.map((note) => (
        <li
          key={note.id}
          className={cn(
            "flex gap-3 rounded-card border p-3",
            note.pinned ? "border-info-border bg-info-subtle/30" : "border-border",
          )}
        >
          <Avatar className="size-7 shrink-0">
            <AvatarFallback>{initials(note.author.name)}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-2 text-2xs text-muted-foreground">
              <span className="font-medium text-foreground">{note.author.name}</span>
              <time dateTime={note.createdAt}>{formatRelativeTime(note.createdAt, locale)}</time>
              {note.pinned && <Pin className="size-3 text-info" />}
            </div>
            <p className="prose-ar whitespace-pre-line text-sm text-foreground/90">{note.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
