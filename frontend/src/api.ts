import axios from 'axios';
import { KENLookupResponse, CSPValidationResult, CSPChangeResponse } from './types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Look up device information by KEN number.
 */
export async function lookupKEN(ken: string): Promise<KENLookupResponse> {
  const response = await api.post<KENLookupResponse>('/ken/lookup', { ken });
  return response.data;
}

/**
 * Validate CSP profile for a SIM ICCID.
 */
export async function validateCSP(
  simIccid: string,
  deviceType: string,
  country: string
): Promise<CSPValidationResult> {
  const response = await api.post<CSPValidationResult>('/csp/validate', {
    simIccid,
    deviceType,
    country,
  });
  return response.data;
}

/**
 * Change CSP profile for a SIM ICCID.
 */
export async function changeCSP(simIccid: string, newCsp: string): Promise<CSPChangeResponse> {
  const response = await api.post<CSPChangeResponse>('/csp/change', {
    simIccid,
    newCsp,
  });
  return response.data;
}

/**
 * Extract error message from API error response.
 */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.error) {
      return error.response.data.error;
    }
    if (error.code === 'ERR_NETWORK') {
      return 'Connection lost. Please check your network and try again.';
    }
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Please try again.';
    }
  }
  return 'An unexpected error occurred. Please try again.';
}
