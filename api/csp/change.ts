import type { VercelRequest, VercelResponse } from '@vercel/node';
import { changeCSP } from '../_lib/vodafoneService';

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
}
