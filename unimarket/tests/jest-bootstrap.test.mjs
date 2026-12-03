import { readFile } from 'node:fs/promises';
import { test, expect, jest } from '@jest/globals';
import { syntheticProbe } from './fixtures/jest/dist/bootstrap.js';
import { syntheticEnvironment } from './fixtures/environment.mjs';

test('Jest ejecuta ESM asíncrono emitido por TypeScript, sin proveedores', async () => {
  const probe = jest.fn(syntheticProbe);
  await expect(probe(21)).resolves.toEqual({ doubled: 42 });
  expect(probe).toHaveBeenCalledTimes(1);
});

test('configuración de prueba sintética en modo process', () => {
  // Booleans avoid printing inherited environment values in assertion errors.
  for (const [name, value] of Object.entries(syntheticEnvironment)) {
    expect(process.env[name] === value).toBe(true);
  }
});

test('la emisión incluye mapa hacia la fixture TypeScript', async () => {
  const artifact = new URL('./fixtures/jest/dist/bootstrap.js', import.meta.url);
  const code = await readFile(artifact, 'utf8');
  const map = JSON.parse(await readFile(new URL(`${artifact.href}.map`), 'utf8'));
  expect(code).toContain('export async function');
  expect(code).toContain('sourceMappingURL=bootstrap.js.map');
  expect(map.version).toBe(3);
  expect(map.file).toBe('bootstrap.js');
  expect(map.sources).toEqual(['../bootstrap.ts']);
  expect(map.mappings.length).toBeGreaterThan(0);
});
