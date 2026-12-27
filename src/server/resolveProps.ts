import type {File, TSType} from '@babel/types';
import {registerTS, resolveTypeElements, type SimpleTypeResolveContext} from '@vue/compiler-sfc';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

// Only module specifiers (including tsconfig aliases) require TypeScript.
const load = createRequire(import.meta.url);

registerTS(() => load('typescript'));

export function resolveProps(type: TSType, ast: File, source: string, filename: string): string[] | undefined {
  const context: SimpleTypeResolveContext = {
    filename,
    source,
    ast: ast.program.body,
    options: {},
    fs: {
      fileExists: existsSync,
      readFile: path => existsSync(path) ? readFileSync(path, 'utf8') : undefined,
    },
    error(message) {
      throw new Error(message);
    },
    warn: message => console.warn(filename, message),
    getString: node => source.slice(node.start ?? 0, node.end ?? undefined),
    helper: name => name,
    isCE: false,
    propsTypeDecl: type,
    propsRuntimeDefaults: undefined,
    propsDestructuredBindings: {},
    emitsTypeDecl: undefined,
  };

  try {
    const {props} = resolveTypeElements(context, type);
    const fields: string[] = [];

    for (const [key, field] of Object.entries(props)) {
      const annotation = field.typeAnnotation;
      const owner = field._ownerScope;

      // Synthetic fields and methods may not have a source range. Keep the original type.
      if (field.type !== 'TSPropertySignature' || !owner || typeof annotation?.start !== 'number' || typeof annotation.end !== 'number') {
        return undefined;
      }

      const name = /^[a-z_$][\w$]*$/iu.test(key) ? key : JSON.stringify(key);
      const value = owner.source.slice(annotation.start, annotation.end);

      fields.push(`${name}${field.optional ? '?' : ''}${value}`);
    }

    return fields.length ? fields : undefined;
  } catch (error) {
    console.warn(`Could not resolve props in ${filename}`, error instanceof Error ? error.message : error);

    return undefined;
  }
}
