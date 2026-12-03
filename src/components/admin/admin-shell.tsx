"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession, authClient } from "@/lib/auth-client";
import type { ChatThreadDto } from "@/lib/chat";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { LayoutDashboard, Package, CalendarDays, Users, Star, MapPin, MessageCircle } from "lucide-react";
import LogoImage from "@/components/logo";
import { usePathname } from "next/navigation";

const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/packages", label: "Packages", icon: Package },
  { href: "/admin/destinations", label: "Destinations", icon: MapPin },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/chat", label: "Chat", icon: MessageCircle },
];

function AdminSidebarNav({ chatUnread }: { chatUnread: number }) {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader>
        <a href="/" className="flex items-center gap-2 px-2 py-1.5">
          <LogoImage className="h-7 w-7" width={28} height={28} />
          <span className="font-bold text-base">Admin</span>
        </a>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {adminLinks.map((link) => {
            const isActive = pathname === link.href || (link.href !== "/admin" && pathname.startsWith(link.href));
            return (
              <SidebarMenuItem key={link.href}>
                <SidebarMenuButton isActive={isActive} render={<a href={link.href} />}>
                  <link.icon className="h-4 w-4" />
                  <span>{link.label}</span>
                  {link.href === "/admin/chat" && chatUnread > 0 && (
                    <Badge className="ml-auto h-5 min-w-5 justify-center px-1 text-[10px]">{chatUnread}</Badge>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}

function AdminTopbar({ role }: { role: string }) {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background px-4 lg:px-6">
      <SidebarTrigger className="lg:hidden" />

      <div className="flex-1" />

      {session && (
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-xs capitalize">{role}</Badge>
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarImage src={session.user?.image || ""} alt={session.user?.name || ""} />
                <AvatarFallback>{session.user?.name?.charAt(0) || "U"}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end">
              <div className="flex flex-col space-y-1 p-2">
                <p className="text-sm font-medium">{session.user?.name}</p>
                <p className="text-xs text-muted-foreground">{session.user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<a href="/" />}>Back to Site</DropdownMenuItem>
              <DropdownMenuItem render={<a href="/dashboard" />}>My Bookings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => authClient.signOut()}>Sign Out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </header>
  );
}

export default function AdminShell({ children, role }: { children: React.ReactNode; role: string }) {
  const [chatUnread, setChatUnread] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/chat", { cache: "no-store" });
        if (!res.ok) return;
        const data: ChatThreadDto[] = await res.json();
        if (active) setChatUnread(data.reduce((sum, thread) => sum + thread.unread, 0));
      } catch {
        // Keep the last known count on a transient network error.
      }
    }

    const initial = setTimeout(load, 0);
    const interval = setInterval(load, 15000);
    return () => {
      active = false;
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, []);

  return (
    <SidebarProvider>
      <AdminSidebarNav chatUnread={chatUnread} />
      <SidebarInset>
        <AdminTopbar role={role} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
