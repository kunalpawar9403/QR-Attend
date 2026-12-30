/*
  Warnings:

  - You are about to drop the `tenants` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "attendance_corrections" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "attendance_records" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "audit_logs" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "batches" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "classes" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "departments" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "employees" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "holidays" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "leave_requests" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "locations" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "memberships" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "notifications" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "organizations" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "parents" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "permissions" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "qr_challenges" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "qr_codes" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "role_permissions" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "roles" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "schedules" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "shifts" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "student_parents" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "students" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "subscriptions" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "id" DROP DEFAULT;

-- DropTable
DROP TABLE "tenants";

-- RenameIndex
ALTER INDEX "attendance_records_organizationId_userId_attendanceDate_session" RENAME TO "attendance_records_organizationId_userId_attendanceDate_ses_key";
