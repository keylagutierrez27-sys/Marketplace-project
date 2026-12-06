import type { ApiClient } from './api-client.js';
import type { WebAuth } from './supabase-auth.js';
import type { LocalMarket } from '../features/experience/local-market.js';
export interface WebRuntime { auth: WebAuth; api: ApiClient; attempts: Map<string, string>; local?: LocalMarket }
export type UiMode = 'synthetic' | 'substituted' | 'development';
