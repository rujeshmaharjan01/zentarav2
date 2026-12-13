"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import type { ChatMessageDto, ChatThreadDto } from "@/lib/chat";
import { formatChatTime } from "@/lib/chat";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function formatDay(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return formatChatTime(value);
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function ChatInbox() {
  const [threads, setThreads] = useState<ChatThreadDto[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/chat", { cache: "no-store" });
      if (!res.ok) return;
      const data: ChatThreadDto[] = await res.json();
      setThreads(data);
    } catch {
      // Keep the current list on a transient network error.
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(loadThreads, 0);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") loadThreads();
    }, 5000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [loadThreads]);

  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/admin/chat/${selectedId}`, { cache: "no-store" });
        if (!res.ok) return;
        const data: { messages: ChatMessageDto[] } = await res.json();
        if (!cancelled) setMessages(data.messages);
      } catch {
        // Keep the current messages on a transient network error.
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    }

    load();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [selectedId]);

  useEffect(() => {
    const list = listRef.current;
    if (selectedId && list) list.scrollTop = list.scrollHeight;
  }, [messages, selectedId]);

  function selectThread(id: string) {
    setSelectedId(id);
    setMessages([]);
    setLoadingMessages(true);
    setText("");
  }

  async function handleSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !selectedId || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/admin/chat/${selectedId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error("Failed to send");
      const message: ChatMessageDto = await res.json();
      setMessages((prev) => [...prev, message]);
      setText("");
      loadThreads();
    } catch {
      toast.error("Could not send your reply. Please try again.");
    } finally {
      setSending(false);
    }
  }

  const selectedThread = threads.find((thread) => thread.id === selectedId) ?? null;

  return (
    <div className="flex h-[calc(100dvh-11rem)] min-h-[520px] flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Chat</h1>
        <p className="text-muted-foreground">Reply to messages from customers.</p>
      </div>

      <Card className="min-h-0 flex-1 py-0">
        <div className="grid h-full min-h-0 md:grid-cols-[300px_1fr]">
          <div className={cn("flex min-h-0 flex-col border-r", selectedId ? "hidden md:flex" : "flex")}>
            <div className="border-b p-3 text-sm font-medium">Conversations</div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {loadingThreads ? (
                <div className="flex justify-center p-6">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : threads.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">No conversations yet.</div>
              ) : (
                threads.map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => selectThread(thread.id)}
                    className={cn(
                      "flex w-full flex-col gap-1 border-b p-3 text-left transition-colors hover:bg-muted",
                      selectedId === thread.id && "bg-muted"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{thread.name}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{formatDay(thread.lastMessage.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {thread.lastMessage.sender === "admin" ? "You: " : ""}
                        {thread.lastMessage.body}
                      </p>
                      {thread.unread > 0 && (
                        <Badge className="h-5 min-w-5 justify-center px-1 text-[10px]">{thread.unread}</Badge>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className={cn("flex min-h-0 flex-col", selectedId ? "flex" : "hidden md:flex")}>
            {selectedThread ? (
              <>
                <div className="flex items-center gap-2 border-b p-3">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="md:hidden"
                    onClick={() => {
                      setSelectedId(null);
                      setMessages([]);
                    }}
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{selectedThread.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{selectedThread.email}</p>
                  </div>
                </div>

                <div ref={listRef} role="log" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto bg-muted/30 p-4">
                  {loadingMessages ? (
                    <div className="flex h-full items-center justify-center">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                      <MessageCircle className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm text-muted-foreground">No messages in this conversation.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {messages.map((message) => (
                        <div key={message.id} className={cn("flex", message.sender === "admin" ? "justify-end" : "justify-start")}>
                          <div
                            className={cn(
                              "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                              message.sender === "admin"
                                ? "rounded-br-sm bg-primary text-primary-foreground"
                                : "rounded-bl-sm border bg-background"
                            )}
                          >
                            <p className="whitespace-pre-wrap break-words">{message.body}</p>
                            <p className={cn("mt-1 text-[10px]", message.sender === "admin" ? "text-primary-foreground/70" : "text-muted-foreground")}>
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
                    placeholder="Type your reply..."
                    maxLength={2000}
                    disabled={sending}
                    className="h-10"
                    aria-label="Reply"
                  />
                  <Button type="submit" size="icon-lg" disabled={!text.trim() || sending} aria-label="Send reply">
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                <MessageCircle className="h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm font-medium">Select a conversation</p>
                <p className="text-xs text-muted-foreground">Customer messages will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
