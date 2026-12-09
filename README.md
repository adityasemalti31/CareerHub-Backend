# CareerHub Backend (Node.js + Express + MySQL)

Production-ready REST API for CareerHub (Public/Student APIs + Admin Panel APIs) backed by MySQL.

## Quick Setup

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment**
   Copy `.env.example` to `.env` and fill in your MySQL credentials and a strong `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```

3. **Initialize MySQL database & seed sample data**
   ```bash
   npm run db:init
   ```
   This creates the database (if needed), applies `sql/schema.sql`, seeds initial courses, exams, mock tests, questions, current affairs, study materials from `sql/seed.sql`, and creates the default admin user (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`).

   For managed production MySQL where `CREATE DATABASE` is restricted, run `sql/schema.sql` and `sql/seed.sql` directly against your database, and set `DB_SSL=true` in `.env` if TLS is required.

4. **Run the server**
   - Development: `npm run dev`
   - Production: `npm start`

## API Endpoints

### Health
- `GET /api/health` — Server and MySQL connection health check

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register student (`name`, `email`, `password`, `confirmPassword`, `acceptedTerms`)
- `POST /api/auth/login` — Login (`email`, `password`, `rememberMe`)
- `GET /api/auth/me` — Get authenticated user profile *(Bearer token)*
- `PUT /api/auth/me` — Update profile or password *(Bearer token)*

### Public & Student Endpoints
- `GET /api/courses` — List courses (`search`, `category`, `level`, `featured`, `sort`, `page`, `limit`)
- `GET /api/courses/:id` — Get course by ID or slug
- `POST /api/courses/:id/enroll` — Enroll in a course *(Bearer token)*
- `GET /api/courses/my/enrollments` — Get user's enrolled courses *(Bearer token)*
- `GET /api/exams` — List exams (`category`, `search`, `popular`, `page`, `limit`)
- `GET /api/exams/:id` — Get exam details + related mock tests & study materials
- `GET /api/mock-tests` — List mock tests (`category`, `search`, `difficulty`, `sort`, `page`, `limit`)
- `GET /api/mock-tests/:id` — Get mock test + questions (answers hidden)
- `POST /api/mock-tests/:id/submit` — Submit & auto-grade mock test attempt *(Bearer token)*
- `GET /api/mock-tests/my/attempts` — Get user's past mock test attempts *(Bearer token)*
- `GET /api/current-affairs` & `GET /api/current-affairs/:id` — Current affairs articles
- `GET /api/study-materials` — Syllabus, notes, PDFs, and study resources
- `POST /api/contact` — Submit contact message
- `POST /api/franchise` — Submit franchise inquiry

### Admin Panel APIs (`/api/admin` — requires `role: "admin"` Bearer token)
- `GET /api/admin/dashboard` — Overview counts & recent activity
- **Users**: `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `DELETE /api/admin/users/:id`
- **Courses**: `GET /api/admin/courses`, `POST /api/admin/courses`, `PUT /api/admin/courses/:id`, `DELETE /api/admin/courses/:id`
- **Exams**: `GET /api/admin/exams`, `POST /api/admin/exams`, `PUT /api/admin/exams/:id`, `DELETE /api/admin/exams/:id`
- **Mock Tests**: `GET /api/admin/mock-tests`, `POST /api/admin/mock-tests`, `PUT /api/admin/mock-tests/:id`, `DELETE /api/admin/mock-tests/:id`
- **Mock Test Questions**: `GET /api/admin/mock-tests/:id/questions`, `POST /api/admin/mock-tests/:id/questions`, `PUT /api/admin/questions/:questionId`, `DELETE /api/admin/questions/:questionId`
- **Current Affairs**: `GET /api/admin/current-affairs`, `POST /api/admin/current-affairs`, `PUT /api/admin/current-affairs/:id`, `DELETE /api/admin/current-affairs/:id`
- **Study Materials**: `GET /api/admin/study-materials`, `POST /api/admin/study-materials`, `PUT /api/admin/study-materials/:id`, `DELETE /api/admin/study-materials/:id`
- **Inquiries**:
  - `GET /api/admin/inquiries/contact`, `PATCH /api/admin/inquiries/contact/:id`, `DELETE /api/admin/inquiries/contact/:id`
  - `GET /api/admin/inquiries/franchise`, `PATCH /api/admin/inquiries/franchise/:id`, `DELETE /api/admin/inquiries/franchise/:id`
