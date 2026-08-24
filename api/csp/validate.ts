import type { VercelRequest, VercelResponse } from '@vercel/node';
import { loadDatabase, getExpectedCSP, isDatabaseLoaded } from '../_lib/databaseService';
import { getDeviceInfo } from '../_lib/vodafoneService';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Ensure database is loaded
  if (!isDatabaseLoaded()) {
    loadDatabase();
  }

  const { simIccid, deviceType, country } = req.body;

  // Validate inputs
  if (!simIccid || typeof simIccid !== 'string') {
    return res.status(400).json({ error: 'SIM ICCID is required' });
  }

  const iccidTrimmed = simIccid.trim();
  if (!/^\d{20}$/.test(iccidTrimmed)) {
    return res.status(400).json({ error: 'SIM ICCID must be exactly 20 digits' });
  }

  if (!deviceType || typeof deviceType !== 'string') {
    return res.status(400).json({ error: 'Device type is required' });
  }

  if (!country || typeof country !== 'string') {
    return res.status(400).json({ error: 'Country is required' });
  }

  if (!isDatabaseLoaded()) {
    return res.status(503).json({ error: 'Database unavailable. Contact administrator.' });
  }

  try {
    // Step 1: Get device info from Vodafone API
    const vodafoneDevice = await getDeviceInfo(iccidTrimmed);
    const actualCSP = vodafoneDevice.customerServiceProfile || '';

    // Step 2: Look up expected CSP from database
    const expectedProfile = getExpectedCSP(deviceType.trim(), country.trim());

    if (!expectedProfile) {
      return res.json({
        matched: false,
        actualCSP,
        expectedCSP: '',
        message: `No CSP profile found for device type "${deviceType}" in country "${country}". Please contact administrator.`,
      });
    }

    // Step 3: Compare CSP
    if (actualCSP === expectedProfile.expectedCSP) {
      return res.json({
        matched: true,
        actualCSP,
        expectedCSP: expectedProfile.expectedCSP,
        message: 'CSP profile matches. SIM is ready for use.',
      });
    }

    // CSP does not match
    return res.json({
      matched: false,
      actualCSP,
      expectedCSP: expectedProfile.expectedCSP,
      recommendedSIM: expectedProfile.recommendedSIM || undefined,
      requiredCSPChange: expectedProfile.expectedCSP,
      message: `CSP mismatch. Current: "${actualCSP}", Expected: "${expectedProfile.expectedCSP}". CSP change is required.`,
    });
  } catch (error: any) {
    return res.status(502).json({ error: error.message || 'CSP validation failed' });
  }
}
