import * as XLSX from 'xlsx';
import { DeviceInfo, CSPProfileMatch } from '../types';

let deviceData: DeviceInfo[] = [];
let cspProfiles: CSPProfileMatch[] = [];
let databaseLoaded = false;

/**
 * Load the Excel database from the configured path.
 * Parses "Equipment" sheet (device info) and "CSP Profile Matching" sheet.
 */
export function loadDatabase(): void {
  const dbPath = process.env.DATABASE_PATH || '';

  if (!dbPath) {
    console.error('DATABASE_PATH environment variable is not set');
    return;
  }

  try {
    const workbook = XLSX.readFile(dbPath);

    // Parse "Equipment" sheet - Device Information
    const equipmentSheet = workbook.Sheets['Equipment'];
    if (equipmentSheet) {
      const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(equipmentSheet);

      deviceData = rawData.map((row) => ({
        ken: String(row['KEN'] || '').trim(),
        deviceType: String(row['Device Type'] || '').trim(),
        iccid: String(row['ICCID'] || '').trim(),
        kmNumber: String(row['KM Number'] || '').trim(),
        country: String(row['Country'] || '').trim(),
        status: String(row['Status'] || '').trim(),
      }));

      console.log(`Loaded ${deviceData.length} device records from Equipment sheet`);
    } else {
      console.error('Equipment sheet not found in workbook');
    }

    // Parse "CSP Profile Matching" sheet - Matrix format
    const cspSheet = workbook.Sheets['CSP Profile Matching'];
    if (cspSheet) {
      const rawCSP = XLSX.utils.sheet_to_json<unknown[]>(cspSheet, { header: 1 });
      parseCSPProfileMatrix(rawCSP as string[][]);
      console.log(`Loaded ${cspProfiles.length} CSP profile mappings from CSP Profile Matching sheet`);
    } else {
      console.error('CSP Profile Matching sheet not found in workbook');
    }

    databaseLoaded = true;
    console.log('Database loaded successfully');
  } catch (error) {
    console.error('Failed to load database:', error);
    databaseLoaded = false;
  }
}

/**
 * Parse the CSP Profile Matching matrix into structured data.
 * 
 * The sheet is structured as a matrix:
 * - Row 0: Part numbers (column headers) - e.g., KM50094600, KM50094601, ...
 * - Row 1: "VF Description" - Device types for each column
 * - Row 2-4: Additional device type variants (some columns have multiple device types)
 * - Row 5: "PIC" - Person in charge
 * - Row 6: "Description" - SIM description
 * - Row 7: "Additional Spec" - THE CSP PROFILE NAME (this is what we need)
 * - Row 8-9: "Where used" - Device/use case description
 * - Row 10: "PO text" - CSP text reference
 */
function parseCSPProfileMatrix(data: string[][]): void {
  if (data.length < 8) {
    console.error('CSP Profile Matching sheet has insufficient rows');
    return;
  }

  const partNumbers = data[0] || []; // Row 0: Part numbers (column headers)
  const vfDescriptions = data[1] || []; // Row 1: VF Description (device types)
  const additionalTypes1 = data[2] || []; // Row 2: Additional device type variants
  const additionalTypes2 = data[3] || []; // Row 3: More variants
  const additionalTypes3 = data[4] || []; // Row 4: More variants
  const additionalSpec = data[7] || []; // Row 7: CSP profile names (Additional Spec)
  const whereUsed = data[8] || []; // Row 8: Where used

  cspProfiles = [];

  // For each column (starting from index 1, since index 0 is "Part Number" label)
  for (let col = 1; col < partNumbers.length; col++) {
    const partNumber = String(partNumbers[col] || '').trim();
    const cspName = String(additionalSpec[col] || '').trim();

    if (!partNumber || !cspName) continue;

    // Collect all device types associated with this column
    const deviceTypes: string[] = [];

    const addType = (val: unknown) => {
      const s = String(val || '').trim();
      if (s && s !== 'null') {
        // Split on commas in case multiple types listed together
        s.split(',').forEach(t => {
          const trimmed = t.trim();
          if (trimmed) deviceTypes.push(trimmed);
        });
      }
    };

    addType(vfDescriptions[col]);
    addType(additionalTypes1[col]);
    addType(additionalTypes2[col]);
    addType(additionalTypes3[col]);
    addType(whereUsed[col]);

    // Create a CSP profile entry for each device type
    for (const deviceType of deviceTypes) {
      cspProfiles.push({
        deviceType,
        country: '', // CSP matching is by device type (not country-specific in this sheet)
        expectedCSP: cspName,
        recommendedSIM: partNumber,
      });
    }
  }

  // Log unique device types for debugging
  const uniqueTypes = [...new Set(cspProfiles.map(p => p.deviceType))];
  console.log('CSP device types found:', uniqueTypes.join(', '));
}

/**
 * Check if the database has been loaded successfully.
 */
export function isDatabaseLoaded(): boolean {
  return databaseLoaded;
}

/**
 * Look up devices by KEN number.
 * Returns all matching device records.
 */
export function lookupByKEN(ken: string): DeviceInfo[] {
  return deviceData.filter((device) => device.ken === ken);
}

/**
 * Get the expected CSP profile for a device type.
 * Uses fuzzy matching: checks if the device type from the equipment sheet
 * is contained in or matches any CSP profile device type.
 */
export function getExpectedCSP(deviceType: string, country: string): CSPProfileMatch | undefined {
  const deviceTypeLower = deviceType.toLowerCase().trim();

  // First try exact match
  let match = cspProfiles.find(
    (profile) => profile.deviceType.toLowerCase() === deviceTypeLower
  );

  if (match) return match;

  // Try partial match (device type contains or is contained in profile device type)
  match = cspProfiles.find(
    (profile) => {
      const profileType = profile.deviceType.toLowerCase();
      return profileType.includes(deviceTypeLower) || deviceTypeLower.includes(profileType);
    }
  );

  return match;
}

/**
 * Get all CSP profiles (for debugging/admin purposes).
 */
export function getAllCSPProfiles(): CSPProfileMatch[] {
  return cspProfiles;
}

/**
 * Reload the database from file.
 */
export function reloadDatabase(): void {
  deviceData = [];
  cspProfiles = [];
  databaseLoaded = false;
  loadDatabase();
}
