<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import type { Fields } from '../propsTest/fields'
import { type Other } from './types'
const Child = defineAsyncComponent(() => import('../../components/child.vue'))
const OtherChild = defineAsyncComponent({ loader: () => import('../../components/child2.vue') })
const load = (path: string) => import(path)
</script>
<template><Child/><OtherChild/></template>
