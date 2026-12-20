# Security Specification & Payload-First TDD

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`/portfolio`, `/sips`, `/goals`, `/expenses`, `/watchlist`, `/savedPlans`, `/cart`, `/reports`) belongs exclusively to `userId`.
2. Unauthenticated or unverified-email requests (`request.auth == null` or `request.auth.token.email_verified != true`) are denied across all collections.
3. All path variables (`userId`, `itemId`, `sipId`, `goalId`, `expenseId`, `watchId`, `planId`, `cartId`, `reportId`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `size <= 128`).
4. `uid` / `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Strict key allowlisting (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) blocks shadow fields.
6. Every string has explicit `.size()` bounds; every array (`fundNames`) is bounded to `size() >= 1 && size() <= 50` with `fundNames[0] is string`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated read on `/users/uid1/portfolio/item1`** -> `PERMISSION_DENIED`
2. **Unverified email write on `/users/uid1`** (`email_verified: false`) -> `PERMISSION_DENIED`
3. **Cross-user read on `/users/uid2/portfolio/item1` as `uid1`** -> `PERMISSION_DENIED`
4. **Identity spoofing on create `/users/uid1/sips/s1` with `ownerId: "uid2"`** -> `PERMISSION_DENIED`
5. **Shadow field injection (`isAdmin: true`) on `/users/uid1` create** -> `PERMISSION_DENIED`
6. **Shadow field injection on `/users/uid1/goals/g1` update** -> `PERMISSION_DENIED`
7. **ID poisoning (`itemId` = 200-char string or invalid chars `../hack`)** -> `PERMISSION_DENIED`
8. **Oversized string (`fundName` length > 180 chars) in `/users/uid1/portfolio/p1`** -> `PERMISSION_DENIED`
9. **Client-forged `createdAt` timestamp != `request.time`** -> `PERMISSION_DENIED`
10. **Mutating immutable `ownerId` or `createdAt` on update** -> `PERMISSION_DENIED`
11. **Negative `amount` or `invested` (`amount: -500`)** -> `PERMISSION_DENIED`
12. **Unbounded or non-string array in `reports` (`fundNames: []` or `fundNames: [123]`)** -> `PERMISSION_DENIED`
