-- Apply to the existing production database after backing it up.
ALTER TABLE "ApiKey" ADD COLUMN IF NOT EXISTS "lastUsedAt" TIMESTAMP(3);
ALTER TABLE "ApiKey" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "District_stateId_idx" ON "District"("stateId");
CREATE INDEX IF NOT EXISTS "SubDistrict_districtId_idx" ON "SubDistrict"("districtId");
CREATE INDEX IF NOT EXISTS "Village_subDistrictId_idx" ON "Village"("subDistrictId");
CREATE INDEX IF NOT EXISTS "Village_name_idx" ON "Village"("name");
CREATE INDEX IF NOT EXISTS "ApiKey_userId_status_idx" ON "ApiKey"("userId", "status");
CREATE INDEX IF NOT EXISTS "UserStateAccess_stateId_idx" ON "UserStateAccess"("stateId");
CREATE INDEX IF NOT EXISTS "ApiLog_apiKeyId_createdAt_idx" ON "ApiLog"("apiKeyId", "createdAt");
CREATE INDEX IF NOT EXISTS "ApiLog_userId_createdAt_idx" ON "ApiLog"("userId", "createdAt");
CREATE UNIQUE INDEX IF NOT EXISTS "UserStateAccess_userId_stateId_key" ON "UserStateAccess"("userId", "stateId");
