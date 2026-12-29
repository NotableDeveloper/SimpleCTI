---
version: 1
slug: "src"
primary_target: "src"
related_targets: ["src/App.vue","src/assets/styles/variables.css","src/components/dashboard/DashboardView.vue","src/components/Dialer.vue","src/components/Recordings.vue","src/components/CallHistory.vue"]
---

# Surface Brief: Simple CTI Softphone Console (`src`)

- **Scope:** Full app shell (`App.vue`, `variables.css`) and all 4 views (`DashboardView.vue`, `Dialer.vue` + child panels, `Recordings.vue`, `CallHistory.vue`).
- **Mode:** operate
- **Audience:** Technical evaluators reviewing WebRTC/Asterisk CTI architecture and the developer presenting live demos.
- **Job:** Verify Application Server and Asterisk AMI health immediately and launch fastest into manual WebRTC dialing, live channel/SIP inspection, WAV recordings, and MariaDB CDR search.
- **Proof:** Real `/api/health`, `/api/health/asterisk`, WebRTC `sip.js`, SSE `/api/channel-events`, `/api/recordings`, and `/api/cdr` data with zero fabricated metrics.
- **Constraints:** Preserve Options API on `App.vue`, `Dialer.vue`, `Recordings.vue`; inline SVGs only; `CALL_STATUS` constants; centralized `process.env.VUE_APP_*`; Korean UI copy; all 22 Vitest unit tests passing; no backend API changes.

## Direction contract

- **THESIS:** Replaces the generic dark-navy-sidebar SaaS admin template with a full-width top-indexed Archival Index Desk where physical folder tabs fuse directly into a single warm ivory operational sheet, putting instant task launch above live server ledgers with zero scroll waste.
- **OWN-WORLD:** Warm linen desk ground (`#eee9de`), crisp ivory working sheet (`#fcfbf7`) with archival parchment border (`#bfb5a3`), espresso ink (`#1f1c18`) typography, archival slate-blue (`#274c77`) primary action & active index accent, and semantic status colors strictly quarantined inside bordered status plates (`#166534` live, `#b91c1c` error, `#92400e` caution, `#5b21b6` active call), with only `SipLogPanel` retaining a warm-charcoal obsidian terminal stream (`#141311`).
- **STORY:** Evaluators and presenters read live Application Server and Asterisk AMI health immediately in the persistent top status ribbon and launch directly into WebRTC manual dialing, recordings playback, or MariaDB CDR lookup from the asymmetric top launch strip without hunting through menus.
- **FIRST VIEWPORT:** 1440x900 desktop first screen opens with a slim top index strip (brand mark + 4 physical folder tabs fused seamlessly into the active sheet + live APP/AMI/SIP status pills + view refresh), leading into an ivory sheet containing a bold ruled 22px title bar, a 3-column asymmetric launch strip (`1.45fr 1fr 1fr`, primary deep-slate-blue Dialer tile left), and a 2-column indexed server specification ledger (`Application Server` and `Asterisk PBX`) fitting cleanly above the fold.
- **FORM:** Archival Index Desk (Candidate 6 of 7 ordered grounded directions, raised by Labanotation bilateral axis clarity, Metro live-status launch immediacy, and Lexicon chromatic status-plate quarantine); seed:21f478a80c6177bf.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
