export function canReviewBooking(
  booking: { status: string; travelDate: Date | string },
  now = new Date(),
) {
  if (booking.status !== "completed") return false;

  const travelDate = new Date(booking.travelDate);
  if (Number.isNaN(travelDate.getTime())) return false;

  return travelDate <= now;
}
