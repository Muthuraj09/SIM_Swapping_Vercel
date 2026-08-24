export interface DeviceInfo {
  ken: string;
  deviceType: string;
  iccid: string;
  kmNumber: string;
  country: string;
  status: string;
}

export interface KENLookupResponse {
  ken: string;
  devices: DeviceInfo[];
  deviceTypes: string[];
  hasMultipleTypes: boolean;
}

export interface CSPValidationResult {
  matched: boolean;
  actualCSP: string;
  expectedCSP: string;
  recommendedSIM?: string;
  requiredCSPChange?: string;
  message: string;
}

export interface CSPChangeResponse {
  success: boolean;
  message: string;
  simIccid: string;
  newCsp: string;
}

export interface ApiErrorResponse {
  error: string;
  details?: string;
}
