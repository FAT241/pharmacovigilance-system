-- Allow ruleChangeLog to record rule title, condition, and scopes updates (where old_active == active)
ALTER TABLE "rule_change_logs" DROP CONSTRAINT IF EXISTS "rule_change_logs_check";
