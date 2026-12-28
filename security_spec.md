# SomMarket Firestore Security Specification

## 1. Data Invariants
1. **Strict RBAC**: Only an authenticated user listed in `/admins/{uid}` or with verified runtime bootstrap email (`saacidgamer7@gmail.com`, `email_verified == true`) may administer products, categories, store settings, customer records, or order fulfillment states.
2. **No Privilege Escalation**: Newly registered users creating `/users/{userId}` can ONLY set `role: "customer"` and cannot alter `role` or `uid` on update.
3. **PII Isolation**: `/users/{userId}` and `/orders/{orderId}` contain emails, phone numbers, and shipping addresses; `get` and `list` are strictly limited to the record owner (`resource.data.userId == request.auth.uid` / `userId == request.auth.uid`) or `isAdmin()`.
4. **Public Catalog Integrity**: `/categories`, `/products`, and `/storeSettings` are publicly readable for browsing, but writable only by `isAdmin()` (with a narrowly constrained customer checkout action allowing atomic stock decrement + salesCount increment only).
5. **Terminal Order States**: Once an order reaches `Delivered` or `Cancelled`, non-admin users cannot modify it. Customers may only cancel their own order while it is `Pending`.
6. **Temporal & Schema Integrity**: Every create/update validates strict keys (`hasAll` + `hasOnly` / `affectedKeys().hasOnly`), exact types, string/list size bounds, ID regex `^[a-zA-Z0-9_\-]+$`, and server timestamps (`request.time`).

## 2. Dirty Dozen Adversarial Payloads
1. **Self-Assigned Admin**: Customer writes `{ role: "admin", ... }` to `/users/cust1`. -> `PERMISSION_DENIED`.
2. **Spoofed Admin Email**: Unverified user with `email: "saacidgamer7@gmail.com"`, `email_verified: false` deletes `/products/p1`. -> `PERMISSION_DENIED`.
3. **Cross-User Profile Read**: Customer `cust1` reads `/users/cust2`. -> `PERMISSION_DENIED`.
4. **Blanket Order List Scraping**: Customer `cust1` runs `list /orders` without `where('userId', '==', 'cust1')`. -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field**: Customer creates order with extra `{ isApproved: true }`. -> `PERMISSION_DENIED`.
6. **Negative Price Tampering**: Customer updates product `{ price: -50 }` during checkout. -> `PERMISSION_DENIED`.
7. **Forged Order Owner**: Customer `cust1` creates order with `userId: "cust2"`. -> `PERMISSION_DENIED`.
8. **State Shortcutting**: Customer updates order from `Pending` directly to `Delivered`. -> `PERMISSION_DENIED`.
9. **Post-Delivery Edit**: Customer attempts to cancel a `Delivered` order. -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Attacker writes document `/products/<150-char-invalid-id!@#>`. -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Customer creates order with client timestamp from year 2020 instead of `request.time`. -> `PERMISSION_DENIED`.
12. **Unbounded List Exhaustion**: Customer creates order with 50 items (> 30 max). -> `PERMISSION_DENIED`.
