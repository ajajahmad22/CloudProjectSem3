# CloudWise

## 1. Project Overview
- **Project Name:** CloudWise
- **Name & Roll Number:** `<Your Name>` · `<Your Roll Number>`
- **Problem Chosen:** Problem 2 · CloudWise
- **Summary:** Cloud service-model recommender, cost comparator, and 24-hour elasticity simulator for startups.

---

## 2. System Parameters
All system parameters and ABES Cloud rate card values are centralized in [`src/config/cloudwise.config.ts`](src/config/cloudwise.config.ts):

| Parameter | Value |
| --- | --- |
| Target utilisation | `70%` (`0.7`) per instance |
| Minimum instances | `1` at every hour |
| Scale-up delay | `1` hour (new instance serves traffic from the next hour) |
| Month duration | `30` days (`720` hours) |

Formula: `Instances needed in an hour = max(1, ceil(requests_per_second / (instance_capacity * 0.70)))`.

---

## 3. Technical Architecture
```mermaid
flowchart LR
  User["Browser (React + Recharts + jsPDF)"] -->|HTTPS| NextUI["Next.js Frontend (Vercel Hobby - SaaS/PaaS)"]
  NextUI -->|REST JSON| NextAPI["Next.js API Routes / Serverless Functions (Vercel - PaaS)"]
  NextAPI -->|Mongoose TLS| Mongo["MongoDB Atlas M0 (DBaaS / SaaS)"]
```

- **Frontend (UI):** Next.js App Router + Tailwind CSS + Recharts + jsPDF, hosted on **Vercel Hobby** (**PaaS** — managed build, CDN, and routing without OS management).
- **Backend (API):** Next.js Route Handlers (`/health`, `/api/estimate`, `/api/scenarios`, `/api/scenarios/[id]`), hosted on **Vercel Serverless Functions** (**PaaS** — stateless functions that scale automatically per request).
- **Database:** **MongoDB Atlas M0** (**SaaS / DBaaS** — fully managed cloud database storing saved scenarios).
- **Storage:** Not needed (PDF reports are generated client-side; app is 100% stateless).

---

## 4. Proof of Zero Cost
- **Vercel Hobby:** Free personal/non-commercial tier (100 GB bandwidth, 100 GB-hours functions).
- **MongoDB Atlas M0:** Free-forever 512 MB shared cluster.
- **GitHub:** Free public repository.
- **Confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users
- **What happens if all 800 students use the app at once:** Requests hit Vercel's edge CDN and serverless API functions simultaneously, while scenario saves/reads open concurrent connections to MongoDB Atlas M0.
- **What fails first:** **MongoDB Atlas M0 connection limit** (500 max connections on M0) or serverless cold-start/function concurrency if every user saves scenarios simultaneously, whereas static/client-side simulation calculations run in the browser and do not hit the server.
- **How elasticity handles it:** Vercel Serverless Functions automatically scale out to handle concurrent HTTP requests without pre-provisioning VMs, and Mongoose caches the database connection per warm function instance (`src/lib/mongodb.ts`) to minimize connection churn.

---

## 6. Setup and API
### Run Locally
```bash
npm install
cp .env.example .env.local
# Fill in MONGODB_URI and ROLL_NO in .env.local
npm run dev
```

### Environment Variables (`.env.example`)
- `MONGODB_URI` — MongoDB Atlas connection string
- `ROLL_NO` — Your university roll number for `GET /health`
- `COMMIT_SHA` — Optional commit SHA fallback

### API Endpoints
- `GET /health` — Returns `{ "roll_no": "...", "problem": 2, "commit": "..." }`
- `POST /api/estimate` — Accepts workload JSON and returns full cost breakdown, recommendation, elasticity simulation, mixed plan, and break-even analysis:
  ```json
  {
    "users": 450,
    "trafficCurve": [20,12,8,5,5,8,15,35,65,80,120,260,420,380,190,95,85,130,240,480,520,390,180,60],
    "storageGb": 120,
    "dataOutGb": 320,
    "osControlNeeded": false,
    "dataMustStayOnCampus": false,
    "iaasVmSize": "medium"
  }
  ```
- `GET /api/scenarios` — Lists recent saved scenarios from MongoDB
- `POST /api/scenarios` — Validates workload, runs estimate, saves to MongoDB, returns `{ id, url, scenario }`
- `GET /api/scenarios/:id` — Fetches a single saved scenario by `shortId`

---

## 7. Important Links
- **Live Demo:** `<Add your Vercel URL>`
- **Health Endpoint:** `<Add your Vercel URL>/health`
- **GitHub Repository:** `<Add your public GitHub repo URL>`
- **Demo Video (2–3 min):** `<Add unlisted YouTube or Drive link>`

---

## 8. Declaration
This work is my own submission for Cloud Hackathon 2026 (Problem 2 · CloudWise). AI tools used: `<Declare AI tools used and what for>`.
