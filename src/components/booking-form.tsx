"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Separator } from "@/components/ui/separator";
import { Check, Minus, Plus, CalendarIcon, ChevronLeft, ChevronRight, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";
import { toDayString } from "@/lib/date";

interface BookingFormProps {
  packageId: string;
  packageName?: string;
  packageDestination?: string;
  maxGroupSize?: number;
  embedded?: boolean;
}

const STEPS = ["Trip", "Details", "Review"] as const;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(date);
}

export function BookingForm({
  packageId,
  packageName,
  packageDestination,
  maxGroupSize = 20,
  embedded = false,
}: BookingFormProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [date, setDate] = useState<Date | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [guests, setGuests] = useState(1);
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const contactName = name ?? session?.user?.name ?? "";
  const contactEmail = email ?? session?.user?.email ?? "";
  const emailValid = /^\S+@\S+\.\S+$/.test(contactEmail.trim());
  const detailsValid = contactName.trim().length > 0 && emailValid && phone.trim().length > 0;

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  function nextStep() {
    if (step === 1) {
      if (!date || isPending) return;
      if (!session) {
        const isMobile = window.matchMedia("(max-width: 1023px)").matches;
        router.push(
          `/sign-in?next=${encodeURIComponent(`/packages/${packageId}${isMobile ? "?book=1" : ""}`)}`,
        );
        return;
      }
      setStep(2);
    } else if (step === 2 && detailsValid) {
      setStep(3);
    }
  }

  function prevStep() {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          travelDate: toDayString(date),
          guests,
          name: contactName.trim() || undefined,
          email: contactEmail.trim() || undefined,
          phone: phone.trim() || undefined,
          specialRequests: specialRequests.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create booking");
      }

      toast.success("Request received!", { description: "We'll email your quote within 24 hours." });
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={embedded ? "" : "rounded-xl border bg-card text-card-foreground shadow-sm"}>
      {!embedded && (
        <div className="border-b p-5">
          <p className="text-2xl font-bold">Price on request</p>
          <p className="mt-1 text-sm text-muted-foreground">Tailor-made quote within 24 hours</p>
        </div>
      )}

      <div className={embedded ? "" : "p-5"}>
        {/* Step indicator */}
        <div className="mb-5 flex items-center">
          {STEPS.map((label, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const active = step === n;
            const done = step > n;
            return (
              <div key={label} className="flex min-w-0 flex-1 items-center last:flex-none">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : done
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : n}
                </div>
                <span
                  className={`ml-1.5 text-[11px] font-medium sm:text-xs ${
                    active ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {label}
                </span>
                {n < 3 && (
                  <div className={`mx-2 h-px flex-1 ${done ? "bg-primary/40" : "bg-border"}`} />
                )}
              </div>
            );
          })}
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          {/* Step 1: Trip */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Travel date</Label>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger
                    render={
                      <button
                        type="button"
                        className="flex h-11 w-full items-center justify-between rounded-lg border bg-background px-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    }
                  >
                    <span className={date ? "" : "text-muted-foreground"}>
                      {date ? formatDate(date) : "Choose a date"}
                    </span>
                    <CalendarIcon className="h-4 w-4 opacity-50" />
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(day) => {
                        setDate(day);
                        setCalendarOpen(false);
                      }}
                      disabled={{ before: today }}
                    />
                  </PopoverContent>
                </Popover>
                <p className="text-xs text-muted-foreground">
                  We&apos;ll confirm availability by email.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Guests</Label>
                <div className="flex h-11 items-center rounded-lg border bg-background">
                  <button
                    type="button"
                    onClick={() => setGuests((g) => Math.max(1, g - 1))}
                    className="flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                    disabled={guests <= 1}
                    aria-label="Decrease guests"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="flex-1 text-center text-sm font-medium tabular-nums">
                    {guests} {guests === 1 ? "guest" : "guests"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGuests((g) => Math.min(maxGroupSize, g + 1))}
                    className="flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                    disabled={guests >= maxGroupSize}
                    aria-label="Increase guests"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Up to {maxGroupSize} guests. Need a larger group?{" "}
                  <Link href="/contact" className="underline underline-offset-2 hover:text-foreground">
                    Contact us
                  </Link>
                  .
                </p>
              </div>

              <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                No payment now. We&apos;ll confirm your dates and send a tailored quote within 24
                hours.
              </div>

              <Button
                type="button"
                className="h-11 w-full"
                size="lg"
                disabled={!date || isPending}
                onClick={nextStep}
              >
                {!session && !isPending ? "Sign in to continue" : "Continue"}
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Step 2: Details */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name *</Label>
                <Input
                  id="name"
                  autoComplete="name"
                  value={contactName}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={contactEmail}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
                {contactEmail.length > 0 && !emailValid && (
                  <p className="text-xs text-destructive">Enter a valid email address.</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 234 567 890"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="special">Special requests</Label>
                <Textarea
                  id="special"
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Dietary requirements, accessibility needs, etc."
                />
              </div>

              <div className="flex gap-3">
                <Button type="button" variant="outline" className="h-11 flex-1" onClick={prevStep}>
                  <ChevronLeft className="mr-1 h-4 w-4" /> Back
                </Button>
                <Button
                  type="button"
                  className="h-11 flex-1"
                  disabled={!detailsValid}
                  onClick={nextStep}
                >
                  Continue <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border bg-muted/30 p-4 text-sm">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="font-medium leading-tight">{packageName ?? "Your trip"}</p>
                    {packageDestination && (
                      <p className="text-xs text-muted-foreground">{packageDestination}</p>
                    )}
                  </div>
                </div>
                <Separator className="my-3" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Travel date</p>
                    <p className="font-medium">{date ? formatDate(date) : "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Guests</p>
                    <p className="font-medium">
                      {guests} {guests === 1 ? "guest" : "guests"}
                    </p>
                  </div>
                </div>
                <Separator className="my-3" />
                <div>
                  <p className="text-xs text-muted-foreground">Contact</p>
                  <p className="font-medium">{contactName}</p>
                  <p className="text-xs text-muted-foreground">{contactEmail}</p>
                  <p className="text-xs text-muted-foreground">{phone}</p>
                </div>
                {specialRequests && (
                  <>
                    <Separator className="my-3" />
                    <div>
                      <p className="text-xs text-muted-foreground">Special requests</p>
                      <p className="text-xs">{specialRequests}</p>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-start gap-2 rounded-lg border p-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="text-xs text-muted-foreground">
                  No payment now. We&apos;ll email your tailored quote within 24 hours.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <Checkbox
                  id="terms"
                  checked={agreed}
                  onCheckedChange={(v) => setAgreed(v === true)}
                  className="mt-0.5"
                />
                <Label
                  htmlFor="terms"
                  className="cursor-pointer text-xs leading-tight text-muted-foreground"
                >
                  I agree to the booking terms and cancellation policy
                </Label>
              </div>

              <div className="flex gap-3">
                <Button type="button" variant="outline" className="h-11 flex-1" onClick={prevStep}>
                  <ChevronLeft className="mr-1 h-4 w-4" /> Back
                </Button>
                <Button type="submit" className="h-11 flex-1" disabled={loading || !agreed}>
                  {loading && <Spinner className="mr-2" />}
                  Send request
                </Button>
              </div>
            </div>
          )}
        </form>

        {!embedded && (
          <div className="mt-4 space-y-2">
            {["Satisfied clients", "Personalised guide", "Reply within 24 hours"].map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-muted-foreground">
                <Check className="h-3 w-3 text-primary" />
                {item}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
