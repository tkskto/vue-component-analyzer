import {model} from '../../src/server/Model';
import {VueComponent} from '../../src/server/VueComponent';

afterEach(() => {
  model.templateUsage = false;
});

it.each(['js', 'ts'])('checks actual tags for %s setup imports only when requested', lang => {
  const source = `<script setup lang="${lang}">
    import MyItem from './Item.vue'
    import Other from './Other.vue'
  </script>
  <template><div><my-item /></div></template>`;
  const report = (enabled: boolean) => {
    model.templateUsage = enabled;
    const component = new VueComponent('App.vue', source);

    for (const name of component.imports) {
      component.addChildReport({name, props: '', children: [], size: 0, lastModifiedTime: 0}, name);
    }

    return component.getFileReport(true).children;
  };

  expect(report(false)[0]).not.toHaveProperty('referencedByTag');
  expect(report(true).map(child => child.referencedByTag)).toEqual([true, false]);
});
