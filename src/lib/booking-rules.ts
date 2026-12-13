import { z } from "zod";

const OptionalText = (max: number) =>
  z.union([z.string().trim().max(max), z.literal("")]).optional();

export const BookingSchema = z.object({
  packageId: z.string().min(1).max(100),
  travelDate: z.string().min(1),
  guests: z.coerce.number().int().positive().max(1000),
  name: OptionalText(100),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).optional(),
  phone: OptionalText(30),
  specialRequests: OptionalText(2000),
});

export function bookingRequestError(
  input: { travelDate: Date; guests: number },
  pkg: { available: boolean; maxGroupSize: number },
  now = new Date(),
) {
  if (!pkg.available) return "This trip is not currently available.";
  if (input.guests > pkg.maxGroupSize) {
    return `This trip accepts up to ${pkg.maxGroupSize} guests. Contact us for a larger group.`;
  }

  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  if (input.travelDate < today) return "Choose a future travel date.";

  return null;
}
