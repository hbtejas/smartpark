-- Partial unique indexes: prevent duplicate ACTIVE sessions per vehicle and per slot at the DB level.
CREATE UNIQUE INDEX IF NOT EXISTS "parking_session_one_active_per_vehicle"
  ON "ParkingSession"("vehicleId") WHERE "status" = 'ACTIVE';

CREATE UNIQUE INDEX IF NOT EXISTS "parking_session_one_active_per_slot"
  ON "ParkingSession"("slotId") WHERE "status" = 'ACTIVE';
