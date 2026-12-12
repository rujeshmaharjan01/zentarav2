import { prisma } from "@/lib/prisma";
import { PackageCard } from "@/components/package-card";
import { DestinationCard } from "@/components/destination/destination-card";
import { Stars } from "@/components/ui/stars";
import Link from "next/link";
import {
  Users,
  Clock,
  Award,
  Headphones,
  ArrowRight,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OrganizationJsonLd } from "@/components/json-ld";
import Image from "next/image";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Zentara Travels - Nepal Tours & Trekking",
  description:
    "Expert-guided treks and tours in Nepal. Everest Base Camp, Annapurna Circuit, Chitwan Safari. Book your Himalayan adventure.",
  openGraph: {
    title: "Zentara Travels - Nepal Tours & Trekking",
    description:
      "Expert-guided treks and tours in Nepal. Everest Base Camp, Annapurna Circuit, Chitwan Safari.",
  },
};

const popularJourneys = [
  { label: "Everest Base Camp", href: "/packages?q=Everest%20Base%20Camp" },
  { label: "Annapurna Circuit", href: "/packages?q=Annapurna%20Circuit" },
  { label: "Chitwan Safari", href: "/packages?q=Chitwan%20Safari" },
  { label: "Langtang Valley", href: "/packages?q=Langtang%20Valley" },
  { label: "Poon Hill", href: "/packages?q=Poon%20Hill" },
];

