# Security Spec — Royal Invite Studio (Sk_Maaz)

## 1. Data Invariants
1. **User Profiles (`/users/{userId}`)**: Strictly isolated to the verified Google owner (`uid == userId && email == request.auth.token.email`) or verified admin (`smaiagent243@gmail.com`). No self-assigned role fields allowed.
2. **Customer Orders (`/orders/{orderId}`)**:
   - Creation requires verified Google Auth, `ownerUid == request.auth.uid`, `ownerEmail == request.auth.token.email`, `status == 'pending'`, `tokenStatus == 'pending'`, and no pre-injected `guestUrl`/`editUrl`/`slug`.
   - Reads/lists restricted to `resource.data.ownerUid == request.auth.uid` or verified admin (`smaiagent243@gmail.com`).
   - Updates restricted strictly to verified admin (`smaiagent243@gmail.com`) via explicit `affectedKeys().hasOnly(...)` allowlist, protecting immutable fields (`ownerUid`, `ownerEmail`, `receipt`, `amountInr`, `createdAt`).
3. **Customer Inbox (`/users/{userId}/notifications/{notificationId}`)**:
   - Customers can read/list only their own notifications, create only `type == 'order_received'` without links, and update only the `read` boolean.
   - Only verified admin (`smaiagent243@gmail.com`) can send `payment_confirmed` or `payment_rejected` notifications containing generated links.
4. **Uploaded Media (Express Backend)**:
   - Payment screenshots, custom backgrounds, and private custom audio are stored under `data/uploads/<bucket>/` with random hex filenames, strict MIME/extension allowlists, size limits (5MB images, 10MB audio), and `path.resolve` boundary checks.
   - Payment screenshots are served only after verifying a valid Firebase ID token belonging to either the submitting customer or `smaiagent243@gmail.com` (or existing admin bearer session).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Self-create order with `status: "paid"` → `PERMISSION_DENIED`
2. Self-create order with `tokenStatus: "consumed"` → `PERMISSION_DENIED`
3. Create order with spoofed `ownerUid` matching another user → `PERMISSION_DENIED`
4. Create order with injected `guestUrl` before admin approval → `PERMISSION_DENIED`
5. Shadow field (`isVerified: true`) on user profile or order → `PERMISSION_DENIED`
6. Customer attempting `update` on own order to flip `status: "paid"` → `PERMISSION_DENIED`
7. Admin email spoof with `email_verified: false` → `PERMISSION_DENIED`
8. Unauthenticated `list` on `/orders` → `PERMISSION_DENIED`
9. Customer `list` on `/orders` without matching `ownerUid` → `PERMISSION_DENIED`
10. Customer creating `payment_confirmed` notification in own inbox → `PERMISSION_DENIED`
11. Document ID poisoning (`../evil` or 200-char string) → `PERMISSION_DENIED`
12. Invalid `amountInr: 0` or `utrNumber: "123"` → `PERMISSION_DENIED`
