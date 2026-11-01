# API Documentation

Base URL: `http://localhost:<PORT>`

**Auth**: Protected routes need a JWT, sent either as cookie `token` (set automatically on login/register) or header `Authorization: Bearer <token>`.
**Roles**: `userRole` is one of `user` (learner), `teacher`, `sup` (super admin). Routes marked "sup only" require `userRole = sup`.

---

## 1. Setting Table (App setup, auth, categories/grades/subjects)

| Method | Endpoint | Auth | Action | Data to Send |
|---|---|---|---|---|
| GET | `/test` | No | Health check, confirms server is running | — |
| GET | `/api/` | No | Get active sector/category list for the landing page | — |
| POST | `/api/register` | No | Register a new user and log them in (sets JWT cookie) | Body: `fullname`, `username`, `password`, `confirmPassword`, `userRole`, `loginStep`, `catId` |
| POST | `/api/login` | No | Log in and receive JWT (cookie + token in response) | Body: `username`, `password` |
| POST | `/api/logout` | Yes | Log out (clears JWT cookie) | — |
| POST | `/api/change-password` | Yes | Change the logged-in user's password | Body: `oldPassword`, `newPassword` |
| GET | `/api/admin/categories` | Yes | List categories (paginated, searchable) | Query: `page`, `limit`, `search` |
| POST | `/api/admin/save-category` | sup only | Create a category | Body: `name`, `description` |
| PATCH | `/api/admin/categories/:id` | sup only | Update a category | Params: `id`. Body: `name` and/or `description` |
| DELETE | `/api/admin/categories/:id` | sup only | Soft-delete a category | Params: `id` |
| GET | `/api/admin/subcategories` | Yes | List subcategories (grades), paginated, searchable | Query: `page`, `limit`, `search` |
| POST | `/api/admin/save-subcategory` | sup only | Create a subcategory (grade) under a category | Body: `name`, `description`, `categoryId` |
| PATCH | `/api/admin/subcategories/:id` | sup only | Update a subcategory | Params: `id`. Body: any of `name`, `description`, `categoryId` |
| DELETE | `/api/admin/subcategories/:id` | sup only | Soft-delete a subcategory | Params: `id` |
| GET | `/api/admin/subsubcategories` | Yes | List sub-subcategories (subjects), paginated, searchable | Query: `page`, `limit`, `search` |
| POST | `/api/admin/save-subsubcategory` | sup only | Create a sub-subcategory (subject) under a category + subcategory | Body: `name`, `description`, `categoryId`, `subCategoryId` |
| PATCH | `/api/admin/subsubcategories/:id` | sup only | Update a sub-subcategory | Params: `id`. Body: any of `name`, `description`, `categoryId`, `subCategoryId` |
| DELETE | `/api/admin/subsubcategories/:id` | sup only | Soft-delete a sub-subcategory | Params: `id` |

---

## 2. Super Admin Table (User management & teacher assignment)

| Method | Endpoint | Auth | Action | Data to Send |
|---|---|---|---|---|
| GET | `/api/users` | Yes | Placeholder user list endpoint (not implemented yet) | — |
| GET | `/api/fetch-user-by-role/:role` | Yes | List users filtered by role, with search & pagination | Params: `role` (e.g. `user`, `teacher`). Query: `search`, `page`, `limit`, `havePagination` (`true`/`false`) |
| POST | `/api/create-user-from-admin` | Yes | Admin creates a user/teacher account directly | Body: `fullname`, `username`, `password`, `confirmPassword`, `catId`, `userRole` |
| GET | `/api/edit-user/:userId` | Yes | Get a single user's details for editing | Params: `userId` |
| PATCH | `/api/update-user/:userId` | Yes | Update a user's profile fields | Params: `userId`. Body (any of): `fullname`, `phoneNo`, `profilePic`, `catId`, `subcatId`, `subsubCatId` |
| DELETE | `/api/delete-user/:userId` | Yes | Soft-delete a user (`isDeleted: true`, `isActive: false`) | Params: `userId` |
| GET | `/api/superadmin/fetch-grade-subject/:catId` | Yes | Get all grades (subcategories) and their subjects (sub-subcategories) under a category | Params: `catId` |
| POST | `/api/superadmin/assign-teacher-in-grade-subject` | Yes | Assign a teacher to a category/grade with one or more subjects | Body: `userId`, `categoryId`, `categoryName`, `subCatId`, `subCatName`, `subjects` (array of `{ subsubCatId, subsubcatName }`) |
| GET | `/api/superadmin/fetch-all-teacher-assign` | Yes | List all current teacher-to-grade/subject assignments | — |

