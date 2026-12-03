import assert from 'node:assert/strict';
import test from 'node:test';
import { checkArchitecture, validateImport } from '../scripts/check-architecture.mjs';

test('el árbol real respeta los ocho módulos y sus capas', checkArchitecture);

test('rechaza proveedores en dominio y dependencias invertidas', () => {
  assert.ok(validateImport('modules/users/domain/User.ts', 'express'));
  assert.ok(validateImport('modules/users/domain/User.ts', '@supabase/supabase-js'));
  assert.ok(validateImport('modules/users/application/GetUser.ts', '../infrastructure/repository.js'));
  assert.ok(validateImport('modules/users/presentation/controller.ts', '../domain/User.js'));
});

test('prohíbe repositorios ajenos, permite consumir un contrato público desde aplicación', () => {
  assert.ok(validateImport('modules/payments/application/Confirm.ts', '../../agreements/infrastructure/repository.js'));
  assert.ok(validateImport('modules/payments/domain/Payment.ts', '../../agreements/public.js'));
  assert.equal(validateImport('modules/payments/application/Confirm.ts', '../../agreements/public.js'), undefined);
  assert.equal(validateImport('modules/payments/infrastructure/repository.ts', '../application/ports.js'), undefined);
  assert.equal(validateImport('modules/agreements/application/Complete.ts', '../domain/Agreement.js'), undefined);
});
