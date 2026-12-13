# SUKHAM Physio Care

**"Relief you can feel."** (*Tamil: "சுகம் தரும் சிகிச்சை"*)

Production-ready, single-doctor physiotherapy clinic appointment and clinical management system built with React (Vite + Tailwind CSS + Framer Motion + PWA), Java Spring Boot (REST API + Spring Security + JWT), and MySQL (Flyway migrations), standardized on `Asia/Kolkata` (IST).

---

## Architecture & Repository Layout

```text
sukham physio/
├── backend/              # Java 21 + Spring Boot 3.4 + Flyway + JWT + JUnit 5 tests
├── frontend/             # React 18 + TypeScript + Tailwind + Framer Motion + Vite PWA
└── database/             # Standalone schema.sql, seed.sql, and daily MySQL backup scripts
```

---

## Key Features

### Patient Booking Flow (Public, No Login Required)
- **Bilingual UI (English + Tamil)** toggle across every label, body region, and button.
- **Interactive SVG Body Map** (`Neck`, `Shoulder`, `Upper Back`, `Lower Back`, `Elbow`, `Wrist`, `Hip`, `Knee`, `Ankle`, `Other`).
- **Horizontal IST Calendar Strip** with weekly off-days disabled.
- **Session Duration Selector** (`30`, `45`, or `60` minutes).
- **Visual Day Timeline** (Morning & Evening sessions) showing glowing green available slots and disabled booked/blocked slots.
- **Phone Auto-fill & Self-Service Lookup**: Entering a returning 10-digit Indian mobile number auto-fills the patient's name; patients can also look up, reschedule, or cancel their own bookings via phone number without seeing any other patient's data or private doctor notes.
- **Confirmation Screen**: Animated checkmark, confetti, Google Calendar export, and WhatsApp share button.

### Doctor Clinical Workspace (`/doctor`)
- **JWT + BCrypt Authentication** with login rate limiting (`429 Too Many Requests`).
- **Day & Week Views** with IST date navigation and stat cards (Today's Visits, Free Slots Left, Cancellations, No-shows).
- **One-Click Status Actions**: Mark Done, Cancel (immediately frees slot), No-show.
- **Rescheduling**: Drag-and-drop onto open slots on desktop; Reschedule modal time picker on mobile.
- **Phone / Walk-in Booking (`+` button or `N` shortcut)**: Same server-side overlap protection.
- **Private Doctor Notes**: Stored securely and never returned on public APIs.
- **Patient Search & Visit History**, **Blocked Times** (single date or range), **Dynamic Clinic Settings**, **CSV Export**, and **Print Daily Schedule**.
- **Installable PWA** with dark/light mode toggle.

### Booking Concurrency & Data Safety
- Server-side `PESSIMISTIC_WRITE` lock on `clinic_settings` inside a `READ_COMMITTED` transaction serializes overlapping booking/reschedule writes so two patients can never double-book the same or overlapping time.
- Returns `409 Conflict` if a slot is taken and automatically refreshes available slots on screen.
- All timestamps and date calculations run in `Asia/Kolkata`.

---

## Local Development Setup

### Prerequisites
- Java 21 (JDK 21)
- Node.js 20+ & npm
- MySQL 8.0+

### 1. Database Setup
Create the MySQL database and user (Flyway will create tables and seed `clinic_settings` automatically on backend startup, or you can run `database/schema.sql` and `database/seed.sql` manually):

```sql
CREATE DATABASE sukham_physio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'sukham_user'@'localhost' IDENTIFIED BY 'strong_db_password';
GRANT ALL PRIVILEGES ON sukham_physio.* TO 'sukham_user'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Backend Setup (`backend/`)
Copy `backend/.env.example` and export the environment variables (or configure them in your IDE):

| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend HTTP port | `8080` |
| `DB_URL` | MySQL JDBC URL (`serverTimezone=Asia/Kolkata`) | `jdbc:mysql://localhost:3306/sukham_physio?...` |
| `DB_USERNAME` | MySQL username | `sukham_user` |
| `DB_PASSWORD` | MySQL password | `(secret)` |
| `JWT_SECRET` | 64+ char HMAC secret (`openssl rand -base64 48`) | `(secret)` |
| `JWT_EXPIRATION_MINUTES` | JWT lifetime in minutes | `720` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `ADMIN_NAME` | Initial doctor display name | `Dr. Baskar` |
| `ADMIN_EMAIL` | Initial doctor login email (bootstrapped when `users` is empty) | `doctor@sukhamphysio.in` |
| `ADMIN_PASSWORD` | Initial doctor password (BCrypt hashed on bootstrap) | `(secret)` |
| `REQUIRE_HTTPS` | Force HTTPS (`true` in production behind TLS proxy) | `false` |

Run backend tests (uses H2 in MySQL mode via `test` profile):
```powershell
cd backend
.\mvnw.cmd test
```

Run the Spring Boot API server:
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 3. Frontend Setup (`frontend/`)
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:8080
```

Install dependencies and start Vite dev server:
```powershell
cd frontend
npm install
npm run dev
```

Build for production:
```powershell
cd frontend
npm run build
```

---

## Automated Daily Database Backups

- **Linux / macOS**: `database/backup-mysql.sh` (runs `mysqldump` + `gzip`, retains 30 days by default). Add to `crontab`:
  ```cron
  0 23 * * * TZ=Asia/Kolkata DB_USER=sukham_user DB_PASSWORD=your_pw /opt/sukham/database/backup-mysql.sh
  ```
- **Windows**: `database/backup-mysql.ps1` (schedule via Windows Task Scheduler daily at 11:00 PM IST).

---

## Production Deployment

1. **Managed MySQL** (Aiven, PlanetScale/RDS, Railway MySQL, or DigitalOcean Managed MySQL):
   - Create `sukham_physio` with `utf8mb4_unicode_ci` and SSL enabled.
2. **Backend (Render or Railway)**:
   - Root directory: `backend`
   - Build command: `./mvnw -DskipTests package`
   - Start command: `java -Duser.timezone=Asia/Kolkata -jar target/sukham-physio-backend-1.0.0.jar`
   - Set all required environment variables (`DB_URL` with `useSSL=true`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS=https://your-clinic-domain.com`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `REQUIRE_HTTPS=true`).
3. **Frontend (Vercel or Netlify)**:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Add SPA rewrite rule (`/* -> /index.html` status 200) so `/doctor` and `/doctor/login` deep-links work.
   - Environment variable: `VITE_API_BASE_URL=https://your-backend-api-domain.com`.
