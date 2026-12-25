-- CreateTable
CREATE TABLE "FlightSeatReservation" (
    "id" TEXT NOT NULL,
    "flightKey" TEXT NOT NULL,
    "seatCode" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "flightBookingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlightSeatReservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FlightSeatReservation_bookingId_idx" ON "FlightSeatReservation"("bookingId");

-- CreateIndex
CREATE INDEX "FlightSeatReservation_flightBookingId_idx" ON "FlightSeatReservation"("flightBookingId");

-- CreateIndex
CREATE UNIQUE INDEX "FlightSeatReservation_flightKey_seatCode_key" ON "FlightSeatReservation"("flightKey", "seatCode");

-- AddForeignKey
ALTER TABLE "FlightSeatReservation" ADD CONSTRAINT "FlightSeatReservation_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlightSeatReservation" ADD CONSTRAINT "FlightSeatReservation_flightBookingId_fkey" FOREIGN KEY ("flightBookingId") REFERENCES "FlightBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Non-destructive backfill of active (non-CANCELLED) flight seats
INSERT INTO "FlightSeatReservation" ("id", "flightKey", "seatCode", "bookingId", "flightBookingId", "createdAt")
SELECT
    md5(fb."id" || ':' || TRIM(UPPER(seat_token))) AS "id",
    UPPER(REGEXP_REPLACE(COALESCE(fb."flightNumber", ''), '[^A-Za-z0-9]', '', 'g'))
        || '|' || UPPER(TRIM(fb."departureLocation"))
        || '|' || UPPER(TRIM(fb."arrivalLocation"))
        || '|' || TO_CHAR(fb."departureTime"::timestamp, 'YYYY-MM-DD') AS "flightKey",
    TRIM(UPPER(seat_token)) AS "seatCode",
    fb."bookingId",
    fb."id" AS "flightBookingId",
    b."createdAt"
FROM "FlightBooking" fb
INNER JOIN "Booking" b ON b."id" = fb."bookingId"
CROSS JOIN LATERAL regexp_split_to_table(COALESCE(fb."seat", ''), ',') AS seat_token
WHERE b."status" <> 'CANCELLED'
  AND TRIM(UPPER(seat_token)) <> ''
ORDER BY b."createdAt" ASC
ON CONFLICT ("flightKey", "seatCode") DO NOTHING;
