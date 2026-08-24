# Design Document: SIM Swapping Workflow Application

## Overview

This document describes the design of a web application for KONE technicians to manage SIM swapping workflows. The application guides users through a step-by-step process to validate device details (KEN), look up device information, scan/enter new SIM ICCID numbers, validate CSP (Customer Service Profile) against the Vodafone M2M API, and perform CSP changes when necessary.

The system uses a React frontend (TypeScript), a Node.js/Express backend (TypeScript), and reads device data from a local Excel database file. It integrates with the Vodafone M2M API for SIM device history and CSP management.

## Architecture

```mermaid
graph TD
    subgraph Client Layer
        A[Web Browser - Desktop]
        B[Web Browser - Mobile]
    end

    subgraph Frontend - React
        C[Step Wizard UI]
        D[Scanner Module - Camera API]
    end

    subgraph Backend - Node.js/Express
        E[API Router]
        F[KEN Lookup Service]
        G[Vodafone M2M Service]
        H[CSP Validation Service]
    end

    subgraph Data Sources
        I[Excel Database - Swapping Database]
        J[Vodafone M2M API]
    end

    A --> C
    B --> C
    B --> D
    D --> C
    C -->|REST API| E
    E --> F
    E --> G
    E --> H
    F --> I
    H --> I
    G --> J
end
```

## Sequence Diagrams

### Main Workflow - Happy Path

```mermaid
sequenceDiagram
    participant U as Technician
    participant FE as Frontend
    participant API as Backend API
    participant DB as Excel Database
    participant VF as Vodafone M2M API

    U->>FE: Enter 8-digit KEN number
    FE->>FE: Validate 8 digits (client-side)
    FE->>API: POST /api/ken/lookup {ken}
    API->>DB: Find KEN in Sheet1
    DB-->>API: Device records (KEN, Device Type, ICCID, KM Number, Country, Status)
    API-->>FE: Device list
    FE->>U: Display device information with select

    U->>FE: Select device type, click Next
    U->>FE: Enter/Scan 20-digit SIM ICCID
    FE->>FE: Validate 20 digits (client-side)

    FE->>API: POST /api/vodafone/validate-csp {simIccid, ken, deviceType, country}
    API->>VF: POST /oauth2/access-token
    VF-->>API: access_token
    API->>VF: GET /devices/{simIccid}
    VF-->>API: Device info with customerServiceProfile
    API->>DB: Look up CSP in Sheet2 (CSP Profile Matching)
    DB-->>API: Expected CSP for device type/country

    alt CSP Matches
        API-->>FE: {matched: true, csp: "..."}
        FE->>U: CSP validated, proceed
    else CSP Does Not Match
        API-->>FE: {matched: false, recommendedSim: "...", requiredCsp: "..."}
        FE->>U: Show mismatch, recommend correct SIM/CSP
        API->>VF: Change CSP API call
        VF-->>API: CSP changed
        API-->>FE: CSP change result
    end

    FE->>U: Workflow complete
```

### KEN Not Found Flow

```mermaid
sequenceDiagram
    participant U as Technician
    participant FE as Frontend
    participant API as Backend API
    participant DB as Excel Database

    U->>FE: Enter 8-digit KEN number
    FE->>API: POST /api/ken/lookup {ken}
    API->>DB: Find KEN in Sheet1
    DB-->>API: Not found
    API-->>FE: 404 {error: "KEN number not found. Check the number and try again."}
    FE->>U: Display error message
```

### Mobile Scanner Flow

```mermaid
sequenceDiagram
    participant U as Technician (Mobile)
    participant CAM as Camera API
    participant FE as Frontend

    U->>FE: Tap "Scan" button (Step 3)
    FE->>CAM: Request camera access
    CAM-->>FE: Camera stream
    FE->>FE: Detect barcode
    FE-->>U: Display scanned ICCID value (20 digits)
    FE->>FE: Validate 20 digits
    U->>FE: Confirm and proceed
```

## Components and Interfaces

### Component 1: Frontend - Step Wizard UI

**Purpose**: Renders the step-by-step SIM swapping workflow, manages navigation state, enforces client-side validations.

```pascal
INTERFACE StepWizardUI
  renderStep(stepNumber: Integer, stepData: StepData): View
  validateKEN(ken: String): Boolean  -- must be exactly 8 digits
  validateICCID(iccid: String): Boolean  -- must be exactly 20 digits
  displayDeviceList(devices: List<DeviceInfo>): View
  displayCSPResult(result: CSPValidationResult): View
  enableNextButton(enabled: Boolean): Void
  displayError(message: String): Void
END INTERFACE
```

