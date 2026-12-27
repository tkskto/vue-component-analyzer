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
