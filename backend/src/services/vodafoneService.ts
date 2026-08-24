import axios from 'axios';
import { VodafoneTokenResponse, VodafoneDeviceResponse } from '../types';

let cachedToken: string | null = null;
let tokenExpiry: number = 0;

/**
 * Get Vodafone M2M API access token.
 * Caches the token until it expires.
 */
export async function getAccessToken(): Promise<string> {
  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && Date.now() < tokenExpiry - 60000) {
    return cachedToken;
  }

  const baseUrl = process.env.VODAFONE_API_BASE_URL || 'https://api.m2m.vodafone.com/m2m';
  const apiUser = process.env.VODAFONE_API_USER || '';
  const apiPassword = process.env.VODAFONE_API_PASSWORD || '';
  const username = process.env.VODAFONE_USERNAME || '';
  const password = process.env.VODAFONE_PASSWORD || '';
  const customerId = process.env.VODAFONE_CUSTOMER_ID || '';

  const authHeader = Buffer.from(`${apiUser}:${apiPassword}`).toString('base64');

  try {
    const response = await axios.post<VodafoneTokenResponse>(
      `${baseUrl}/v2/oauth2/access-token`,
      new URLSearchParams({
        grant_type: 'password',
        scope: 'M2M_DEVICES_ALL',
        username,
        password,
        customerId,
      }).toString(),
      {
        headers: {
          'Authorization': `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        timeout: 30000,
      }
    );

    cachedToken = response.data.access_token;
    tokenExpiry = Date.now() + (response.data.expires_in * 1000);

    console.log('Vodafone access token obtained successfully');
    return cachedToken;
  } catch (error: any) {
    console.error('Vodafone authentication failed:', error?.response?.data || error.message);
    throw new Error('Unable to connect to Vodafone service. Please try again later.');
  }
}

/**
 * Get device information from Vodafone M2M API by SIM ICCID.
 * Extracts customerServiceProfile from the response.
 */
export async function getDeviceInfo(simIccid: string): Promise<VodafoneDeviceResponse> {
  const token = await getAccessToken();
  const baseUrl = process.env.VODAFONE_API_BASE_URL || 'https://api.m2m.vodafone.com/m2m';

  try {
    const response = await axios.get(
      `${baseUrl}/v1/devices/${simIccid}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    const data = response.data;

    // Log the full response structure for debugging
    console.log('Vodafone API response keys:', Object.keys(data));
    console.log('Vodafone API full response:', JSON.stringify(data, null, 2).substring(0, 3000));

    // Extract customerServiceProfile - try multiple possible locations
    let csp = '';

    if (data.customerServiceProfile) {
      csp = data.customerServiceProfile;
    } else if (data.device?.customerServiceProfile) {
      csp = data.device.customerServiceProfile;
    } else if (data.devices?.[0]?.customerServiceProfile) {
      csp = data.devices[0].customerServiceProfile;
    } else if (data.customerServiceProfile !== undefined) {
      csp = String(data.customerServiceProfile || '');
    } else {
      // Deep search for the field in the response
      const cspValue = findNestedValue(data, 'customerServiceProfile');
      if (cspValue) {
        csp = String(cspValue);
      }
    }

    console.log('Extracted CSP:', csp || '(empty)');

    return {
      customerServiceProfile: csp,
      ...data,
    };
  } catch (error: any) {
    if (error?.response?.status === 404) {
      throw new Error('SIM ICCID not found in Vodafone system. Verify the number.');
    }
    console.error('Vodafone device lookup failed:', error?.response?.data || error.message);
    throw new Error('Unable to retrieve device information from Vodafone. Please try again later.');
  }
}

/**
 * Recursively search for a key in a nested object.
 */
function findNestedValue(obj: any, key: string): any {
  if (!obj || typeof obj !== 'object') return null;

  if (key in obj) return obj[key];

  for (const k of Object.keys(obj)) {
    const result = findNestedValue(obj[k], key);
    if (result !== null && result !== undefined) return result;
  }

  return null;
}

/**
 * Change the CSP (Customer Service Profile) for a device via Vodafone API.
 * Uses POST /v1/devices/{deviceId} with customerServiceProfile in the body.
 */
export async function changeCSP(simIccid: string, newCsp: string): Promise<boolean> {
  const token = await getAccessToken();
  const baseUrl = process.env.VODAFONE_API_BASE_URL || 'https://api.m2m.vodafone.com/m2m';

  console.log(`Attempting CSP change: ICCID=${simIccid}, newCSP=${newCsp}`);

  try {
    // Vodafone M2M API: PUT /v1/devices/{deviceId} with DeviceDetailsv4 wrapper
    const response = await axios.put(
      `${baseUrl}/v1/devices/${simIccid}`,
      {
        DeviceDetailsv4: {
          deviceId: simIccid,
          customerServiceProfile: newCsp,
        },
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    console.log('CSP change response status:', response.status);
    console.log('CSP change response:', JSON.stringify(response.data).substring(0, 500));

    if (response.status === 200 || response.status === 201 || response.status === 202) {
      console.log(`CSP changed successfully for ${simIccid} to ${newCsp}`);
      return true;
    }

    return false;
  } catch (error: any) {
    console.error('CSP change failed:', error?.response?.status, error?.response?.data || error.message);
    const errorMessage = error?.response?.data?.description || error?.response?.data?.message || 'CSP change failed. Please try again.';
    throw new Error(errorMessage);
  }
}
