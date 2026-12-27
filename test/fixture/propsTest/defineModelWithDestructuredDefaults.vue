<template>
  <label>
    {{ label }} ({{ total }})
    <input v-model.number="value" type="number">
  </label>
</template>
<script setup lang="ts">
const { count: total = 0 } = defineProps<{ count?: number }>()
const value = defineModel<number>({ default: 1 })
const label = defineModel<string>('label', { required: true })
</script>
