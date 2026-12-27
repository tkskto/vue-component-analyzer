import {compileTemplate, type SFCTemplateBlock} from '@vue/compiler-sfc';
import type {File} from '@babel/types';

// Match the local import name against PascalCase and kebab-case tags.
// Expressions such as :is="current" are not direct component tags.
export function getTemplateUsage(ast: File, template: SFCTemplateBlock, filename: string): Map<string, boolean> {
  const usage = new Map<string, boolean>();

  if (template.src || (template.lang && template.lang !== 'html')) {
    return usage;
  }

  const result = compileTemplate({
    source: template.content,
    filename,
    id: 'vca',
    compilerOptions: {expressionPlugins: ['typescript']},
  });

  if (!result.ast || result.errors.length) {
    return usage;
  }

  const names = new Set<string>();

  for (const tag of result.ast.components) {
    const camel = tag.replace(/-\w/gu, match => match.slice(1).toUpperCase());

    names.add(tag);
    names.add(camel);
    names.add(camel.charAt(0).toUpperCase() + camel.slice(1));
  }

  for (const node of ast.program.body) {
    if (node.type !== 'ImportDeclaration' || node.importKind === 'type') {
      continue;
    }

    for (const item of node.specifiers) {
      if (item.type === 'ImportDefaultSpecifier') {
        const source = node.source.value;

        usage.set(source, usage.get(source) || names.has(item.local.name));
      }
    }
  }

  return usage;
}