**Responsibilities**:
- Step 1: KEN input with 8-digit validation, enable Next only when valid
- Step 2: Display fetched device info, show device type selector if multiple, enable Next on selection
- Step 3: ICCID input (20 digits) or barcode scan, enable Next only when valid
- Step 4: Display CSP validation result, handle match/mismatch flows
- Step 5: Show completion summary

### Component 2: Frontend - Scanner Module

**Purpose**: Provides barcode scanning for SIM ICCID on mobile devices.

```pascal
INTERFACE ScannerModule
  initializeCamera(): CameraStream
  startScanning(): Void
  stopScanning(): Void
  onScanResult(callback: Function): Void
  isScannerAvailable(): Boolean
END INTERFACE
```

**Responsibilities**:
- Detect mobile device and camera availability
- Scan barcode to capture 20-digit ICCID
- Auto-fill the ICCID field with scanned value
- Fall back to manual input when scanner unavailable

### Component 3: Backend - KEN Lookup Service

**Purpose**: Reads the Excel database and looks up device information by KEN number.

```pascal
INTERFACE KENLookupService
  lookupByKEN(ken: String): List<DeviceInfo>
  getDeviceTypes(ken: String): List<String>
  loadDatabase(filePath: String): Void
END INTERFACE
```

**Responsibilities**:
- Read Excel file (Sheet1) at configured path
- Find all rows matching the KEN number
- Return device details: KEN, Device Type, ICCID, KM Number, Country, Status
- Return 404 error if KEN not found

### Component 4: Backend - Vodafone M2M Service

**Purpose**: Handles authentication and API calls to the Vodafone M2M platform.

```pascal
INTERFACE VodafoneM2MService
  getAccessToken(): String
  getDeviceInfo(simIccid: String, token: String): DeviceInfo
  changeCSP(simIccid: String, newCsp: String, token: String): Result
END INTERFACE
```

**Responsibilities**:
- Authenticate with Vodafone OAuth2 (grant_type: password)
- Fetch device information by SIM ICCID
- Extract customerServiceProfile from response
- Call CSP change API when needed
- Handle API errors and timeouts

### Component 5: Backend - CSP Validation Service

**Purpose**: Validates the device's CSP against the expected profile from the database.

```pascal
INTERFACE CSPValidationService
  validateCSP(actualCsp: String, deviceType: String, country: String): CSPValidationResult
  getRecommendedCSP(deviceType: String, country: String): String
  getRecommendedSIM(deviceType: String, country: String): String
END INTERFACE
```

**Responsibilities**:
- Read CSP Profile Matching sheet (Sheet2) from Excel database
- Compare actual CSP from Vodafone API against expected CSP
- If mismatch: determine correct CSP and recommend SIM
- Provide CSP change parameters based on device type and country

## Data Models

### Model 1: DeviceInfo (from Excel Sheet1)

```pascal
STRUCTURE DeviceInfo
  ken: String               -- 8-digit KEN number
  deviceType: String        -- Device type (e.g., KSS, KDU, etc.)
  iccid: String             -- Current SIM ICCID
  kmNumber: String          -- KM Number
  country: String           -- Country code/name
  status: String            -- Device status
END STRUCTURE
```

**Validation Rules**:
- `ken` must be exactly 8 digits
- All fields are read from the Excel database

### Model 2: CSPProfileMatch (from Excel Sheet2)

```pascal
STRUCTURE CSPProfileMatch
  deviceType: String        -- Device type
  country: String           -- Country
  expectedCSP: String       -- Expected Customer Service Profile
  recommendedSIM: String    -- Recommended SIM ICCID if mismatch
  cspChangeEndpoint: String -- API endpoint/params for CSP change
END STRUCTURE
```

**Validation Rules**:
- Combination of deviceType + country determines expected CSP
- recommendedSIM provides fallback when current SIM has wrong CSP

### Model 3: CSPValidationResult

```pascal
STRUCTURE CSPValidationResult
  matched: Boolean
  actualCSP: String
  expectedCSP: String
  recommendedSIM: String    -- NULL if matched
  requiredCSPChange: String -- NULL if matched
  message: String
END STRUCTURE
```

### Model 4: VodafoneAuthToken

```pascal
STRUCTURE VodafoneAuthToken
  accessToken: String
  expiresIn: Integer
  tokenType: String         -- "Bearer"
END STRUCTURE
```

