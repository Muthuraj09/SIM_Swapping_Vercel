import type { VercelRequest, VercelResponse } from '@vercel/node';
import { loadDatabase, lookupByKEN, isDatabaseLoaded } from '../_lib/databaseService';

export default function handler(req: VercelRequest, res: VercelResponse) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Ensure database is loaded
  if (!isDatabaseLoaded()) {
    loadDatabase();
  }

  const { ken } = req.body;

  // Validate KEN format
  if (!ken || typeof ken !== 'string') {
    return res.status(400).json({ error: 'KEN number is required' });
  }

  const kenTrimmed = ken.trim();

  if (!/^\d{8}$/.test(kenTrimmed)) {
    return res.status(400).json({ error: 'KEN must be exactly 8 digits' });
  }

  if (!isDatabaseLoaded()) {
    return res.status(503).json({ error: 'Database unavailable. Contact administrator.' });
  }

  // Look up KEN
  const devices = lookupByKEN(kenTrimmed);

  if (devices.length === 0) {
    return res.status(404).json({ error: 'KEN number not found. Check the number and try again.' });
  }

  return res.json({
    ken: kenTrimmed,
    devices,
    deviceTypes: [...new Set(devices.map((d) => d.deviceType))],
    hasMultipleTypes: new Set(devices.map((d) => d.deviceType)).size > 1,
  });
}
