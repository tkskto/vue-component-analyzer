<script setup lang="ts">
import type { Fields } from './fields'
defineProps<Pick<Fields, 'title' | 'mode'>>()
</script>
