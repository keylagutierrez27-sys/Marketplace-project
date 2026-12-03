import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

export const modules = ['users', 'catalog', 'tutoring', 'agreements', 'payments', 'trust', 'notifications', 'administration'];
const layers = ['presentation', 'application', 'domain', 'infrastructure'];
const root = fileURLToPath(new URL('../', import.meta.url));
const apiRoot = path.join(root, 'apps/api/src');

export function validateImport(source, specifier) {
  const sourceParts = source.replaceAll('\\', '/').split('/');
  if (sourceParts[0] !== 'modules') return undefined;
  const owner = sourceParts[1];
  const layer = sourceParts[2];

  if (!specifier.startsWith('.')) {
    if (layer === 'domain' || layer === 'application' || layer === 'public.ts') {
      return 'El núcleo y los contratos públicos no importan proveedores ni aliases externos.';
    }
    if (layer === 'presentation' && specifier !== 'express') {
      return 'Presentación solo puede usar Express y contratos internos de aplicación.';
    }
    return undefined;
  }

  const target = path.posix.normalize(path.posix.join(path.posix.dirname(sourceParts.join('/')), specifier));
  const parts = target.split('/');
  if (parts[0] !== 'modules') return 'Un módulo no importa composición, shared sin contrato ni archivos externos.';
  if (!modules.includes(parts[1])) return 'Módulo destino desconocido.';

  if (parts[1] !== owner) {
    if (layer !== 'application' || parts.length !== 3 || !['public.ts', 'public.js'].includes(parts[2])) {
      return 'Entre módulos solo aplicación puede consumir el punto público de otro módulo.';
    }
    return undefined;
  }

  const allowed = {
    domain: ['domain'],
    application: ['application', 'domain'],
    presentation: ['presentation', 'application'],
    infrastructure: ['infrastructure', 'application', 'domain'],
    'public.ts': ['application'],
  };
  if (!allowed[layer]?.includes(parts[2])) return 'Dependencia de capa no permitida.';
  return undefined;
}

function dependencies(sourceText, file) {
  const source = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true);
  const result = [];
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      result.push(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
      const argument = node.arguments[0];
      if (argument && ts.isStringLiteral(argument)) result.push(argument.text);
      else result.push('<dynamic-dependency>');
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return result;
}

async function sourceFiles(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await sourceFiles(full));
    else if (entry.name.endsWith('.ts')) result.push(full);
  }
  return result;
}

export async function checkArchitecture() {
  const moduleRoot = path.join(apiRoot, 'modules');
  const actual = (await readdir(moduleRoot, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  if (JSON.stringify(actual) !== JSON.stringify([...modules].sort())) throw new Error('Se requieren exactamente los ocho módulos SDD.');
  for (const module of modules) {
    const contents = await readdir(path.join(moduleRoot, module), { withFileTypes: true });
    for (const layer of layers) {
      if (!contents.some((entry) => entry.name === layer && entry.isDirectory())) throw new Error(`Falta ${module}/${layer}.`);
    }
    if (!contents.some((entry) => entry.name === 'public.ts' && entry.isFile())) throw new Error(`Falta contrato público de ${module}.`);
  }
  const violations = [];
  const files = await sourceFiles(apiRoot);
  for (const file of files) {
    const relative = path.relative(apiRoot, file).replaceAll('\\', '/');
    for (const dependency of dependencies(await readFile(file, 'utf8'), relative)) {
      const error = validateImport(relative, dependency);
      if (error) violations.push(`${relative}: ${dependency}: ${error}`);
    }
  }
  if (violations.length) throw new Error(violations.join('\n'));
  console.info(`Arquitectura: 8 módulos, 32 capas y ${files.length} archivos TypeScript revisados.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await checkArchitecture();
}
