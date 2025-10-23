/*
  Warnings:

  - You are about to drop the column `displayName` on the `Contact` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `Contact` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Contact" DROP COLUMN "displayName",
DROP COLUMN "phone";
