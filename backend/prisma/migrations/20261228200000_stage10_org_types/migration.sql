-- ==============================================================================
-- QR Attend - Add COLLEGE and COACHING to OrganizationType enum
-- ==============================================================================

ALTER TYPE "OrganizationType" ADD VALUE IF NOT EXISTS 'COLLEGE';
ALTER TYPE "OrganizationType" ADD VALUE IF NOT EXISTS 'COACHING';
