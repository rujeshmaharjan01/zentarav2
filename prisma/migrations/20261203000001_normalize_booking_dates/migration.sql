-- Normalize stored booking dates to UTC calendar days.
-- Existing rows hold the instant of local midnight; the app now stores UTC midnight of the trip day.
UPDATE "Booking"
SET "travelDate" = date_trunc('day', "travelDate" AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';

-- Trim float noise from existing money values.
UPDATE "Booking" SET "totalPrice" = round("totalPrice"::numeric, 2)::double precision;
UPDATE "Package" SET "price" = round("price"::numeric, 2)::double precision;
