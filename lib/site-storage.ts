import { env } from 'cloudflare:workers';
import { ApiError } from './api';

export function db() {
  if (!env.DB) throw new ApiError(503, 'Shared storage is unavailable. Please try again.');
  return env.DB;
}
