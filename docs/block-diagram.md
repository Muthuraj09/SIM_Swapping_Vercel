# SIM Swapping Application - Block Diagram

## Application Block Diagram

```mermaid
block-beta
    columns 3

    block:CLIENT:3
        columns 3
        A["🖥️ Desktop Browser"] B["📱 Mobile Browser"] C["📷 Camera/Scanner"]
    end

    space:3

    block:FRONTEND:3
        columns 1
        D["🎨 FRONTEND (React + TypeScript)"]
        E["Step 1: KEN Input | Step 2: Device Info | Step 3: ICCID Input | Step 4: CSP Check | Step 5: Complete"]
        F["Progress Bar + Validation + Error Display"]
    end

    space:3

    block:BACKEND:3
        columns 1
        G["⚙️ BACKEND (Node.js + Express)"]
        H["KEN Lookup API | CSP Validate API | CSP Change API"]
        I["Auth Token Cache | Database Cache"]
    end

    space:3

    block:DATA:2
        columns 1
        J["📊 Excel Database"]
        K["Equipment Sheet + CSP Profile Matching Sheet"]
    end

    block:API:1
        columns 1
        L["🌐 Vodafone M2M API"]
        M["Auth + Device Info + CSP Change"]
    end

    CLIENT --> FRONTEND
    FRONTEND --> BACKEND
    BACKEND --> DATA
    BACKEND --> API
```

## Simple Flow Diagram

```mermaid
flowchart TD
    START([🚀 Start]) --> STEP1

    subgraph STEP1["📝 STEP 1: Enter KEN"]
        S1A[Technician enters 8-digit KEN number]
        S1B{Is KEN valid?<br/>8 digits?}
        S1C[❌ Show error:<br/>Must be 8 digits]
        S1A --> S1B
        S1B -->|No| S1C --> S1A
    end

    STEP1 -->|Yes| LOOKUP

    subgraph LOOKUP["🔍 Database Lookup"]
        L1[Search KEN in Excel Database]
        L2{KEN Found?}
        L3[❌ Error: KEN not found.<br/>Check the number.]
        L1 --> L2
        L2 -->|No| L3 --> STEP1
    end

    LOOKUP -->|Yes| STEP2

    subgraph STEP2["📋 STEP 2: Verify Device"]
        S2A[Display device info:<br/>KEN, Device Type, ICCID,<br/>KM Number, Country, Status]
        S2B{Multiple<br/>device types?}
        S2C[Select device type from dropdown]
        S2D[Single type pre-selected]
        S2A --> S2B
        S2B -->|Yes| S2C
        S2B -->|No| S2D
    end

    STEP2 --> STEP3

    subgraph STEP3["📱 STEP 3: Enter SIM ICCID"]
        S3A{Scan or Type?}
        S3B[📷 Scan barcode with camera]
        S3C[⌨️ Type 20-digit ICCID]
        S3D{Is ICCID valid?<br/>20 digits?}
        S3E[❌ Must be 20 digits]
        S3A -->|Scan| S3B --> S3D
        S3A -->|Type| S3C --> S3D
        S3D -->|No| S3E --> S3A
    end

    STEP3 -->|Yes| STEP4

    subgraph STEP4["✅ STEP 4: Validate CSP"]
        S4A[Call Vodafone API<br/>Get current CSP]
        S4B[Compare with expected CSP<br/>from database]
        S4C{CSP Matches?}
        S4D[✅ SIM is ready!]
        S4E[⚠️ CSP Mismatch!]
        S4F{Choose Option}
        S4G[Option 1: Change CSP<br/>via Vodafone API]
        S4H[Option 2: Try different SIM<br/>Go back to Step 3]
        S4A --> S4B --> S4C
        S4C -->|Yes| S4D
        S4C -->|No| S4E --> S4F
        S4F -->|Change CSP| S4G
        S4F -->|New SIM| S4H --> STEP3
    end

    S4D --> STEP5
    S4G -->|Success| STEP5

    subgraph STEP5["🎉 STEP 5: Complete"]
        S5A[Display summary:<br/>KEN, Device Type, Country,<br/>KM Number, New SIM ICCID]
        S5B[Start New Session]
        S5A --> S5B
    end

    S5B --> START
```

## Technology Stack Block Diagram

```mermaid
flowchart LR
    subgraph USER["👤 User"]
        U1[Desktop]
        U2[Mobile Phone]
    end

    subgraph FE["🎨 Frontend"]
        direction TB
        F1[React 18]
        F2[TypeScript]
        F3[Tailwind CSS]
        F4[Vite]
        F5[html5-qrcode]
        F6[axios]
    end

    subgraph BE["⚙️ Backend"]
        direction TB
        B1[Node.js]
        B2[Express]
        B3[TypeScript]
        B4[xlsx / SheetJS]
        B5[axios]
    end

    subgraph DB["📊 Data"]
        direction TB
        D1[Excel File]
        D2[Equipment Sheet]
        D3[CSP Profile Sheet]
    end

    subgraph EXT["🌐 External"]
        direction TB
        E1[Vodafone M2M API]
        E2[OAuth2 Auth]
        E3[Device Info]
        E4[CSP Change]
    end

    USER --> FE
    FE -->|Port 5173 → 3001| BE
    BE --> DB
    BE -->|HTTPS| EXT
```
