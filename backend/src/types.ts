export interface DeviceInfo {
  ken: string;
  deviceType: string;
  iccid: string;
  kmNumber: string;
  country: string;
  status: string;
}

export interface CSPProfileMatch {
  deviceType: string;
  country: string;
  expectedCSP: string;
  recommendedSIM: string;
}

export interface CSPValidationResult {
  matched: boolean;
  actualCSP: string;
  expectedCSP: string;
  recommendedSIM?: string;
  requiredCSPChange?: string;
  message: string;
}

export interface VodafoneTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface VodafoneDeviceResponse {
  customerServiceProfile: string;
  [key: string]: unknown;
}

export interface ApiError {
  error: string;
  details?: string;
}
