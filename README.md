# DailyCase

DailyCase is a web-based practice platform for case interview and guesstimate preparation. It delivers one AI-graded question per day, tracks skill development over time, and offers coaching guidance to help students improve with focused practice.








## Why DailyCase?
- Daily deliberate practice keeps students engaged and builds momentum.
- Adaptive question delivery balances guesstimates with case studies and adjusts difficulty based on performance.
- AI-powered grading provides fast, rubric-driven feedback across five core skills.
- A progress dashboard turns performance into insight, not just numbers.
- An admin bank lets educators manage and grow a question library with optional AI-assisted drafting.

## User value
- Students get a consistent, structured practice flow: **Today → Submit → Feedback → Progress → Coach**.
- The app supports both quantitative estimation and business problem solving.
- Progress tracking highlights weak skill areas and keeps streaks visible to motivate continued practice.
- Coaches and admins can curate question content while maintaining a secure question bank.

## Key features
- **Personalized daily assignment** from the question bank with adaptive difficulty and type rotation.
- **AI grading** that scores five rubric dimensions: structuring, assumptions, quant reasoning, communication, creativity.
- **Structured answer forms** tailored to guesstimates and case studies.
- **Progress dashboard** with radar comparisons, score trend, streaks, and average performance by question type.
- **Coach chat** that can reflect on a specific attempt or a users skill profile.
- **Admin question bank** with create/update/delete workflows and optional AI drafting.
- **Secure auth** with credential-based sign-in and optional IIT domain restriction.

## Technical architecture
DailyCase uses a modern full-stack Next.js architecture:

- **Frontend**: Next.js 14 App Router + TypeScript + Tailwind CSS.
- **API routes**: Server actions under `src/app/api` drive the app behavior.
- **Database**: Prisma ORM manages the schema and queries; SQLite for local development, Postgres for production.
- **Auth**: NextAuth with credentials provider and session JWT strategy.
- **AI integration**: Anthropic Claude powers grading, coaching, and optional question generation.
- **Charts**: Recharts renders the skill radar and score trend.

### Core data model
- `User` — student and admin profiles, authentication metadata.
- `Question` — guesstimates and case studies with tags, difficulty, and grading reference.
- `DailyAssignment` — one question assigned per user per IST calendar day.
- `Attempt` — student submission, AI scores, feedback, and model answer.
- `SkillProgress` — rolling averages for each rubric skill area.
- `Streak` — consecutive active-days tracking.

### Data flow
1. User signs in via `/signin`.
2. `/today` fetches or creates the current IST assignment through `/api/questions/today`.
3. Submitting an answer posts to `/api/attempts`, where the app grades the response, stores the attempt, updates rolling skill progress, and refreshes streaks.
4. `/progress` computes radar, trend, and focus areas from stored attempts and skill averages.
5. `/coach` uses AI to provide targeted advice based on a selected attempt or the current skill profile.
6. `/admin` manages the question bank and optionally generates draft questions through AI.

## Security and data protection
DailyCase is built with security and privacy in mind:

- **Hashed credentials**: passwords are stored securely using bcrypt.
- **Protected routes**: admin pages and API routes require authenticated admin sessions.
- **Environment secret management**: all secrets are configured through `.env` (`DATABASE_URL`, `NEXTAUTH_SECRET`, `CRON_SECRET`, `ANTHROPIC_API_KEY`).
- **Optional domain restriction**: `RESTRICT_IIT_DOMAIN=true` can enforce sign-in only from `@iit*.ac.in` email addresses.
- **AI service isolation**: the Anthropic API key is optional, and the app gracefully degrades if AI grading or coaching is not configured.
- **Cron protection**: `GET /api/cron/assign` is protected by `CRON_SECRET` to prevent unauthorized daily assignment execution.
- **Data segregation**: student attempts, skill progress, and streaks are stored per user, and each user only accesses their own history.
- **No sensitive data in source**: credentials and API keys are never committed to GitHub.

## Setup
```bash
npm install
cp .env.example .env        # fill in secrets
npx prisma migrate dev      # creates local SQLite database
npm run db:seed             # seed questions + demo users
npm run dev
```

### Local demo accounts
- `admin@iitb.ac.in` / `password123`
- `student@iitb.ac.in` / `password123`
- `vikram@iitb.ac.in` / `password123`
- `meera@iitb.ac.in` / `password123`
- `roohi@iitb.ac.in` / `password123`

### AI configuration
Add `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` to `.env` to enable grading and coaching. Without them, the app continues running and shows an unavailable message instead of failing.

## Production deployment
1. Switch `prisma/schema.prisma` datasource provider to `postgresql`.
2. Set `DATABASE_URL` to your Postgres connection string.
3. Set `NEXTAUTH_SECRET`, `CRON_SECRET`, and `ANTHROPIC_API_KEY` in the production environment.
4. Run `npx prisma migrate deploy`.
5. Deploy to Vercel or any Node-compatible host; cron scheduling is configured in `vercel.json`.

## Notes
- The app is designed to support both students and instructors: learners get daily practice and feedback, while admins can manage content and generate questions.
- The architecture keeps the core learning loop simple and extensible, making it easy to add more analytics, cohort tracking, or richer AI coaching in the future.
