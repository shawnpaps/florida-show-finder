<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { PixelSwitch, useDarkMode } from '@pxlkit/ui-kit-vue'

const { mode, resolved, setMode } = useDarkMode()

onMounted(() => {
  // Pxlkit otherwise follows the OS when no explicit choice has been saved.
  if (mode.value === 'system') setMode('dark')
})

watch(
  resolved,
  (value) => {
    document.documentElement.style.colorScheme = value
  },
  { flush: 'sync' },
)
</script>

<template>
  <PixelSwitch
    surface="pixel"
    tone="green"
    label="Light mode"
    :checked="resolved === 'light'"
    @update:checked="setMode($event ? 'light' : 'dark')"
  />
</template>
