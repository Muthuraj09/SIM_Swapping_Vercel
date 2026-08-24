# Requirements Document

## Introduction

This document defines the requirements for the SIM Swapping Workflow Application — a responsive web application for KONE technicians to validate device details, look up SIM information, and manage CSP (Customer Service Profile) changes via the Vodafone M2M API. The application reads device data from a local Excel database and integrates with Vodafone's platform for SIM validation and CSP management.

## Glossary

- **KEN**: An 8-digit device identifier used to look up equipment in the KONE database.
- **ICCID**: Integrated Circuit Card Identifier — a 20-digit number uniquely identifying a SIM card.
- **CSP**: Customer Service Profile — a configuration profile assigned to a SIM on the Vodafone M2M platform.
- **KM Number**: KONE Machine Number associated with a device.
- **Device Type**: The type of KONE device (e.g., KSS, KDU).
- **Vodafone M2M API**: Vodafone's Machine-to-Machine API platform for SIM device management.

## Requirements

### Requirement 1: KEN Input and Validation (Step 1)

**User Story:** As a technician, I want to enter an 8-digit KEN number so that the system can identify the device I'm working on.

The application shall provide a text input field for entering the KEN number. The input must be validated to be exactly 8 digits. The Next button shall only be enabled when the KEN is valid.

#### Acceptance Criteria
- Text input field accepts only numeric characters
- Next button is disabled until exactly 8 digits are entered
- If fewer or more than 8 digits are entered, an inline message shows "KEN must be exactly 8 digits"
- Leading zeros are preserved (treated as string, not number)

### Requirement 2: KEN Database Lookup (Step 2)

**User Story:** As a technician, I want to see the device information for my KEN so that I can verify I'm working on the correct equipment.

After a valid KEN is submitted, the backend shall look up the KEN in the Excel database (Sheet1) and return all matching device records displaying: KEN, Device Type, ICCID, KM Number, Country, and Status.

#### Acceptance Criteria
- Backend reads from Excel file at configured path (C:\Users\k64154216\OneDrive - KONE Corporation\Desktop\Swapping Database)
- All matching records for the KEN are returned
- Displayed columns: KEN, Device Type, ICCID, KM Number, Country, Status
- Data is displayed in a readable table format

### Requirement 3: Multiple Device Type Selection (Step 2)

**User Story:** As a technician, I want to select the correct device type when a KEN has multiple devices so that the right CSP profile is used.

If a KEN has multiple device types, the application shall display all device types with a dropdown/select option. The Next button shall only be enabled after the user selects a device type.

#### Acceptance Criteria
- If KEN has one device type, it is shown pre-selected and Next is enabled
- If KEN has multiple device types, a select/dropdown lists all types
- Next button is disabled until a device type is selected
- Selected device type determines the CSP profile lookup in later steps

### Requirement 4: KEN Not Found Error

**User Story:** As a technician, I want to see a clear error if my KEN doesn't exist so that I can correct the number.

If the KEN number is not found in the database, the application shall display an error message and prevent progression.

#### Acceptance Criteria
- Error message: "KEN number not found. Check the number and try again."
- User remains on Step 1
- User can clear and re-enter a different KEN number
- No blank screen or unhandled error states

### Requirement 5: Device Information Display

**User Story:** As a technician, I want to verify the device details are correct before proceeding with the SIM swap.

The application shall display the fetched device information clearly so the technician can verify before proceeding.

#### Acceptance Criteria
- Information shown: KEN, Device Type, ICCID, KM Number, Country, Status
- Display uses a clean table or card layout
- All values from the database are shown without truncation
- User clicks Next to confirm and proceed after verification

### Requirement 6: SIM ICCID Input (Step 3)

**User Story:** As a technician, I want to enter the new SIM card's 20-digit ICCID so that the system can validate its CSP profile.

The application shall provide a text input field for the SIM ICCID. The input must be validated to be exactly 20 digits. The Next button shall only be enabled when the ICCID is valid.

#### Acceptance Criteria
- Text input field accepts only numeric characters
- Next button is disabled until exactly 20 digits are entered
- If fewer than 20 digits are entered, the message shows "SIM ICCID must be exactly 20 digits"
- Field can be auto-filled by the barcode scanner

### Requirement 7: Barcode Scanning for ICCID (Step 3)

**User Story:** As a technician in the field, I want to scan the SIM barcode instead of typing 20 digits so that I can work faster and avoid errors.

The mobile interface shall provide a Scan button that uses the device camera to read the SIM barcode and auto-fill the ICCID field.

