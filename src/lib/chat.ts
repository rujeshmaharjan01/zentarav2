export type ChatSender = "user" | "admin";

export interface ChatMessageDto {
  id: string;
  sender: ChatSender;
  body: string;
  createdAt: string;
}

export interface ChatThreadDto {
  id: string;
  name: string;
  email: string;
  image: string | null;
  unread: number;
  lastMessage: ChatMessageDto;
}

export function formatChatTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
