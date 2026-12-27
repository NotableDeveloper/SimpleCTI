# Simple-CTI

A web-based Computer Telephony Integration (CTI) system built with Spring Boot and Vue.js.

## Demo

https://github.com/user-attachments/assets/05d869b9-74ed-4cee-bec3-693061087ba5

## Screenshots

| System Dashboard | Outbound Dialer & Live Monitor |
| :---: | :---: |
| ![Dashboard](docs/images/dashboard.png) | ![Dialer](docs/images/dialer.png) |

| Recordings Management | Call History (CDR) |
| :---: | :---: |
| ![Recordings](docs/images/recordings.png) | ![Call History](docs/images/call-history.png) |

## Branches

| Branch | Directory | Description |
|--------|-----------|-------------|
| `main` | `main/` | Project overview and documentation |
| `app` | `application/` | Spring Boot backend (AMI, REST API, SSE channel monitor, CDR, SFTP recordings) |
| `softphone` | `softphone/` | Vue.js 3 frontend (dashboard, WebRTC dialer, SIP log, channel monitor, recordings, call history) |
| `infra` | `infra/` | Local infrastructure configuration (Docker Compose: Asterisk 20, SIPp, SFTP, MariaDB) |

## Tech Stack

- **Backend**: Java 17, Spring Boot 3, Spring Data JPA, `asterisk-java`, JSch (SFTP)
- **Frontend**: Vue.js 3 (Composition API), `sip.js` (WebRTC), EventSource (SSE), Vitest
- **Database**: MariaDB 10.11
- **Infrastructure**: Docker, Docker Compose
- **PBX**: Asterisk 20

## Local Workspace Layout

`infra/docker-compose.yml` expects `application/`, `softphone/`, and `infra/` as sibling directories (e.g., via `git worktree`):

```bash
git worktree add -b app application origin/app
git worktree add -b softphone softphone origin/softphone
git worktree add -b infra infra origin/infra
```
