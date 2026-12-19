# Project rules
- Dashboard summaries use a read-only security-invoker SQL aggregate scoped to the signed-in user, rather than summing capped list responses, to keep totals complete and private.
