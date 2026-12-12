"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerTitle,
  DrawerSwipeHandle,
  DrawerClose,
} from "@/components/ui/drawer";
import { BookingForm } from "@/components/booking-form";
import { Shield, CreditCard, Clock, X } from "lucide-react";

interface MobileBookingDrawerProps {
  packageId: string;
  packageName?: string;
  packageDestination?: string;
  maxGroupSize?: number;
}

export function MobileBookingDrawer({ packageId, packageName, packageDestination, maxGroupSize }: MobileBookingDrawerProps) {
  const searchParams = useSearchParams();
  // Opens again after the sign-in round trip, which redirects back with ?book=1.
  const [open, setOpen] = useState(() => searchParams.get("book") === "1");

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        render={
          <button className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t bg-background/95 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur supports-[backdrop-filter]:bg-background/80" />
        }
      >
        <div className="container mx-auto flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-lg font-bold">Price on request</div>
            <div className="text-xs text-muted-foreground">Tailor-made quote within 24 hours</div>
          </div>
          <span className="inline-flex shrink-0 items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground">
            Enquire
          </span>
        </div>
      </DrawerTrigger>

      <DrawerContent className="h-[100dvh] [--drawer-content-max-height:100dvh]">
        <DrawerSwipeHandle />
        <div className="flex shrink-0 items-start justify-between gap-3 border-b px-5 pb-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Booking request
            </p>
            <DrawerTitle className="truncate text-lg">{packageName ?? "Request this trip"}</DrawerTitle>
            {packageDestination && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{packageDestination}</p>
            )}
          </div>
          <DrawerClose
            aria-label="Close booking form"
            className="-mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" />
          </DrawerClose>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-4">
          <BookingForm
            packageId={packageId}
            packageName={packageName}
            packageDestination={packageDestination}
            maxGroupSize={maxGroupSize}
            embedded
          />
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" />
              Local agency
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5 text-primary" />
              No payment now
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Quote in 24h
            </span>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
