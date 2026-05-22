# Firestore Security Specification

This document outlines the data integrity requirements, security invariants, and test payload criteria ("The Dirty Dozen") for Aura Bangladesh's marketplace Firestore instance.

## 1. Data Invariants

*   **Users Collection (`/users/{userId}`)**:
    *   Only the authenticated owner of the UID can view and create/update their profile.
    *   An exceptions gate allows the Platform Administrator (`siyamrahman1268@gmail.com`) to read or update user roles globally.
    *   Field `uid` in the user profile must match the path variable `{userId}` and the actual authenticated `request.auth.uid`.

*   **Orders Collection (`/orders/{orderId}`)**:
    *   A buyer can list/read only their own orders.
    *   Admins can view all orders for shipping operations.
    *   Orders are immutable once placed (no updates allowed by ordinary customers).

*   **Products Collection (`/products/{productId}`)**:
    *   Anyone (authenticated or guest/unauthenticated) can read/list products.
    *   Only Platform Admins (`siyamrahman1268@gmail.com`) can create, update, or delete products.

*   **Reviews Collection (`/reviews/{reviewId}`)**:
    *   Anyone can read product reviews.
    *   Only authenticated users can submit a review, and the `userId` in the payload must match `request.auth.uid`.

*   **Seller Announcements (`/seller_announcements/{announcementId}`)**:
    *   Anyone can read announcements.
    *   Only Platform Admins can publish or delete announcements.

---

## 2. Invariants & "Dirty Dozen" Attack Payloads

We design 12 hostile payloads to ensure that they are blocked by our Firestore Security rules.

### Playloads 1 - 3: Identity & Profile Hijacking
*   **Payload 1**: Attacker attempts to write a user profile with an ID other than their authenticated UID:
    ```json
    { "uid": "victim_uid_123", "name": "Attacker Hijacker", "email": "evil@attacker.com" }
    ```
    *Result*: `PERMISSION_DENIED`

*   **Payload 2**: Attacker attempts to self-appoint an administrative role:
    ```json
    { "uid": "attacker_uid", "name": "Attacker", "email": "attacker@gmail.com", "role": "SuperAdmin" }
    ```
    *Result*: `PERMISSION_DENIED` (only `siyamrahman1268@gmail.com` can set or modify roles, or roles default to Customer).

*   **Payload 3**: Unauthenticated user attempts to read private customer records:
    ```javascript
    get("/users/victim_user_id") // with auth = null
    ```
    *Result*: `PERMISSION_DENIED`

### Payloads 4 - 6: Order Spoofing & Tampering
*   **Payload 4**: Buyer attempts to change the status of an already placed order from "Placed" to "Delivered":
    ```json
    { "id": "AM-123456", "status": "Delivered" }
    ```
    *Result*: `PERMISSION_DENIED` (orders are immutable to ordinary users).

*   **Payload 5**: Attacker attempts to place an order under someone else's UID:
    ```json
    { "id": "AM-999999", "userId": "victim_user_uid", "items": [{"productId": "fs-1", "quantity": 1}], "payableAmount": 3200 }
    ```
    *Result*: `PERMISSION_DENIED`

*   **Payload 6**: Attacker attempts to list another user's order history:
    ```javascript
    query("/orders").where("userId", "==", "victim_user_uid") // Authenticated as attacker_uid
    ```
    *Result*: `PERMISSION_DENIED`

### Payloads 7 - 9: Inventory CRUD Poisoning
*   **Payload 7**: Non-admin attempts to insert a custom fake product:
    ```json
    { "id": "fake-prod", "title": "Fraudulent Free Saree", "price": 0, "image": "fake.jpg", "category": "beauty" }
    ```
    *Result*: `PERMISSION_DENIED`

*   **Payload 8**: Non-admin attempts to change a product's price to ৳1:
    ```json
    { "price": 1 }
    ```
    *Result*: `PERMISSION_DENIED`

*   **Payload 9**: Non-admin attempts to delete an active store product:
    ```javascript
    delete("/products/fs-1")
    ```
    *Result*: `PERMISSION_DENIED`

### Payloads 10 - 12: Review & Announcement Spam
*   **Payload 10**: Attacker submits a product review with another user's name or UID:
    ```json
    { "id": "rev-999", "productId": "fs-1", "userId": "victim_uid", "userName": "Victim", "rating": 5, "comment": "Nice!", "timestamp": "2026-05-22T23:00:00Z" }
    ```
    *Result*: `PERMISSION_DENIED`

*   **Payload 11**: Attacker attempts to write a product review rating of 10 stars (boundaries bypassed):
    ```json
    { "id": "rev-111", "productId": "fs-1", "userId": "attacker_uid", "rating": 10, "comment": "Too good", "timestamp": "2026-05-22T23:00:00Z" }
    ```
    *Result*: `PERMISSION_DENIED` (rating limits 1 to 5).

*   **Payload 12**: Non-admin attempts to publish an official-looking system-wide broadcast:
    ```json
    { "id": "ann-1", "title": "Platform Compromise Notice", "content": "Fake content", "date": "2026-05-22" }
    ```
    *Result*: `PERMISSION_DENIED`