*Not wired to a route yet (stubs in code):* `fetchTeacherSubject`, `fetchAllLearner`, `fetchAllTeacherSubject`, `saveTeacherSubject`, `editTeacherSubect`, `deleteTeacherSubject`, `enrollLearnerByAdmin` (`superAdminController.ts`); `assignTeacherInSubject`, `fetchTeacherSubjectData`, `fetchAllSubject` (`teacherSubjectController.ts`).

---

## 3. Teacher Table (Menu, chapters & content)

| Method | Endpoint | Auth | Action | Data to Send |
|---|---|---|---|---|
| GET | `/api/admin/fetch-teacher-menu` | Yes | Get the logged-in teacher's assigned category/grade/subject menu | — |
| GET | `/api/teacher/menu-list` | teacher only | Get the logged-in teacher's assigned category/grade/subject menu | — |
| POST | `/api/teacher/chapter-list` | Yes | List chapters the logged-in teacher created for a subject | Body: `subSubCategoryId` |
| POST | `/api/teacher/create-chapter-name` | Yes | Create a new chapter under a subject | Body: `subSubCategoryId`, `chapterTitle`, `chapterDesc`, `chapterThumbnail`, `orderColumn` |
| PATCH | `/api/teacher/update-chapter/:id` | Yes | Update a chapter's title/description/thumbnail/order | Params: `id`. Body: `chapterTitle`, `chapterDesc`, `chapterThumbnail`, `orderColumn` |
| GET | `/api/teacher/chapter/:chapterId` | Yes | Get a chapter's full details | Params: `chapterId` |
| GET | `/api/teacher/chapter/:chapterId/content/:contentId` | Yes | Get a single reading-content item from a chapter | Params: `chapterId`, `contentId` |
| POST | `/api/teacher/chapter/:chapterId/content` | Yes | Add a reading-content item to a chapter | Params: `chapterId`. Body: `title`, `content` |
| PATCH | `/api/teacher/chapter/:chapterId/content/:itemId` | Yes | Update a reading-content item | Params: `chapterId`, `itemId`. Body: `title`, `content` |
| POST | `/api/teacher/chapter/:chapterId/video` | Yes | Add a video to a chapter | Params: `chapterId`. Body: `title`, `url`, `order` |
| PATCH | `/api/teacher/chapter/:chapterId/video/:itemId` | Yes | Update a chapter video | Params: `chapterId`, `itemId`. Body: `title`, `url`, `order` |
| POST | `/api/teacher/chapter/:chapterId/pdf` | Yes | Add a PDF to a chapter | Params: `chapterId`. Body: `title`, `url` |
| PATCH | `/api/teacher/chapter/:chapterId/pdf/:itemId` | Yes | Update a chapter PDF | Params: `chapterId`, `itemId`. Body: `title`, `url` |
| POST | `/api/teacher/chapter/:chapterId/assignment` | Yes | Add an assignment to a chapter | Params: `chapterId`. Body: `title`, `hint`, `deadline` |
| PATCH | `/api/teacher/chapter/:chapterId/assignment/:itemId` | Yes | Update a chapter assignment | Params: `chapterId`, `itemId`. Body: `title`, `hint`, `deadline` |
| POST | `/api/teacher/chapter/:chapterId/practice` | Yes | Add a practice question to a chapter | Params: `chapterId`. Body: `question`, `option`, `answer` |
| PATCH | `/api/teacher/chapter/:chapterId/practice/:itemId` | Yes | Update a practice question | Params: `chapterId`, `itemId`. Body: `question`, `option`, `answer` |

*Not wired to a route yet:* `getAllAssignLearner` (`teacherController.ts`).

---

## 4. Learner Table (Onboarding, chapters & assignments)

| Method | Endpoint | Auth | Action | Data to Send |
|---|---|---|---|---|
| GET | `/api/subcategores` | Yes | Get subcategories (grades) under the logged-in user's assigned category | — |
| POST | `/api/user-subcategores` | Yes | Save the learner's chosen subcategory (grade) and advance onboarding step | Body: `subCategoriesId` |
| GET | `/api/learner/init-data` | Yes | Get chapters for the logged-in learner's category/subcategory (optionally filtered by subject) | Query (optional): `subjectId` |
| POST | `/api/learner/assignment-submit` | Yes | Submit (or resubmit) an answer for an assignment | Body: `chapterId`, `assignmentId`, `answerText` |
| GET | `/api/learner/assignment-submission/:assignmentId` | Yes | Get the logged-in learner's submission for an assignment | Params: `assignmentId` |

*Not wired to a route yet:* `getMe`, `forgetPassword` (`userController.ts`).
