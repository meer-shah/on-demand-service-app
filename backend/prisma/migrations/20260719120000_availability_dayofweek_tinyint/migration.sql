-- AlterTable: dayOfWeek stores 0–6, so TINYINT is the right width.
ALTER TABLE `provider_availability` MODIFY `dayOfWeek` TINYINT NOT NULL;
