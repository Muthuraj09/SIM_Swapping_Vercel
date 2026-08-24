import { Router, Request, Response } from 'express';
import { lookupByKEN, isDatabaseLoaded } from '../services/databaseService';

const router = Router();

/**
 * POST /api/ken/lookup
 * Look up device information by KEN number.
 * Body: { ken: string }
 */
router.post('/lookup', (req: Request, res: Response) => {
  const { ken } = req.body;

  // Validate KEN format
  if (!ken || typeof ken !== 'string') {
    return res.status(400).json({ error: 'KEN number is required' });
  }

  const kenTrimmed = ken.trim();

  if (!/^\d{8}$/.test(kenTrimmed)) {
    return res.status(400).json({ error: 'KEN must be exactly 8 digits' });
  }

  // Check database availability
  if (!isDatabaseLoaded()) {
    return res.status(503).json({ error: 'Database unavailable. Contact administrator.' });
  }

  // Look up KEN
  const devices = lookupByKEN(kenTrimmed);

  if (devices.length === 0) {
    return res.status(404).json({ error: 'KEN number not found. Check the number and try again.' });
  }

  // Return device records
  return res.json({
    ken: kenTrimmed,
    devices,
    deviceTypes: [...new Set(devices.map((d) => d.deviceType))],
    hasMultipleTypes: new Set(devices.map((d) => d.deviceType)).size > 1,
  });
});

export default router;
