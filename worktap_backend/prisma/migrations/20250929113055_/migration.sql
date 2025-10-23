/*
  Warnings:

  - You are about to drop the column `mutedUntil` on the `ChatMember` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."ChatMember" DROP COLUMN "mutedUntil";
