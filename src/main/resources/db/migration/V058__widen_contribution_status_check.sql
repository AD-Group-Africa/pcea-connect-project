-- The giving domain has six payment states (INITIATED, PENDING, COMPLETED, FAILED,
-- CANCELLED, EXPIRED) but V020's check constraint only allowed three, so every new
-- contribution insert failed with a constraint violation before any payment attempt.
-- Widening the allowed set is additive: no existing row changes and no data is dropped.
ALTER TABLE contributions DROP CONSTRAINT IF EXISTS contributions_status_check;
ALTER TABLE contributions
    ADD CONSTRAINT contributions_status_check
    CHECK (status::text = ANY (ARRAY[
        'INITIATED'::text, 'PENDING'::text, 'COMPLETED'::text,
        'FAILED'::text, 'CANCELLED'::text, 'EXPIRED'::text
    ]));
