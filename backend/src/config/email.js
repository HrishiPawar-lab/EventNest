import { isEmail } from '../models/validators.js';

export function loadEmailConfig(env = process.env) {
  const apiKey = env.SENDGRID_API_KEY?.trim();
  const from = env.SENDGRID_FROM_EMAIL?.trim().toLowerCase();
  if (!apiKey && !from) return null;
  if (!apiKey || !from || !isEmail(from))
    throw new Error(
      'SENDGRID_API_KEY and a valid SENDGRID_FROM_EMAIL are required together',
    );
  return { apiKey, from };
}