export default async function HomePage() {
  let bestSelling: Awaited<
    ReturnType<
      typeof prisma.package.findMany<{
        include: { destinationRel: { select: { name: true } } };
      }>
    >
  > = [];
  let tours: Awaited<
    ReturnType<
      typeof prisma.package.findMany<{
        include: { destinationRel: { select: { name: true } } };
      }>
    >
  > = [];
  let destinations: (Awaited<
    ReturnType<typeof prisma.destination.findMany>
  >[number] & { _count: { packages: number } })[] = [];
  let reviews: Awaited<
    ReturnType<
      typeof prisma.review.findMany<{
        include: {
          user: { select: { name: true } };
          package: { select: { title: true } };
        };
      }>
    >
  > = [];
  try {
    [bestSelling, tours, destinations, reviews] = await Promise.all([
      prisma.package.findMany({
        where: { available: true, category: "trek" },
        orderBy: { reviewCount: "desc" },
        take: 4,
        include: { destinationRel: { select: { name: true } } },
      }),
      prisma.package.findMany({
        where: { available: true, category: "tour" },
        orderBy: { createdAt: "desc" },
        take: 4,
        include: { destinationRel: { select: { name: true } } },
      }),
      prisma.destination.findMany({
        where: { featured: true },
        orderBy: { order: "asc" },
        take: 3,
        include: {
          _count: { select: { packages: { where: { available: true } } } },
        },
      }),
      prisma.review.findMany({
        take: 4,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true } },
          package: { select: { title: true } },
        },
      }),
    ]);
  } catch (e) {
    // ponytail: Vercel builds without DB access render empty; runtime outages must surface.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e;
  }

  return (
    <div className="flex flex-col">
      <OrganizationJsonLd />

      {/* Hero */}
      <section
        aria-labelledby="hero-heading"
        className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden bg-neutral-950"
      >
        <Image
          src="https://images.pexels.com/videos/35850446/pexels-photo-35850446.jpeg?auto=compress&w=1600&h=900&dpr=1"
          alt="Himalayan peak glowing at sunset"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <video
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          poster="https://images.pexels.com/videos/35850446/pexels-photo-35850446.jpeg?auto=compress&w=600&h=400&dpr=1"
          className="absolute inset-0 hidden h-full w-full object-cover md:block"
        >
          <source
            src="https://videos.pexels.com/video-files/35850446/15202819_1920_1080_30fps.mp4"
            type="video/mp4"
          />
        </video>

        <div className="absolute inset-0 bg-linear-to-r from-black/85 via-black/50 to-black/20" />
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-black/45" />

        <div className="relative z-10 flex flex-1 items-center">
          <div className="container mx-auto px-4 py-16 sm:px-6 md:py-24">
            <div className="max-w-3xl">
              <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em] text-white/70 sm:text-sm">
                <span className="h-px w-8 bg-white/50" aria-hidden="true" />
                Nepal
              </p>

              <h1
                id="hero-heading"
                className="mt-6 text-balance text-5xl font-semibold leading-[0.95] tracking-tight text-white sm:text-6xl md:text-7xl xl:text-8xl [text-shadow:_0_2px_24px_rgb(0_0_0_/_35%)]"
              >
                Find your inner journey.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg md:text-xl">
                Expert-guided treks and private tours across the Himalayas —
                planned by the people who call these mountains home.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/packages"
                  className={buttonVariants({
                    size: "lg",
                    className:
                      "group h-12  px-7 text-base text-black font-extrabold",
                  })}
                >
                  Explore journeys
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/contact"
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className:
                      "h-12 border-white/30 bg-white/5 px-7 text-base text-white backdrop-blur-md hover:bg-white/15 hover:text-white",
                  })}
                >
                  Plan with a local
                </Link>
              </div>

              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/65">
                {[
                  "Govt-registered local agency",
                  "Certified mountain guides",
                  "24/7 on-trip support",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check
                      className="h-4 w-4 text-white/45"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/10 bg-black/25 backdrop-blur-md">
          <div className="container mx-auto flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/45">
              Popular right now
            </p>
            <nav
              aria-label="Popular journeys"
              className="flex flex-wrap gap-x-5 gap-y-2"
            >
              {popularJourneys.map((journey) => (
                <Link
                  key={journey.label}
                  href={journey.href}
                  className="group inline-flex items-center gap-1.5 text-sm text-white/75 transition-colors hover:text-white"
                >
                  {journey.label}
                  <ArrowUpRight className="h-3.5 w-3.5 text-white/40 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      {/* Destinations */}
      {destinations.length > 0 && (
        <section
          aria-labelledby="destinations-heading"
          className="py-16 md:py-24 bg-muted/50"
        >
          <div className="container mx-auto px-4">
            <div className="mb-8 space-y-2">
              <h2
                id="destinations-heading"
                className="text-3xl md:text-4xl font-bold"
              >
                Popular Destinations
              </h2>
              <p className="text-muted-foreground">
                Explore the breathtaking landscapes and rich cultures of Asia
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {destinations.map((dest) => (
                <DestinationCard
                  key={dest.id}
                  slug={dest.slug}
                  name={dest.name}
                  description={dest.description}
                  image={dest.image}
                  featured={dest.featured}
                  packageCount={dest._count.packages}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best Selling Treks */}
      {bestSelling.length > 0 && (
        <section
          aria-labelledby="best-selling-heading"
          className="py-16 md:py-24"
        >
          <div className="container mx-auto px-4">
            <div className="mb-8 space-y-2">
              <h2
                id="best-selling-heading"
                className="text-3xl md:text-4xl font-bold"
              >
                Our Best Selling Treks
              </h2>
              <p className="text-muted-foreground">
                Not sure what to choose? Let us introduce our most popular
                adventure treks
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              {bestSelling.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  id={pkg.id}
                  title={pkg.title}
                  destination={pkg.destinationRel?.name ?? ""}
                  duration={pkg.duration}
                  imageUrl={pkg.imageUrl}
                  category={pkg.category}
                  tag={pkg.tag}
                  rating={pkg.rating}
                  reviewCount={pkg.reviewCount}
                  highlights={(pkg.highlights as string[]) ?? []}
                />
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link
                href="/packages"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                View All Treks
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Tours */}
      {tours.length > 0 && (
        <section
          aria-labelledby="tours-heading"
          className="py-16 md:py-24 bg-muted/50"
        >
          <div className="container mx-auto px-4">
            <div className="mb-8 space-y-2">
              <h2 id="tours-heading" className="text-3xl md:text-4xl font-bold">
                Tours
              </h2>
              <p className="text-muted-foreground">
                Exclusive 1 day and multi-day tours
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              {tours.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  id={pkg.id}
                  title={pkg.title}
                  destination={pkg.destinationRel?.name ?? ""}
                  duration={pkg.duration}
                  imageUrl={pkg.imageUrl}
                  category={pkg.category}
                  tag={pkg.tag}
                  rating={pkg.rating}
                  reviewCount={pkg.reviewCount}
                  highlights={(pkg.highlights as string[]) ?? []}
                />
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link
                href="/packages?category=tour"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                View All Tours
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section aria-labelledby="why-heading" className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="mb-8 space-y-2">
            <h2 id="why-heading" className="text-3xl md:text-4xl font-bold">
              Why Choose Us
            </h2>
            <p className="text-muted-foreground">
              We make your Himalayan adventure seamless from start to finish
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-lg border bg-card p-6 space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold">Expert Local Guides</h3>
              <p className="text-sm text-muted-foreground">
                Certified guides who know every trail and cultural story
              </p>
            </div>
            <div className="rounded-lg border bg-card p-6 space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Clock className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold">Flexible Booking</h3>
              <p className="text-sm text-muted-foreground">
                Free cancellation up to 30 days before your trip
              </p>
            </div>
            <div className="rounded-lg border bg-card p-6 space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Headphones className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold">24/7 Support</h3>
              <p className="text-sm text-muted-foreground">
                Local support team available around the clock during your trip
              </p>
            </div>
            <div className="rounded-lg border bg-card p-6 space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Award className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold">Tailor-made trips</h3>
              <p className="text-sm text-muted-foreground">
                Every itinerary is adjusted to your dates, pace, and budget
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section
          aria-labelledby="reviews-heading"
          className="py-16 md:py-24 bg-muted/50"
        >
          <div className="container mx-auto px-4">
            <div className="mb-8 space-y-2">
              <h2
                id="reviews-heading"
                className="text-3xl md:text-4xl font-bold"
              >
                What Travelers Say
              </h2>
              <p className="text-muted-foreground">
                Real experiences from real adventurers
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="rounded-lg border-l-4 border-primary bg-card p-5 space-y-3"
                >
                  <Stars rating={review.rating} />
                  <p className="text-sm text-muted-foreground line-clamp-4 italic">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                  <div className="pt-2 border-t flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-medium">
                      {(review.user?.name ?? "T").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {review.user?.name ?? "Traveler"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {review.package?.title}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section
        aria-labelledby="cta-heading"
        className="py-16 md:py-24 bg-primary text-primary-foreground"
      >
        <div className="container mx-auto px-4 text-center space-y-6">
          <h2 id="cta-heading" className="text-3xl md:text-4xl font-bold">
            Ready to Start Your Journey?
          </h2>
          <p className="opacity-80 max-w-xl mx-auto">
            Join thousands of happy travelers who have discovered their dream
            destinations with us.
          </p>
          <Link
            href="/packages"
            className={buttonVariants({ size: "lg", variant: "secondary" })}
          >
            Explore Destinations
          </Link>
        </div>
      </section>
    </div>
  );
}
