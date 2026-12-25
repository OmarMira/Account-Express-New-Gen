-- Accelerate the existing audit-chain tail lookup; preserve every audit row.
CREATE INDEX "AuditLog_hash_idx" ON "AuditLog"("hash");
