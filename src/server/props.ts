import type {File, Node} from '@babel/types';
import beautify from 'js-beautify';

export function getProps(ast: File, source: string): string {
  // Remove comments by their source ranges, leaving strings and regex literals intact.
  function text(node: Node): string {
    const start = node.start ?? 0;
    const end = node.end ?? source.length;
    let value = source.slice(start, end);

    for (const comment of [...ast.comments || []].reverse()) {
      if (comment.start !== undefined && comment.end !== undefined && comment.start >= start && comment.end <= end) {
        value = value.slice(0, comment.start - start) + value.slice(comment.end - start);
      }
    }

    return value;
  }

  function declaration(node: Node): string {
    if (node.type === 'CallExpression' && node.callee.type === 'Identifier') {
      if (node.callee.name === 'withDefaults' && node.arguments[0]) {
        return declaration(node.arguments[0]);
      }

      if (node.callee.name === 'defineProps') {
        const type = node.typeParameters?.params[0];

        if (type?.type === 'TSTypeLiteral') {
          const fields = type.members.map(member => text(member).replace(/[,;]$/u, ''));

          return `defineProps<{\n    ${fields.join(',\n    ')}\n}>`;
        }

        return type ? `defineProps<${text(type)}>` : beautify(text(node), {preserve_newlines: false});
      }
    }

    return '';
  }

  for (const statement of ast.program.body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      const exported = statement.declaration;
      const options = exported.type === 'CallExpression' ? exported.arguments[0] : exported;

      if (options?.type === 'ObjectExpression') {
        for (const prop of options.properties) {
          if (prop.type === 'ObjectProperty' && !prop.computed &&
            ((prop.key.type === 'Identifier' && prop.key.name === 'props') ||
             (prop.key.type === 'StringLiteral' && prop.key.value === 'props'))) {
            return beautify(`props: ${text(prop.value)}`, {preserve_newlines: false});
          }
        }
      }
    }

    const expressions = statement.type === 'VariableDeclaration'
      ? statement.declarations.map(item => item.init)
      : [statement.type === 'ExpressionStatement' ? statement.expression : null];

    for (const expression of expressions) {
      const result = expression && declaration(expression);

      if (result) {
        return result;
      }
    }
  }

  return '';
}