## Algorithmic Pseudocode

### Main Processing Algorithm - KEN Lookup

```pascal
ALGORITHM lookupKEN(kenNumber)
INPUT: kenNumber of type String
OUTPUT: result of type List<DeviceInfo> OR Error

BEGIN
  -- Validate KEN format
  IF LENGTH(kenNumber) ≠ 8 OR NOT isAllDigits(kenNumber) THEN
    RETURN Error("KEN must be exactly 8 digits")
  END IF

  -- Load Excel database
  workbook ← loadExcel("C:\Users\k64154216\OneDrive - KONE Corporation\Desktop\Swapping Database")
  sheet1 ← workbook.getSheet("Sheet1")

  -- Search for KEN
  devices ← FILTER sheet1.rows WHERE row.KEN = kenNumber

  IF devices IS EMPTY THEN
    RETURN Error("KEN number not found. Check the number and try again.")
  END IF

  -- Map to DeviceInfo objects
  result ← MAP devices TO DeviceInfo(
    ken: row.KEN,
    deviceType: row.DeviceType,
    iccid: row.ICCID,
    kmNumber: row.KMNumber,
    country: row.Country,
    status: row.Status
  )

  RETURN result
END
```

**Preconditions:**
- Excel file exists at configured path
- Sheet1 contains columns: KEN, Device Type, ICCID, KM Number, Country, Status

**Postconditions:**
- Returns list of DeviceInfo if KEN found (may have multiple entries for different device types)
- Returns descriptive error if KEN not found or invalid format

---

### CSP Validation Algorithm

```pascal
ALGORITHM validateCSP(simIccid, deviceType, country)
INPUT: simIccid of type String, deviceType of type String, country of type String
OUTPUT: result of type CSPValidationResult

BEGIN
  -- Step 1: Get Vodafone access token
  token ← getVodafoneAccessToken()

  -- Step 2: Get device info from Vodafone
  deviceInfo ← callVodafoneAPI("GET", "/devices/" + simIccid, token)
  actualCSP ← deviceInfo.customerServiceProfile

  -- Step 3: Look up expected CSP from database (Sheet2)
  workbook ← loadExcel(DATABASE_PATH)
  sheet2 ← workbook.getSheet("CSP Profile Matching")
  expectedRow ← FIND sheet2.rows WHERE row.deviceType = deviceType AND row.country = country

  IF expectedRow IS NULL THEN
    RETURN CSPValidationResult(
      matched: false,
      message: "No CSP profile found for device type: " + deviceType + " in country: " + country
    )
  END IF

  expectedCSP ← expectedRow.expectedCSP

  -- Step 4: Compare
  IF actualCSP = expectedCSP THEN
    RETURN CSPValidationResult(
      matched: true,
      actualCSP: actualCSP,
      expectedCSP: expectedCSP,
      message: "CSP profile matches. Proceed."
    )
  ELSE
    RETURN CSPValidationResult(
      matched: false,
      actualCSP: actualCSP,
      expectedCSP: expectedCSP,
      recommendedSIM: expectedRow.recommendedSIM,
      requiredCSPChange: expectedCSP,
      message: "CSP mismatch. Current: " + actualCSP + ", Expected: " + expectedCSP
    )
  END IF
END
```

**Preconditions:**
- `simIccid` is a valid 20-digit ICCID
- `deviceType` and `country` are non-empty strings from Step 2
- Vodafone API credentials are configured
- Sheet2 "CSP Profile Matching" exists in the database

**Postconditions:**
- Returns matched=true if CSP aligns with expected profile
- Returns matched=false with recommendation details if CSP mismatches

---

### Vodafone Authentication Algorithm

```pascal
ALGORITHM getVodafoneAccessToken()
INPUT: none
OUTPUT: accessToken of type String

BEGIN
  response ← HTTP_POST("https://api.m2m.vodafone.com/m2m/v2/oauth2/access-token",
    headers: {
      "Authorization": "Basic " + BASE64(apiUser + ":" + apiPassword),
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: {
      grant_type: "password",
      scope: "M2M_DEVICES_ALL",
      username: "dsl2support",
      password: "Kone%012024",
      customerId: "544"
    }
  )

  IF response.status ≠ 200 THEN
    RAISE Error("Vodafone authentication failed: " + response.statusText)
  END IF

  RETURN response.body.access_token
END
```

**Preconditions:**
- Vodafone API is reachable
- Credentials are valid

