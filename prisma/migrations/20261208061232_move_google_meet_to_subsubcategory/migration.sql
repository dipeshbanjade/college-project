-- AlterTable
ALTER TABLE `categories` DROP COLUMN `googleMeetEnabled`;

-- AlterTable
ALTER TABLE `subsubcategories` ADD COLUMN `googleMeetEnabled` BOOLEAN NOT NULL DEFAULT false;
