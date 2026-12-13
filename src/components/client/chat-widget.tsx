"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import type { ChatMessageDto } from "@/lib/chat";
import { formatChatTime } from "@/lib/chat";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function ChatWidget() {
  const { data: session, isPending } = useSession();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [unread, setUnread] = useState(0);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const displayUnread = session && loadedFor === session.user.id ? unread : 0;

  useEffect(() => {
    if (!session) return;
    const userId = session.user.id;

    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/chat${open ? "?read=1" : ""}`, { cache: "no-store" });
        if (!res.ok) return;
        const data: { messages: ChatMessageDto[]; unread: number } = await res.json();
        if (cancelled) return;
        setMessages(data.messages);
        setUnread(data.unread);
        setLoadedFor(userId);
      } catch {
        // Keep the last loaded messages on a transient network error.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    if (!open) {
      return () => {
        cancelled = true;
      };
    }

    const interval = setInterval(load, 3000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session, open]);

  useEffect(() => {
    const list = listRef.current;
    if (open && list) list.scrollTop = list.scrollHeight;
  }, [messages, open]);

  async function handleSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;

    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error("Failed to send");
      const message: ChatMessageDto = await res.json();
      setMessages((prev) => [...prev, message]);
      setText("");
    } catch {
      toast.error("Could not send your message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            aria-label={displayUnread > 0 ? `Chat with us, ${displayUnread} unread` : "Chat with us"}
            title="Chat with us"
            className="fixed right-4 bottom-24 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-200 hover:scale-105 active:scale-95 lg:bottom-6"
          />
        }
      >
        <MessageCircle className="h-6 w-6" />
        {displayUnread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white ring-2 ring-background">
            {displayUnread > 9 ? "9+" : displayUnread}
          </span>
        )}
      </DialogTrigger>

      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b p-4 pr-12 text-left">
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            Chat with Zentara Travels
          </DialogTitle>
          <DialogDescription>
            {session ? "We usually reply within a few minutes." : "Sign in to start a conversation with our team."}
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : !session ? (
          <div className="space-y-3 p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in so we can keep your conversation and reply to the right person.
            </p>
            <Link href="/sign-in" className={buttonVariants()}>
              Sign in
            </Link>
          </div>
        ) : (
          <>
            <div ref={listRef} role="log" aria-live="polite" className="h-80 overflow-y-auto bg-muted/40 p-4">
              {loading || loadedFor !== session.user.id ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                  <MessageCircle className="h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm font-medium">Start a conversation</p>
                  <p className="text-xs text-muted-foreground">Send us a message and our team will reply here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((message) => (
                    <div key={message.id} className={cn("flex", message.sender === "user" ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                          message.sender === "user"
                            ? "rounded-br-sm bg-primary text-primary-foreground"
                            : "rounded-bl-sm border bg-background"
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{message.body}</p>
                        <p className={cn("mt-1 text-[10px]", message.sender === "user" ? "text-primary-foreground/70" : "text-muted-foreground")}>
                          {formatChatTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleSend} className="flex items-center gap-2 border-t p-3">
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type your message..."
                maxLength={2000}
                disabled={sending}
                className="h-10"
                aria-label="Message"
              />
              <Button type="submit" size="icon-lg" disabled={!text.trim() || sending} aria-label="Send message">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
