import type { ApiClient } from './api-client.js';
import type { WebAuth } from './supabase-auth.js';
import type { LocalMarket } from '../features/experience/local-market.js';
import type { PublicAuth } from './public-auth.js';
export interface WebRuntime { auth: WebAuth; publicAuth?: PublicAuth; api: ApiClient; attempts: Map<string, string>; local?: LocalMarket }
export type UiMode = 'synthetic' | 'substituted' | 'development';
