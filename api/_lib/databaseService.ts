import * as XLSX from 'xlsx';
import * as path from 'path';

interface DeviceInfo {
  ken: string;
  deviceType: string;
  iccid: string;
  kmNumber: string;
  country: string;
  status: string;
}

interface CSPProfileMatch {
  deviceType: string;
  country: string;
  expectedCSP: string;
  recommendedSIM: string;
}

let deviceData: DeviceInfo[] = [];
let cspProfiles: CSPProfileMatch[] = [];
let databaseLoaded = false;

/**
 * Load the Excel database.
 * In Vercel, the file is bundled in the project under /data/database.xlsx
 */
export function loadDatabase(): void {
  // In Vercel serverless, use the bundled file from project root /data folder
  const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'database.xlsx');

  if (!dbPath) {
    console.error('DATABASE_PATH not set and default path not found');
    return;
  }

  try {
    const workbook = XLSX.readFile(dbPath);

    // Parse "Equipment" sheet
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

    // Parse "CSP Profile Matching" sheet
    const cspSheet = workbook.Sheets['CSP Profile Matching'];
    if (cspSheet) {
      const rawCSP = XLSX.utils.sheet_to_json<unknown[]>(cspSheet, { header: 1 });
      parseCSPProfileMatrix(rawCSP as string[][]);
      console.log(`Loaded ${cspProfiles.length} CSP profile mappings`);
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

function parseCSPProfileMatrix(data: string[][]): void {
  if (data.length < 8) {
    console.error('CSP Profile Matching sheet has insufficient rows');
    return;
  }

  const partNumbers = data[0] || [];
  const vfDescriptions = data[1] || [];
  const additionalTypes1 = data[2] || [];
  const additionalTypes2 = data[3] || [];
  const additionalTypes3 = data[4] || [];
  const additionalSpec = data[7] || [];
  const whereUsed = data[8] || [];

  cspProfiles = [];

  for (let col = 1; col < partNumbers.length; col++) {
    const partNumber = String(partNumbers[col] || '').trim();
    const cspName = String(additionalSpec[col] || '').trim();

    if (!partNumber || !cspName) continue;

    const deviceTypes: string[] = [];

    const addType = (val: unknown) => {
      const s = String(val || '').trim();
      if (s && s !== 'null') {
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

    for (const deviceType of deviceTypes) {
      cspProfiles.push({
        deviceType,
        country: '',
        expectedCSP: cspName,
        recommendedSIM: partNumber,
      });
    }
  }
}

export function isDatabaseLoaded(): boolean {
  return databaseLoaded;
}

export function lookupByKEN(ken: string): DeviceInfo[] {
  return deviceData.filter((device) => device.ken === ken);
}

export function getExpectedCSP(deviceType: string, country: string): CSPProfileMatch | undefined {
  const deviceTypeLower = deviceType.toLowerCase().trim();

  let match = cspProfiles.find(
    (profile) => profile.deviceType.toLowerCase() === deviceTypeLower
  );

  if (match) return match;

  match = cspProfiles.find(
    (profile) => {
      const profileType = profile.deviceType.toLowerCase();
      return profileType.includes(deviceTypeLower) || deviceTypeLower.includes(profileType);
    }
  );

  return match;
}

export function getAllCSPProfiles(): CSPProfileMatch[] {
  return cspProfiles;
}
