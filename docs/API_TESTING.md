# JobTrack API Testing Guide

Use the bundled Postman collection at [JobTrack.postman_collection.json](./JobTrack.postman_collection.json) to test all backend endpoints against a running MongoDB Atlas connection.

## Setup

1. Ensure `backend/.env` is configured with a valid `MONGO_URI` and `JWT_SECRET`.
2. Start the backend server:
   ```bash
   cd backend
   npm run dev
   ```
3. Open Postman and import `docs/JobTrack.postman_collection.json`.
4. Postman stores the `jobtrack_token` HttpOnly cookie automatically in its cookie jar after **Register User** or **Login User** succeeds.
5. State-changing requests (`POST`, `PUT`, `DELETE`) include the header `X-Requested-With: JobTrack` to pass the backend's CSRF protection check.

## Manual Verification Checklist

| # | Scenario | Endpoint / Action | Expected Result |
| - | -------- | ----------------- | --------------- |
| 1 | Register user | `POST /api/auth/register` | `201 Created`, HttpOnly cookie set, no password returned |
| 2 | Duplicate email | `POST /api/auth/register` (same email) | `409 Conflict` |
| 3 | Login (valid) | `POST /api/auth/login` | `200 OK`, HttpOnly cookie set |
| 4 | Login (invalid password) | `POST /api/auth/login` | `401 Unauthorized` |
| 5 | Protected route without cookie | `GET /api/applications` | `401 Unauthorized` |
| 6 | Add application | `POST /api/applications` | `201 Created`, saves `applicationId` in collection variable |
| 7 | List applications | `GET /api/applications` | `200 OK`, returns `{ applications, pagination }` |
| 8 | Search by company/role | `GET /api/applications?search=Acme` | `200 OK`, filtered matches only |
| 9 | Filter by status | `GET /api/applications?status=Interview` | `200 OK`, matching status only |
| 10 | Edit application | `PUT /api/applications/:id` | `200 OK`, updated document persisted in MongoDB |
| 11 | Dashboard statistics | `GET /api/applications/stats/dashboard` | `200 OK`, live counts across all 6 statuses + 6-month activity |
| 12 | Upcoming interviews | `GET /api/applications/upcoming-interviews` | `200 OK`, sorted ascending by `interviewDate` |
| 13 | Cross-user isolation | Register User B, request User A's `:id` | `404 Not Found` for GET, PUT, DELETE |
| 14 | Delete application | `DELETE /api/applications/:id` | `200 OK`, document removed |
| 15 | Invalid form payload | `POST /api/applications` with `{}` | `400 Bad Request` with validation error messages |
