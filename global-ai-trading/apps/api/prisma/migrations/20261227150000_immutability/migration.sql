-- Section 29: audit events can never be edited or removed individually.
CREATE OR REPLACE FUNCTION audit_event_immutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditEvent is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_event_no_change
  BEFORE UPDATE OR DELETE ON "AuditEvent"
  FOR EACH ROW EXECUTE FUNCTION audit_event_immutable();

CREATE TRIGGER audit_event_no_truncate
  BEFORE TRUNCATE ON "AuditEvent"
  FOR EACH STATEMENT EXECUTE FUNCTION audit_event_immutable();

-- Section 14: a revoked mandate can never become active again.
CREATE OR REPLACE FUNCTION mandate_no_unrevoke() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'REVOKED' AND NEW.status <> 'REVOKED' THEN
    RAISE EXCEPTION 'A revoked mandate cannot be reactivated';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER mandate_revoked_is_final
  BEFORE UPDATE ON "Mandate"
  FOR EACH ROW EXECUTE FUNCTION mandate_no_unrevoke();

-- Section 18: an order can never change environment or account after creation.
CREATE OR REPLACE FUNCTION order_env_fixed() RETURNS trigger AS $$
BEGIN
  IF NEW.env <> OLD.env OR NEW."accountId" <> OLD."accountId" OR NEW."clientOrderId" <> OLD."clientOrderId" THEN
    RAISE EXCEPTION 'Order environment, account and client id are immutable';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER order_env_is_fixed
  BEFORE UPDATE ON "Order"
  FOR EACH ROW EXECUTE FUNCTION order_env_fixed();