**Postconditions:**
- Returns a valid Bearer token for subsequent API calls
- Raises error if authentication fails

---

### CSP Change Algorithm

```pascal
ALGORITHM changeCSP(simIccid, newCsp, token)
INPUT: simIccid of type String, newCsp of type String, token of type String
OUTPUT: result of type Boolean

BEGIN
  response ← HTTP_PUT("https://api.m2m.vodafone.com/m2m/v1/devices/" + simIccid,
    headers: {
      "Authorization": "Bearer " + token,
      "Content-Type": "application/json"
    },
    body: {
      customerServiceProfile: newCsp
    }
  )

  IF response.status = 200 OR response.status = 202 THEN
    RETURN true
  ELSE
    RAISE Error("CSP change failed: " + response.body.message)
  END IF
END
```

**Preconditions:**
- `token` is a valid, non-expired Bearer token
- `simIccid` is a valid 20-digit ICCID
- `newCsp` is a valid CSP identifier from the database

**Postconditions:**
- Returns true if CSP change request was accepted
- Raises error with details if change fails

## Key Functions with Formal Specifications

### Function: validateKENFormat()

```pascal
PROCEDURE validateKENFormat(ken)
  INPUT: ken of type String
  OUTPUT: valid of type Boolean
```

**Preconditions:**
- `ken` is not null

**Postconditions:**
- Returns `true` if ken is exactly 8 characters and all are digits
- Returns `false` otherwise
- No side effects

---

### Function: validateICCIDFormat()

```pascal
PROCEDURE validateICCIDFormat(iccid)
  INPUT: iccid of type String
  OUTPUT: valid of type Boolean
```

**Preconditions:**
- `iccid` is not null

**Postconditions:**
- Returns `true` if iccid is exactly 20 characters and all are digits
- Returns `false` otherwise
- No side effects

---

### Function: getDevicesByKEN()

```pascal
PROCEDURE getDevicesByKEN(ken)
  INPUT: ken of type String (validated 8-digit)
  OUTPUT: devices of type List<DeviceInfo>
```

**Preconditions:**
- `ken` has passed format validation
- Excel database file is accessible

**Postconditions:**
- Returns list of all device records matching the KEN
- Returns empty list if no match (caller handles error message)
- Does not modify the database

## Example Usage

```pascal
SEQUENCE -- Complete SIM Swapping Workflow

  -- Step 1: Enter KEN
  ken ← User_Input("Enter 8-digit KEN number")
  IF LENGTH(ken) ≠ 8 OR NOT isAllDigits(ken) THEN
    DISPLAY "KEN must be exactly 8 digits"
    DISABLE NextButton
  ELSE
    ENABLE NextButton
  END IF

  -- Step 2: Fetch and display device info
  devices ← lookupKEN(ken)
  IF devices IS EMPTY THEN
    DISPLAY "KEN number not found. Check the number and try again."
    STOP
  END IF

  DISPLAY TABLE(devices: KEN, Device Type, ICCID, KM Number, Country, Status)

  IF LENGTH(devices) > 1 THEN
    selectedDevice ← User_Select("Select device type", devices)
  ELSE
    selectedDevice ← devices[0]
  END IF
  ENABLE NextButton

  -- Step 3: Enter/Scan SIM ICCID
  IF isScannerAvailable() THEN
    iccid ← scanBarcode()
  ELSE
    iccid ← User_Input("Enter 20-digit SIM ICCID")
  END IF

  IF LENGTH(iccid) ≠ 20 THEN
    DISPLAY "SIM ICCID must be exactly 20 digits"
    DISABLE NextButton
  ELSE
    ENABLE NextButton
  END IF

  -- Step 4: Validate CSP
  cspResult ← validateCSP(iccid, selectedDevice.deviceType, selectedDevice.country)

  IF cspResult.matched THEN
    DISPLAY "CSP profile matches. SIM is ready."
  ELSE
    DISPLAY "CSP mismatch. Changing CSP..."
    token ← getVodafoneAccessToken()
    changeCSP(iccid, cspResult.requiredCSPChange, token)
    DISPLAY "CSP changed successfully."
  END IF

  -- Step 5: Complete
  DISPLAY "SIM Swapping workflow completed successfully."

END SEQUENCE
```

## Correctness Properties

The following properties must hold for any valid execution of the workflow:

### Property 1: KEN Format Validation

The system shall only proceed past Step 1 if the KEN number is exactly 8 digits.

**Validates: Requirements 1, 4**

### Property 2: Device Data Integrity

