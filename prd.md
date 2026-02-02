# Product Requirements Document (PRD)
## Multi-VPS Monitoring & Management Web UI

---

## 1. Overview

### Product Name
VPS Control Panel (working title)

### Purpose
A web-based UI that allows users to monitor, observe, and later manage multiple Linux VPS instances from a single dashboard.
Phase 1 focuses on **UI only**, deployed on **Vercel**, using mock data.
Phase 2+ will connect to real VPS via agents or APIs.

### Target Users
- Solo developers
- DevOps engineers
- Small teams managing multiple VPS

---

## 2. Goals & Non-Goals

### Goals (Phase 1)
- Clean, fast, responsive web UI
- Dashboard showing multiple VPS
- Detailed per-VPS monitoring views
- Designed for easy backend integration later
- Deployable on Vercel

### Non-Goals (Phase 1)
- Real VPS connections
- SSH command execution
- Real alerts or notifications
- Billing or multi-tenant SaaS features

---

## 3. Success Metrics

- UI loads under 1s on Vercel
- Can support 50+ VPS in UI without lag
- Components reusable when backend is added
- No UI rewrite required when switching from mock → real data

---

## 4. Technical Constraints & Stack

- **Framework**: TanStack Start
- **Styling**: Tailwind CSS
- **Authentication**: Google Auth
- **Deployment**: Vercel (serverless friendly)
- **Backend**: Frontend-only for Phase 1 (Mock data served via API routes)

---

## 5. User Flow (Phase 1)

1. User opens app
2. User lands on Login page (Google Auth)
3. User enters dashboard
4. User views list of VPS
5. User clicks a VPS
6. User views:
   - Overview
   - Processes
   - Services
   - Logs
   - Notes / Chat
7. User navigates back to dashboard

---

## 6. Features

### 6.1 Authentication
- Google OAuth integration
- Secure session management
- Replaceable with other providers later if needed

---

### 6.2 Dashboard

**Purpose**
Provide a global overview of all VPS.

**Components**
- VPS cards or table
- Status indicator (online/offline)
- CPU usage %
- RAM usage %
- Disk usage %
- Network in/out
- Alert indicator (mock)

**Interactions**
- Click VPS → go to detail page
- Auto-refresh every 5 seconds (mock)

---

### 6.3 VPS Detail Page

Accessible at: `/server/[id]`

#### Tabs

##### Overview
- CPU usage line chart
- RAM usage line chart
- Disk usage bar
- Network in/out chart
- Basic system info (OS, uptime)

##### Processes
- Table view
- Columns:
  - PID
  - Process name
  - User
  - CPU %
  - RAM %
- Sortable by CPU and RAM

##### Services
- List of system services
- Status:
  - running
  - stopped
  - failed
- Restart count (mock)

##### Logs
- Scrollable log viewer
- Filter by service
- Search text input (mock behavior)

##### Notes / Chat
- Markdown notes per VPS
- Timestamped messages
- Editable entries

---

## 7. Data Models (Frontend Contract)

### Server
```ts
type Server = {
  id: string
  name: string
  ip: string
  status: "online" | "offline"
  os: string
  uptime: number
}
```

### Stats
```ts
type Stats = {
  cpu: number
  ram: number
  disk: number
  networkIn: number
  networkOut: number
  timestamp: number
}
```

### Process
```ts
type Process = {
  pid: number
  name: string
  user: string
  cpu: number
  ram: number
}
```

### Service
```ts
type Service = {
  name: string
  status: "running" | "stopped" | "failed"
  restarts: number
}
```

### Log Entry
```ts
type LogEntry = {
  timestamp: number
  service: string
  message: string
}
```

---

## 8. UI / UX Requirements
- Dark mode (default)
- Responsive layout (desktop first)
- Fast navigation
NOTE: STRICTLY REVIEW frontend-skill.md file before building the ui.

---

## 9. API (Mock, Phase 1)

### Endpoints
- `GET /api/mock/servers`
- `GET /api/mock/servers/:id`
- `GET /api/mock/stats/:id`
- `GET /api/mock/processes/:id`
- `GET /api/mock/services/:id`
- `GET /api/mock/logs/:id`

### Behavior
- Returns static or generated mock data
- Same contract as future real API

---

## 10. Deployment
- **Platform**: Vercel
- **Source**: GitHub
- **Environment Variables**: Required for Google Auth (Client ID, Secret)
- Automatic deployments on push

---

## 11. Future Phases (Out of Scope Now)

### Phase 2
- VPS agent
- Real metrics ingestion
- WebSockets / live updates
- Real authentication (expanded)

### Phase 3
- SSH command execution
- Alerting system
- Notifications
- Team roles and permissions

---

## 12. Risks & Mitigation

| Risk | Mitigation |
|------|------------|
| UI tightly coupled to mock data | Strict data contracts |
| Performance issues with charts | Pagination, sampling |
| Hard backend integration later | API-first design |
