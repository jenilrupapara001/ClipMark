# Clipmark Technical Documentation 📕

This document provides a deep-dive into every component, workflow, and logic-gate within the Clipmark application.

---

## 🏛 Architecture Overview

Clipmark is built as a **Turborepo Monorepo**, ensuring clean separation between the user-facing web app and the high-concurrency processing engine.

- **Frontend (`apps/web`)**: A Next.js 14 application that handles user authentication, job submission, and an interactive results dashboard.
- **Backend (`apps/api`)**: A Node.js Express server that manages the REST API, job orchestration, and background workers.
- **Queueing (`Redis/BullMQ`)**: Decouples API requests from heavy processing tasks, ensuring the system remains responsive.
- **Data Persistence (`MongoDB`)**: Stores user profiles, job metadata, and processed results.

---

## 🔐 Authentication Flow

We use **Clerk** for enterprise-grade security.

1. **Client Side**: `clerk-react` handles the Sign-In/Sign-Up modals.
2. **Token Injection**: Every request from the frontend to the backend includes a `Bearer` JWT in the headers.
3. **Backend Middleware**: The `requireAuth` middleware in `apps/api/src/middleware/auth.ts`:
   - Verifies the JWT using the Clerk Secret Key.
   - Extracts the `clerkId`.
   - Locates or auto-creates a corresponding user in the MongoDB `User` collection.
   - Attaches `req.dbUser` to the request object for subsequent logic.

---

## 🚀 The Processing Pipeline (Step-by-Step)

When a user submits a YouTube URL, the following exact steps occur:

### Phase 1: Submission & Queueing
1. **Frontend Call**: `handleSubmit` in `DashboardPage.tsx` fires a POST to `/api/v1/jobs`.
2. **API Logic**: `jobs.ts` validates the URL and creates a `Job` document with status `queued`.
3. **BullMQ Enqueue**: The job ID is pushed to the `transcription` queue in Redis.

### Phase 2: Worker Execution (`transcriptionWorker.ts`)
The worker picks up the job and executes these sub-steps:
1. **Native Metadata Fetch**: Calls `fetchYouTubeMetadata` in `youtube.ts`.
   - Requests `snippet`, `contentDetails`, and `statistics` from YouTube Data API v3.
   - Parses the ISO 8601 duration into total seconds.
2. **Transcript Retrieval**: Uses `@playzone/youtube-transcript`.
   - Fetches official closed captions directly from YouTube.
   - **Grouping Logic**: Iterates through snippets and aggregates them into 10-second blocks to ensure readability while maintaining accurate `start` times for seeking.
3. **Chapter Extraction**:
   - Fetches the full video description from the metadata retrieved in Step 1.
   - **Regex Parsing**: Scans for patterns like `MM:SS - Title` or `(H):MM:SS Title`.
   - Populates an array of interactive chapters.
4. **Final Storage**:
   - Updates the MongoDB `Job` document status to `completed`.
   - Saves grouped transcripts, parsed chapters, and expanded statistics.

---

## 📡 API Reference

### Jobs API
- **POST `/api/v1/jobs`**: Start a new processing job.
  - Body: `{ youtubeUrl: string, source: 'youtube' }`
- **GET `/api/v1/jobs`**: List user's recent jobs (paginated).
- **GET `/api/v1/jobs/:id`**: Get full results (transcripts, chapters, stats).
- **GET `/api/v1/jobs/:id/status`**: Lightweight polling for status updates.

### Exports API
- **POST `/api/v1/jobs/:id/export`**:
  - Formats: `srt`, `txt`, `md`.
  - Logic: Generates content based on stored timestamps and uploads to Cloudinary for a 72-hour temporary link.

---

## 💾 Database Schemas (Mongoose)

### User Schema
- `clerkId`: String (Unique index)
- `plan`: Enum `['free', 'pro']` (Defaults to `pro` for unlimited access)
- `videosUsedThisMonth`: Number (Tracked for analytical purposes)

### Job Schema
- `userId`: ObjectId (Reference to User)
- `status`: `['queued', 'processing', 'completed', 'failed']`
- `result`:
  - `timestamps`: Array of Chapters (time, title, start seconds)
  - `transcriptSnippets`: Array of Grouped Captions (text, start, duration)
  - `videoDetails`: Expanded YouTube stats (views, likes, channel info)

---

## 🎨 UI/UX Design System

- **Dashboard**: Uses a clean, card-based layout for job submission and history.
- **Results Page**:
  - **Click-to-Seek**: Every timestamp in the chapters or transcript uses `postMessage` to the YouTube IFrame API to instantly jump the video.
  - **Tabbed Interface**: Clean separation between Chapters, SEO, Transcript, and Detailed Stats.
  - **Responsiveness**: Mobile-first design using Tailwind CSS grid and flex utilities.

---

## 🛠 Maintenance & Debugging

- **Logs**: Backend uses a custom logger (`utils/logger.ts`) that outputs to the console (and could be piped to Cloudwatch/DataDog).
- **Queue Management**: Use a tool like **BullBoard** (not currently installed) or `redis-cli` to inspect pending jobs in the `transcription` queue.
- **API Keys**: Ensure `YOUTUBE_API_KEY` has quota enabled in the Google Cloud Console.

---
*Documentation last updated: March 6, 2026.*
