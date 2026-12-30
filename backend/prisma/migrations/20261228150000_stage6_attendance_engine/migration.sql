-- ==============================================================================
-- QR Attend - Stage 6: Attendance Processing Engine Columns & Indexes
-- ==============================================================================

ALTER TABLE "attendance_records"
  ADD COLUMN IF NOT EXISTS "classId" UUID,
  ADD COLUMN IF NOT EXISTS "batchId" UUID,
  ADD COLUMN IF NOT EXISTS "workedMinutes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "overtimeMinutes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "breakMinutes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "lateMinutes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "isMissingCheckOut" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "attendance_records_organizationId_classId_batchId_attendanceDate_idx"
  ON "attendance_records"("organizationId", "classId", "batchId", "attendanceDate");

ALTER TABLE "attendance_records"
  ADD CONSTRAINT "attendance_records_classId_fkey"
  FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "attendance_records"
  ADD CONSTRAINT "attendance_records_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
