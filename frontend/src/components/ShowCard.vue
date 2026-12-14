<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { PixelCard, PixelIconButton } from '@pxlkit/ui-kit-vue'
import type { ShowDetails } from '../types/show'

const props = withDefaults(defineProps<{ show?: ShowDetails }>(), {
  show: () => ({
    headliner: 'Headliner Band Name',
    supportingBands: ['Supporting Act 1', 'Supporting Act 2'],
    flyerUrl: '',
    date: '2026-12-20',
    venue: 'The Noise Box',
    city: 'Brandon',
    state: 'FL',
  }),
})
const liked = ref(false)
const heartOutline = 'M3 2h3v1h1v1h2V3h1V2h3v1h1v1h1v4h-1v2h-2v2h-2v2H6v-2H4v-2H2V8H1V4h1V3h1Z'
const heartInset = 'M3 4h3v1h1v1h2V5h1V4h3v4h-1v2h-2v2H6v-2H4V8H3Z'
const imageFailed = ref(false)
watch(
  () => props.show.flyerUrl,
  () => {
    imageFailed.value = false
  },
)
const formattedDate = computed(() => {
  const [year, month, day] = props.show.date.split('-')
  return `${month}/${day}/${year}`
})
</script>

<template>
  <PixelCard padding="none" class="relative h-150 min-w-0 overflow-hidden">
    <figure v-if="show.flyerUrl && !imageFailed" class="absolute inset-0">
      <img
        :src="show.flyerUrl"
        :alt="`${show.headliner} show flyer`"
        class="h-full w-full object-contain"
        referrerpolicy="no-referrer"
        @error="imageFailed = true"
      />
    </figure>
    <div class="absolute bottom-0 left-0 max-w-full bg-black p-5 pr-20 text-white">
      <span class="break-words text-2xl font-pixel">{{ show.headliner }}</span>
      <ul>
        <li
          v-for="(band, index) in show.supportingBands"
          :key="index"
          class="break-words font-pixel"
        >
          {{ band }}
        </li>
      </ul>
    </div>
    <div class="relative ml-auto w-fit max-w-full bg-black p-5 text-white font-semibold">
      <p class="font-pixel">{{ formattedDate }}</p>
      <p class="break-words">{{ show.venue }}</p>
      <p class="break-words text-xs">{{ show.city }}, {{ show.state }}</p>
    </div>
    <div class="absolute bottom-0 right-0 p-5">
      <PixelIconButton
        type="button"
        surface="pixel"
        size="lg"
        :tone="liked ? 'pink' : 'neutral'"
        :aria-pressed="liked"
        :label="`${liked ? 'Unlike' : 'Like'} ${show.headliner}`"
        @click="liked = !liked"
      >
        <template #icon>
          <svg
            viewBox="0 0 16 16"
            class="size-6"
            fill="currentColor"
            shape-rendering="crispEdges"
            aria-hidden="true"
            focusable="false"
          >
            <path :d="liked ? heartOutline : `${heartOutline} ${heartInset}`" fill-rule="evenodd" />
          </svg>
        </template>
      </PixelIconButton>
    </div>
  </PixelCard>
</template>
