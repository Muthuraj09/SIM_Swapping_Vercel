import { Router, Request, Response } from 'express';
import { getExpectedCSP, isDatabaseLoaded } from '../services/databaseService';
import { getDeviceInfo, changeCSP } from '../services/vodafoneService';
import { CSPValidationResult } from '../types';

const router = Router();

/**
 * POST /api/csp/validate
 * Validate CSP profile for a SIM ICCID against the expected profile.
 * Body: { simIccid: string, deviceType: string, country: string }
 */
router.post('/validate', async (req: Request, res: Response) => {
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

    // Step 2: Look up expected CSP from database (Sheet2)
    const expectedProfile = getExpectedCSP(deviceType.trim(), country.trim());

    if (!expectedProfile) {
      return res.json({
        matched: false,
        actualCSP,
        expectedCSP: '',
        message: `No CSP profile found for device type "${deviceType}" in country "${country}". Please contact administrator.`,
      } as CSPValidationResult);
    }

    // Step 3: Compare CSP
    if (actualCSP === expectedProfile.expectedCSP) {
      return res.json({
        matched: true,
        actualCSP,
        expectedCSP: expectedProfile.expectedCSP,
        message: 'CSP profile matches. SIM is ready for use.',
      } as CSPValidationResult);
    }

    // CSP does not match
    return res.json({
      matched: false,
      actualCSP,
      expectedCSP: expectedProfile.expectedCSP,
      recommendedSIM: expectedProfile.recommendedSIM || undefined,
      requiredCSPChange: expectedProfile.expectedCSP,
      message: `CSP mismatch. Current: "${actualCSP}", Expected: "${expectedProfile.expectedCSP}". CSP change is required.`,
    } as CSPValidationResult);
  } catch (error: any) {
    return res.status(502).json({ error: error.message || 'CSP validation failed' });
  }
});

/**
 * POST /api/csp/change
 * Change the CSP profile for a SIM ICCID.
 * Body: { simIccid: string, newCsp: string }
 */
router.post('/change', async (req: Request, res: Response) => {
  const { simIccid, newCsp } = req.body;

  // Validate inputs
  if (!simIccid || typeof simIccid !== 'string') {
    return res.status(400).json({ error: 'SIM ICCID is required' });
  }

  const iccidTrimmed = simIccid.trim();
  if (!/^\d{20}$/.test(iccidTrimmed)) {
    return res.status(400).json({ error: 'SIM ICCID must be exactly 20 digits' });
  }

  if (!newCsp || typeof newCsp !== 'string') {
    return res.status(400).json({ error: 'New CSP profile is required' });
  }

  try {
    const success = await changeCSP(iccidTrimmed, newCsp.trim());

    if (success) {
      return res.json({
        success: true,
        message: 'CSP changed successfully.',
        simIccid: iccidTrimmed,
        newCsp: newCsp.trim(),
      });
    }

    return res.status(500).json({ error: 'CSP change failed. Please try again.' });
  } catch (error: any) {
    return res.status(502).json({ error: error.message || 'CSP change failed' });
  }
});

export default router;
