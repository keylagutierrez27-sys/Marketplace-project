export interface SupabaseConfiguration {
  readonly url: string;
  readonly publishableKey: string;
}

export interface EnvironmentOptions {
  env?: Record<string, string | undefined>;
  envFile?: string;
  readFile?: (file: string, encoding: 'utf8') => string;
}

export function readSupabaseConfiguration(target: 'web' | 'api', options?: EnvironmentOptions): SupabaseConfiguration;
export function publicEnvironmentDefinitions(configuration: SupabaseConfiguration): Record<string, string>;
