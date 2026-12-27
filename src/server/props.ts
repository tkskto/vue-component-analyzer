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
        const [props, defaults] = node.arguments;
        const value = declaration(props);

        // Runtime props do not support withDefaults. Keep their original report.
        return defaults && value.startsWith('defineProps<')
          ? `withDefaults(${value}(), ${beautify(text(defaults))})`
          : value;
      }

      if (node.callee.name === 'defineModel') {
        return text(node);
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

  const declarations: string[] = [];

  for (const statement of ast.program.body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      const exported = statement.declaration;
      const options = exported.type === 'CallExpression' ? exported.arguments[0] : exported;

      if (options?.type === 'ObjectExpression') {
        for (const prop of options.properties) {
          if (prop.type === 'ObjectProperty' && !prop.computed &&
            ((prop.key.type === 'Identifier' && prop.key.name === 'props') ||
             (prop.key.type === 'StringLiteral' && prop.key.value === 'props'))) {
            declarations.push(beautify(`props: ${text(prop.value)}`, {preserve_newlines: false}));
          }
        }
      }
    }

    if (statement.type === 'ExpressionStatement') {
      declarations.push(declaration(statement.expression));
    }

    if (statement.type === 'VariableDeclaration') {
      for (const {id, init} of statement.declarations) {
        const value = init && declaration(init);

        if (value) {
          const hasDefault = id.type === 'ObjectPattern' && id.properties.some(prop =>
            prop.type === 'ObjectProperty' && prop.value.type === 'AssignmentPattern',
          );

          declarations.push(hasDefault ? `const ${text(id)} = ${value}${value.endsWith('>') ? '()' : ''}` : value);
        }
      }
    }
  }

  return declarations.filter(Boolean).join('\n');
}
