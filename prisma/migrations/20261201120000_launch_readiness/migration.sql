-- AlterTable
ALTER TABLE "WaitlistEntry" ADD COLUMN "unsubscribedAt" TIMESTAMP(3),
ADD COLUMN "launchEmailSentAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "SprintEnrollment" ADD COLUMN "reminderSentAt" TIMESTAMP(3);
