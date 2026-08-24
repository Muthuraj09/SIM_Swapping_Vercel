# SIM Swapping Application - Architecture Diagram

## System Architecture

```mermaid
graph TB
    subgraph CLIENT["Client Layer"]
        direction LR
        DESKTOP["🖥️ Desktop Browser"]
        MOBILE["📱 Mobile Browser"]
    end

    subgraph FRONTEND["Frontend (React + TypeScript + Vite) - Port 5173"]
        direction TB
        WIZARD["Step Wizard UI"]
        SCANNER["📷 Barcode Scanner<br/>(html5-qrcode)"]
        PROGRESS["Progress Indicator<br/>(5 Steps)"]
        APICLIENT["API Client (axios)"]
    end

    subgraph BACKEND["Backend (Node.js + Express + TypeScript) - Port 3001"]
        direction TB
        ROUTER["API Router"]
        KEN_SVC["KEN Lookup Service<br/>POST /api/ken/lookup"]
        CSP_VALIDATE["CSP Validation Service<br/>POST /api/csp/validate"]
        CSP_CHANGE["CSP Change Service<br/>POST /api/csp/change"]
        VF_AUTH["Vodafone Auth Service<br/>(Token Cache)"]
        DB_SVC["Database Service<br/>(Excel Reader + Cache)"]
    end

    subgraph EXTERNAL["External Systems"]
        direction LR
        EXCEL["📊 Excel Database<br/>Equipment Information.xlsx<br/>━━━━━━━━━━━━━━━━<br/>Sheet1: Equipment<br/>Sheet2: CSP Profile Matching"]
        VODAFONE["🌐 Vodafone M2M API<br/>api.m2m.vodafone.com<br/>━━━━━━━━━━━━━━━━<br/>OAuth2 Authentication<br/>GET /v1/devices/{ICCID}<br/>PUT /v1/devices/{ICCID}"]
    end

    DESKTOP --> WIZARD
    MOBILE --> WIZARD
    MOBILE --> SCANNER
    SCANNER --> WIZARD
    WIZARD --> PROGRESS
    WIZARD --> APICLIENT
    APICLIENT -->|"REST API (Proxy)"| ROUTER
    ROUTER --> KEN_SVC
    ROUTER --> CSP_VALIDATE
    ROUTER --> CSP_CHANGE
    KEN_SVC --> DB_SVC
    CSP_VALIDATE --> DB_SVC
    CSP_VALIDATE --> VF_AUTH
    CSP_CHANGE --> VF_AUTH
    DB_SVC --> EXCEL
    VF_AUTH --> VODAFONE
```

## Workflow Sequence

```mermaid
sequenceDiagram
    participant T as 👤 Technician
    participant FE as 🖥️ Frontend<br/>(React)
    participant BE as ⚙️ Backend<br/>(Express)
    participant DB as 📊 Excel DB
    participant VF as 🌐 Vodafone API

    Note over T,VF: Step 1 - Enter KEN

    T->>FE: Enter 8-digit KEN
    FE->>FE: Validate (must be 8 digits)
    FE->>BE: POST /api/ken/lookup
    BE->>DB: Search KEN in Sheet1
    DB-->>BE: Device records
    BE-->>FE: {devices, deviceTypes}

    Note over T,VF: Step 2 - Verify Device

    FE->>T: Display device table
    T->>FE: Select device type → Click Next

    Note over T,VF: Step 3 - Enter/Scan SIM ICCID

    T->>FE: Enter or scan 20-digit ICCID
    FE->>FE: Validate (must be 20 digits)

    Note over T,VF: Step 4 - Validate CSP

    FE->>BE: POST /api/csp/validate
    BE->>VF: POST /oauth2/access-token
    VF-->>BE: Bearer token
    BE->>VF: GET /v1/devices/{ICCID}
    VF-->>BE: {customerServiceProfile: "..."}
    BE->>DB: Lookup expected CSP in Sheet2
    DB-->>BE: Expected CSP for device type

    alt CSP Matches ✅
        BE-->>FE: {matched: true}
        FE->>T: "CSP matches! SIM is ready."
    else CSP Mismatch ⚠️
        BE-->>FE: {matched: false, expectedCSP, recommendedSIM}
        FE->>T: Show Option 1 & Option 2
        T->>FE: Click "Change CSP"
        FE->>BE: POST /api/csp/change
        BE->>VF: PUT /v1/devices/{ICCID}<br/>{DeviceDetailsv4: {deviceId, customerServiceProfile}}
        VF-->>BE: Success/Failure
        BE-->>FE: CSP change result
    end

    Note over T,VF: Step 5 - Complete

    FE->>T: 🎉 SIM Swap Complete!
```

## Component Architecture

```mermaid
graph LR
    subgraph FRONTEND_COMPONENTS["Frontend Components"]
        APP["App.tsx<br/>(Step Wizard Orchestrator)"]
        S1["Step1KenInput"]
        S2["Step2DeviceInfo"]
        S3["Step3IccidInput"]
        S4["Step4CSPValidation"]
        S5["Step5Complete"]
        PI["ProgressIndicator"]
        BS["BarcodeScanner"]
        API["api.ts<br/>(API Client)"]
    end

    subgraph BACKEND_SERVICES["Backend Services"]
        IDX["index.ts<br/>(Express Server)"]
        KR["kenRoutes.ts"]
        CR["cspRoutes.ts"]
        DBS["databaseService.ts"]
        VFS["vodafoneService.ts"]
    end

    APP --> S1
    APP --> S2
    APP --> S3
    APP --> S4
    APP --> S5
    APP --> PI
    S3 --> BS
    APP --> API
    API --> IDX
    IDX --> KR
    IDX --> CR
    KR --> DBS
    CR --> DBS
    CR --> VFS
```

## Deployment Architecture

```mermaid
graph TB
    subgraph LOCAL_MACHINE["Local Machine (Windows)"]
        subgraph NODE_PROCESS["Node.js Process"]
            BACKEND_APP["Express Backend<br/>Port 3001"]
        end
        subgraph VITE_PROCESS["Vite Dev Server"]
            FRONTEND_APP["React Frontend<br/>Port 5173<br/>(Proxies /api → :3001)"]
        end
        subgraph FILE_SYSTEM["File System"]
            EXCEL_FILE["C:\Users\...\Desktop\<br/>Swapping Database\<br/>Equipment Information.xlsx"]
        end
    end

    subgraph NETWORK["Network Access"]
        LOCAL["localhost:5173"]
        LAN["your-ip:5173<br/>(Mobile/Other devices)"]
    end

    subgraph CLOUD["Cloud (Vodafone)"]
        VF_API["Vodafone M2M API<br/>HTTPS"]
    end

    LOCAL --> FRONTEND_APP
    LAN --> FRONTEND_APP
    FRONTEND_APP --> BACKEND_APP
    BACKEND_APP --> EXCEL_FILE
    BACKEND_APP --> VF_API
```
