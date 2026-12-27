import type {File, Node} from '@babel/types';
import {walk} from '@vue/compiler-sfc';

export function getImports(ast: File): string[] {
  const sources: string[] = [];

  // Collect before type resolution adds scope references to the syntax tree.
  walk(ast.program, {
    enter(node: Node) {
      if (node.type === 'ImportDeclaration') {
        if (node.importKind !== 'type' &&
          (!node.specifiers.length || node.specifiers.some(item =>
            item.type !== 'ImportSpecifier' || item.importKind !== 'type',
          ))) {
          sources.push(node.source.value);
        }

        return;
      }

      if (node.type === 'CallExpression' && node.callee.type === 'Import') {
        const [source] = node.arguments;

        if (source?.type === 'StringLiteral') {
          sources.push(source.value);
        }
      }
    },
  });

  return sources;
}
