/*
  Warnings:

  - You are about to drop the `PinnedMessage` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."PinnedMessage" DROP CONSTRAINT "PinnedMessage_chatId_fkey";

-- DropForeignKey
ALTER TABLE "public"."PinnedMessage" DROP CONSTRAINT "PinnedMessage_messageId_fkey";

-- DropTable
DROP TABLE "public"."PinnedMessage";