The device information displayed in Step 2 must come from the Excel database and accurately reflect all records for the given KEN.

**Validates: Requirements 2, 5**

### Property 3: ICCID Format Validation

The system shall only proceed past Step 3 if the SIM ICCID is exactly 20 digits (entered or scanned).

**Validates: Requirements 3, 7**

### Property 4: CSP Validation Accuracy

The CSP comparison must use the exact customerServiceProfile value from the Vodafone API and compare against the exact expected value from Sheet2.

**Validates: Requirements 8, 9**

### Property 5: CSP Change Prerequisite

A CSP change API call shall only be made when the actual CSP does not match the expected CSP for the device type and country.

**Validates: Requirements 9, 10**

### Property 6: Scanner Graceful Degradation

If the scanner is unavailable, manual ICCID input must be available as fallback.

**Validates: Requirements 7, 12**

### Property 7: Error Visibility

If a KEN is not found or any validation fails, a clear error message must be displayed and progression must be blocked.

**Validates: Requirements 4, 13**

## Error Handling

### Error Scenario 1: KEN Not Found

**Condition**: User enters a valid 8-digit KEN that does not exist in the database
**Response**: Display "KEN number not found. Check the number and try again."
**Recovery**: User remains on Step 1 and can re-enter a different KEN

### Error Scenario 2: Invalid KEN Format

**Condition**: User enters fewer or more than 8 digits
**Response**: Next button remains disabled; inline message shows "KEN must be exactly 8 digits"
**Recovery**: User corrects the input

### Error Scenario 3: Invalid ICCID Format

**Condition**: User enters fewer than 20 digits for SIM ICCID
**Response**: Next button remains disabled; message shows "SIM ICCID must be exactly 20 digits"
**Recovery**: User corrects input or uses scanner

### Error Scenario 4: Vodafone API Authentication Failure

**Condition**: OAuth2 token request fails (invalid credentials, API down)
**Response**: Display "Unable to connect to Vodafone service. Please try again later."
**Recovery**: User can retry the step

### Error Scenario 5: Vodafone Device Not Found

**Condition**: GET /devices/{iccid} returns 404
**Response**: Display "SIM ICCID not found in Vodafone system. Verify the number."
**Recovery**: User goes back to re-enter/re-scan ICCID

### Error Scenario 6: CSP Change Failure

**Condition**: CSP change API call fails
**Response**: Display specific error from Vodafone API with retry option
**Recovery**: User can retry CSP change or escalate

### Error Scenario 7: Database File Not Accessible

**Condition**: Excel file at configured path cannot be read
**Response**: Display "Database unavailable. Contact administrator."
**Recovery**: System administrator must verify file path and permissions

## Testing Strategy

### Unit Testing Approach

- Test KEN format validation (8 digits, non-digits, empty)
- Test ICCID format validation (20 digits, short, long)
- Test Excel file reading and KEN lookup
- Test CSP matching logic with various device type/country combinations
- Mock Vodafone API responses for token and device info

### Integration Testing Approach

- End-to-end: valid KEN → device display → ICCID entry → CSP match
- End-to-end: valid KEN → ICCID entry → CSP mismatch → CSP change
- KEN not found flow
- Vodafone API error handling
- Multiple device types for single KEN

## Performance Considerations

- **Excel File Caching**: Load the Excel file once on server start and cache in memory; reload on request or periodically
- **Vodafone Token Caching**: Cache access token until expiry to avoid repeated auth calls
- **Response Time**: KEN lookup should respond within 100ms (in-memory); Vodafone API calls may take 1-3 seconds

## Security Considerations

- **Vodafone Credentials**: Store API credentials in environment variables, never in source code
- **ICCID Data**: Treat ICCID numbers as sensitive; do not log full values
- **Input Validation**: Validate all inputs server-side (KEN format, ICCID format) before processing
- **HTTPS**: All communication with Vodafone API uses HTTPS
- **File Access**: Backend must have read access to the Excel database file

## Dependencies

| Dependency | Purpose | Notes |
|---|---|---|
| React + TypeScript | Frontend UI framework | Responsive step wizard |
| Node.js + Express + TypeScript | Backend API server | REST endpoints |
| xlsx (SheetJS) | Read Excel database files | Parse .xlsx format |
| html5-qrcode | Barcode scanning on mobile | Camera-based scanner |
| axios | HTTP client for Vodafone API | Token and device calls |
| Tailwind CSS | Responsive styling | Mobile-first approach |
