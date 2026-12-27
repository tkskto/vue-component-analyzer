import {getImportDeclarationTree} from '../../src/server/Analyzer';
import {VueComponent} from '../../src/server/VueComponent';

it('expands imported types and preserves optional literal unions', () => {
  const report = getImportDeclarationTree('test/fixture/propsTest/external.vue');

  expect(report.props).toBe(`defineProps<{
    title: string,
    mode?: 'dark' | 'light'
}>`);
});

it('resolves a local interface with an inherited field', () => {
  const component = new VueComponent('Item.vue', `<script setup lang="ts">
    interface Base { id: number }
    interface Props extends Base { name?: string }
    defineProps<Props>()
  </script>`);

  expect(component.getFileReport(true).props).toContain('id: number');
  expect(component.getFileReport(true).props).toContain('name?: string');
});

it('retains imports and the original declaration if a type cannot be resolved', () => {
  const component = new VueComponent('Item.vue', `<script setup lang="ts">
    import Child from './Child.vue'
    import type { Props } from './missing'
    defineProps<Props>()
  </script>`);

  expect(component.getFileReport(true).props).toBe('defineProps<Props>');
  expect(component.importDeclaration[0].source.value).toBe('./Child.vue');
});