#### Acceptance Criteria
- Scan button is visible on mobile devices with camera support
- Tapping Scan opens the camera viewfinder
- Successfully scanned barcode value fills the ICCID input field
- After scanning, the 20-digit validation still applies
- Manual input remains available as fallback
- Desktop users see only the manual input field

### Requirement 8: Vodafone API Authentication (Step 4)

**User Story:** As a system, I need to authenticate with the Vodafone M2M API so that I can query device information and manage CSP profiles.

The backend shall authenticate with the Vodafone M2M API using OAuth2 password grant to obtain an access token.

#### Acceptance Criteria
- POST to https://api.m2m.vodafone.com/m2m/v2/oauth2/access-token
- Parameters: grant_type=password, scope=M2M_DEVICES_ALL, username=dsl2support, password=Kone%012024, customerId=544
- Basic Auth header with API User and Password
- Access token is cached until expiry
- Authentication failure shows user-friendly error message

### Requirement 9: CSP Profile Retrieval and Validation (Step 4)

**User Story:** As a technician, I want the system to automatically check if the new SIM has the correct CSP profile for my device type and country.

The backend shall call GET https://api.m2m.vodafone.com/m2m/v1/devices/{SIM_ICCID} using the Bearer token, extract the customerServiceProfile field, and compare it against the expected CSP from the "CSP Profile Matching" sheet (Sheet2) in the database.

#### Acceptance Criteria
- API is called with the ICCID entered/scanned in Step 3
- customerServiceProfile is extracted from the API response
- Expected CSP is looked up in Sheet2 by device type and country (from Step 2)
- If CSP matches expected: display success and allow progression
- If CSP does not match: display mismatch details and recommended action

### Requirement 10: CSP Change on Mismatch

**User Story:** As a technician, I want the system to automatically change the CSP to the correct profile when a mismatch is detected.

If the CSP does not match the expected profile, the backend shall call the Vodafone API to change the CSP according to the device type. The required CSP values are available in the database.

#### Acceptance Criteria
- CSP change is triggered automatically when mismatch detected
- New CSP value comes from the database (Sheet2) based on device type and country
- API call uses the Bearer token from authentication
- Success: display "CSP changed successfully" and allow progression
- Failure: display specific error with retry option

### Requirement 11: CSP Change Without Matching SIM

**User Story:** As a technician, if I don't have a SIM with the correct CSP, I want the system to change the CSP on the available SIM.

If the user does not have a SIM ICCID with matching CSP, the system shall call the API to change the CSP according to the device type.

#### Acceptance Criteria
- System recommends which CSP profile is needed (from database)
- CSP change API is called with the entered SIM ICCID and required CSP
- Success/failure feedback is displayed to the user
- Information about required CSP is read from the database

### Requirement 12: Scanner Graceful Degradation

**User Story:** As a technician on a device without a camera, I want to still complete the workflow by typing the ICCID manually.

When the scanner is unavailable (no camera, permission denied, desktop browser), the application shall provide manual text input without blocking the workflow.

#### Acceptance Criteria
- Manual input field is always present
- Camera permission denial shows friendly message and keeps manual input active
- Desktop users see only the manual input field
- Workflow can be completed entirely without scanning

### Requirement 13: Error Handling and User Feedback

**User Story:** As a technician, I want clear error messages at every step so that I know what went wrong and how to fix it.

The application shall provide descriptive error messages for all failure scenarios and never show blank screens or technical error codes.

#### Acceptance Criteria
- KEN not found: "KEN number not found. Check the number and try again."
- Vodafone API failure: "Unable to connect to Vodafone service. Please try again later."
- Device not found in Vodafone: "SIM ICCID not found in Vodafone system. Verify the number."
- CSP change failure: specific error with retry option
- Database unavailable: "Database unavailable. Contact administrator."

### Requirement 14: Responsive Mobile Layout

**User Story:** As a technician, I want the application to work on my phone so that I can use it in the field alongside the equipment.

The application shall be fully responsive and usable on mobile devices (320px–768px) and desktop (≥1024px).

#### Acceptance Criteria
- Layout adapts between mobile and desktop viewports
- All buttons and inputs are touch-friendly (minimum 44px tap targets)
- No horizontal scrolling on any viewport
- Scanner viewfinder is optimized for mobile screen sizes

### Requirement 15: Progress Indicator

**User Story:** As a technician, I want to see which step I'm on so that I know how far along the process is.

The application shall display a progress indicator showing the current step and total steps.

#### Acceptance Criteria
- Progress indicator visible on all steps
- Current step is highlighted
- Completed steps are visually distinct from future steps
- Step labels describe the action (e.g., "Enter KEN", "Verify Device", "Scan SIM", "Validate CSP", "Complete")
