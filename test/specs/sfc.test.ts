import {VueComponent} from '../../src/server/VueComponent';

describe('SFC blocks', () => {
  it('reads an external script regardless of quote style or attribute order', () => {
    const component = new VueComponent('App.vue', "<script lang='ts' src='./external.ts'></script>");

    expect(component.srcAttribute).toBe('./external.ts');
  });

  it('reads both script blocks and ignores commented markup', () => {
    const component = new VueComponent('App.vue', `
      <!-- <script>import Fake from './Fake.vue'</script> -->
      <script lang="ts">import A from './A.vue'</script>
      <script lang="ts" setup>import B from './B.vue'</script>
    `);

    expect(component.importDeclaration.map(item => item.source.value)).toEqual(['./A.vue', './B.vue']);
  });
});

it('ignores unrelated props identifiers and preserves literals containing comment markers', () => {
  const component = new VueComponent('App.vue', `<script setup>
    const unrelated = {props: ['wrong']}
    const props = defineProps({url: {default: 'https://example.org'}})
  </script>`);

  expect(component.getFileReport(true).props).toContain('https://example.org');
  expect(component.getFileReport(true).props).not.toContain('wrong');
});

it('reports destructured defaults and multiple model declarations together', () => {
  const component = new VueComponent('App.vue', `<script setup lang="ts">
    const { count: total = 0 } = defineProps<{count?: number}>()
    const value = defineModel<number>({ default: 1 })
    const label = defineModel<string>('label', { required: true })
  </script>`);

  expect(component.getFileReport(true).props).toBe(`const { count: total = 0 } = defineProps<{
    count?: number
}>()
defineModel<number>({ default: 1 })
defineModel<string>('label', { required: true })`);
});
