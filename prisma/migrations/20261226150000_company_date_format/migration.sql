-- Presentation preference only. No accounting dates are rewritten.
CREATE TYPE "CompanyDateFormat" AS ENUM ('MDY', 'DMY', 'ISO');
ALTER TABLE "Company" ADD COLUMN "dateFormat" "CompanyDateFormat" NOT NULL DEFAULT 'MDY';
