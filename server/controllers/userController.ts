import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.ts';
import { updateUserProfile } from '../services/dataStore.ts';
import { sanitizeImageUrl } from '../utils/security.ts';

export async function getCurrentUser(req: AuthRequest, res: Response): Promise<void> {
  res.json({ user: req.user });
}

export async function updateCurrentUser(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { name, photoURL } = req.body ?? {};
  const updates: { name?: string; photoURL?: string } = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }
    updates.name = name.trim();
  }

  if (photoURL !== undefined) {
    if (typeof photoURL === 'string' && photoURL.trim()) {
      const clean = sanitizeImageUrl(photoURL);
      if (!clean) {
        res.status(400).json({ error: 'Photo URL must be a valid http(s) URL.' });
        return;
      }
      updates.photoURL = clean;
    } else {
      updates.photoURL = '';
    }
  }

  const updated = await updateUserProfile(req.user.id, updates);
  res.json({ message: 'Profile updated.', user: updated });
}
