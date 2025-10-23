/*
  Warnings:

  - You are about to drop the column `duration` on the `Attachment` table. All the data in the column will be lost.
  - You are about to drop the column `fileSize` on the `Attachment` table. All the data in the column will be lost.
  - You are about to drop the column `height` on the `Attachment` table. All the data in the column will be lost.
  - You are about to drop the column `metaJson` on the `Attachment` table. All the data in the column will be lost.
  - You are about to drop the column `width` on the `Attachment` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Attachment" DROP COLUMN "duration",
DROP COLUMN "fileSize",
DROP COLUMN "height",
DROP COLUMN "metaJson",
DROP COLUMN "width";
