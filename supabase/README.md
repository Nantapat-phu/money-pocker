# The database

PostgreSQL on Supabase. Each file in [`migrations`](migrations) is one step, in the order of its name, and all of them together build the database from nothing.

The number in front of a name is the version the live database keeps for that step. Supabase compares the two on every push to `main` and runs the files it does not have yet, so a file that has run is never renamed.

```mermaid
%%{init: {"theme": "neutral"}}%%
erDiagram
  profiles ||--o{ accounts : has
  profiles ||--o{ categories : has
  accounts ||--o{ transactions : "money moves in or out"
  accounts ||--o{ cards : has
  categories |o--o{ transactions : groups
  categories |o--o{ spending_limits : "is limited by"
  subscriptions ||--o{ subscription_members : "is shared with"
  subscriptions |o--o{ transactions : "is paid by"
  installments |o--o{ transactions : "is paid by"
  bills |o--o{ transactions : "is paid by"
  loans |o--o{ transactions : "is lent and paid back by"
  import_batches |o--o{ transactions : "brings in"
```

Every amount that moves is one row in `transactions`. The other tables only say what that money belongs to, so nothing is counted twice.

There are 19 tables for the user's data. The ones not in the picture hold paydays, quick items, days without spending, suggestions that were turned down, forecasts, notifications and feedback. Two more tables belong to the system and can't be reached from the site.

## Who can reach what

- **Every row belongs to one user**, and row level security checks it on every table. The checks are in the database, so they also hold if the site has a bug.
- **A change is all or nothing.** The site sends the whole list of changes to `apply_changes`. If one of them fails, or somebody changed the same row first, none is saved.
- **Pressing twice saves once.** Each save carries its own number, and a number that was used before is not saved again.
- **The schedule has a secret of its own**, and the endpoints it calls refuse anybody without it.

[`tests/db`](../tests/db) runs all of this against a real PostgreSQL, also as a second user who tries to read the first one's rows.
