# Implementation Plan: SIM Swapping Workflow Application

## Overview

This plan implements the SIM Swapping Workflow Application using React (TypeScript) for the frontend and Node.js/Express (TypeScript) for the backend. The application reads device data from a local Excel file, integrates with the Vodafone M2M API for CSP validation, and provides barcode scanning on mobile devices.

## Tasks

- [x] 1. Initialize project: create `frontend/` (React + TypeScript + Vite) and `backend/` (Node.js + Express + TypeScript) directories, configure scripts
  - Requirements: 14
- [x] 2. Set up backend Express server with TypeScript, install dependencies (xlsx, axios, uuid, cors, dotenv), configure .env for Vodafone credentials and database path
  - Requirements: 8
- [x] 3. Implement Excel database reader service: load workbook from configured path, parse Sheet1 (device info) and Sheet2 (CSP Profile Matching), cache in memory
  - Requirements: 2, 3
- [x] 4. Implement POST /api/ken/lookup endpoint: validate 8-digit KEN format, search Sheet1, return device records or 404 error
  - Requirements: 1, 2, 4
- [x] 5. Implement device type response: return all device types for a KEN, handle single vs multiple device types
  - Requirements: 3, 5
- [x] 6. Implement Vodafone authentication service: POST to OAuth2 endpoint with credentials, cache access token until expiry
  - Requirements: 8
- [x] 7. Implement POST /api/csp/validate endpoint: call GET /devices/{iccid} with Bearer token, extract customerServiceProfile, compare against Sheet2 by device type and country
  - Requirements: 9
- [x] 8. Implement CSP mismatch handling: determine required CSP from Sheet2, call Vodafone API to change CSP, return result
  - Requirements: 10, 11
- [x] 9. Implement backend error handling: structured error responses for KEN not found, Vodafone API failures, database unavailable, invalid inputs
  - Requirements: 4, 13
- [x] 10. Set up React frontend with Vite, install dependencies (axios, html5-qrcode, tailwindcss), configure proxy to backend
  - Requirements: 14
- [x] 11. Build StepWizard container component: manage current step state, Next button enable/disable logic, step transitions
  - Requirements: 15
- [x] 12. Build progress indicator component: show step labels (Enter KEN, Verify Device, Scan SIM, Validate CSP, Complete), highlight current step
  - Requirements: 15
- [x] 13. Build Step 1 (KEN Input): text input with 8-digit validation, inline error message, enable Next on valid input
  - Requirements: 1, 4
- [x] 14. Build Step 2 (Device Info Display): call /api/ken/lookup, display table with KEN/Device Type/ICCID/KM Number/Country/Status, device type dropdown if multiple, enable Next on selection
  - Requirements: 2, 3, 5
- [x] 15. Build Step 3 (ICCID Input): text input with 20-digit validation, inline error message, enable Next on valid input
  - Requirements: 6
- [x] 16. Integrate barcode scanner: add Scan button on mobile, open camera viewfinder, auto-fill ICCID field with scanned value, handle permission denial
  - Requirements: 7, 12
- [x] 17. Build Step 4 (CSP Validation): call /api/csp/validate, display match/mismatch result, handle CSP change flow, show success or error
  - Requirements: 9, 10, 11
- [x] 18. Build Step 5 (Completion): display success summary with device and SIM details
  - Requirements: 15
- [x] 19. Apply responsive styling with Tailwind CSS: mobile-first layout, 44px touch targets, breakpoints, no horizontal scroll
  - Requirements: 14
- [x] 20. Implement frontend error handling: display backend error messages, network error detection, retry options
  - Requirements: 13
- [ ] 21. End-to-end testing: happy path, KEN not found, CSP match, CSP mismatch with change, invalid inputs
  - Requirements: 1, 2, 9, 10, 13

## Task Dependency Graph

```mermaid
graph TD
    T1[1. Project Init] --> T2[2. Backend Setup]
    T1 --> T10[10. Frontend Setup]
    T2 --> T3[3. Excel DB Reader]
    T3 --> T4[4. KEN Lookup API]
    T3 --> T5[5. Device Types]
    T2 --> T6[6. Vodafone Auth]
    T6 --> T7[7. CSP Validate API]
    T7 --> T8[8. CSP Change]
    T4 --> T9[9. Error Handling]
    T10 --> T11[11. StepWizard]
    T11 --> T12[12. Progress Indicator]
    T11 --> T13[13. Step 1 KEN]
    T11 --> T14[14. Step 2 Device Info]
    T11 --> T15[15. Step 3 ICCID]
    T15 --> T16[16. Scanner]
    T11 --> T17[17. Step 4 CSP]
    T11 --> T18[18. Step 5 Complete]
    T10 --> T19[19. Responsive CSS]
    T13 --> T20[20. Frontend Errors]
    T8 --> T21[21. E2E Testing]
    T18 --> T21
```

```json
{
  "waves": [
    { "wave": 1, "tasks": [1] },
    { "wave": 2, "tasks": [2, 10] },
    { "wave": 3, "tasks": [3, 6, 11, 19] },
    { "wave": 4, "tasks": [4, 5, 7, 12, 13, 14, 15, 18] },
    { "wave": 5, "tasks": [8, 9, 16, 17, 20] },
    { "wave": 6, "tasks": [21] }
  ]
}
```

## Notes

- Vodafone API credentials must be stored in .env file (never committed to source control).
- The Excel database path is configurable via environment variable; default: C:\Users\k64154216\OneDrive - KONE Corporation\Desktop\Swapping Database.
- The Excel file is loaded into memory on server start for fast lookups. A manual reload endpoint or file watcher can be added later.
- The Vodafone access token should be cached and refreshed before expiry to minimize authentication calls.
- For the POC, no user authentication is implemented; this can be added in a future iteration.
