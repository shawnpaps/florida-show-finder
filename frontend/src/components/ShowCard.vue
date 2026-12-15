<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelCardBody,
  PixelCardFooter,
  PixelIconButton,
} from '@pxlkit/ui-kit-vue'
import { setShowLike } from '../api/shows'
import type { Show, ShowLikeStatus } from '../types/show'

const props = defineProps<{ show: Show }>()
const emit = defineEmits<{ likeChange: [status: ShowLikeStatus] }>()
const savingLike = ref(false)
const likeError = ref('')
const lineupId = `show-lineup-${useId()}`
const lineupExpanded = ref(false)
const visibleBands = computed(() =>
  lineupExpanded.value ? props.show.supportingBands : props.show.supportingBands.slice(0, 3),
)

async function toggleLike() {
  if (savingLike.value) return
  savingLike.value = true
  likeError.value = ''
  try {
    emit('likeChange', await setShowLike(props.show.id, !props.show.liked))
  } catch {
    likeError.value = 'Could not update your like. Try again.'
  } finally {
    savingLike.value = false
  }
}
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
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${props.show.date}T12:00:00Z`))
})
const calendarMonth = computed(() =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${props.show.date}T12:00:00Z`)),
)
const calendarDay = computed(() => props.show.date.slice(8))
</script>

<template>
  <PixelCard surface="pixel" padding="none" class="h-full w-full min-w-0 overflow-hidden">
    <template #media>
      <figure
        v-if="show.flyerUrl && !imageFailed"
        class="h-64 border-b-2 border-retro-border/40 bg-black"
      >
        <a
          :href="show.flyerUrl"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="`View full flyer for ${show.headliner} (opens in a new tab)`"
          class="block h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-retro-green"
        >
          <img
            :src="show.flyerUrl"
            :alt="`${show.headliner} show flyer`"
            class="h-full w-full object-contain"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
            @error="imageFailed = true"
          />
        </a>
      </figure>
      <div
        v-else
        class="flex h-64 flex-col items-center justify-center gap-5 border-b-2 border-retro-border/40 bg-retro-green/5 p-6"
      >
        <div
          aria-hidden="true"
          class="flex flex-col items-center gap-3 border-2 border-retro-green/40 bg-retro-bg px-8 py-5 text-retro-green"
        >
          <span class="font-pixel text-5xl leading-none">{{ calendarDay }}</span>
          <span class="font-mono text-xs uppercase tracking-widest">{{ calendarMonth }}</span>
        </div>
        <p class="font-mono text-xs text-retro-muted">
          {{ imageFailed ? 'Flyer unavailable' : 'No flyer provided' }}
        </p>
      </div>
    </template>

    <PixelCardBody class="grid h-96 grid-rows-[10rem_minmax(0,1fr)] gap-4 p-5">
      <div class="min-h-0 space-y-3 overflow-hidden">
        <PixelBadge
          surface="pixel"
          tone="green"
          variant="soft"
          size="sm"
          class="max-w-full whitespace-normal text-left"
        >
          <time :datetime="show.date">{{ formattedDate }}</time>
        </PixelBadge>
        <h2
          :title="show.headliner"
          class="line-clamp-2 h-16 break-words font-pixel text-lg leading-8 text-retro-text"
        >
          {{ show.headliner }}
        </h2>
        <div class="flex items-start gap-2.5">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            aria-hidden="true"
            class="mt-0.5 size-4 shrink-0 text-retro-muted"
          >
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          <div class="min-w-0 space-y-1">
            <p
              :title="show.venue"
              class="line-clamp-1 break-words text-sm font-semibold leading-5 text-retro-text"
            >
              {{ show.venue }}
            </p>
            <p
              :title="`${show.city}, ${show.state}`"
              class="line-clamp-1 break-words font-mono text-xs leading-5 text-retro-muted"
            >
              {{ show.city }}, {{ show.state }}
            </p>
          </div>
        </div>
      </div>

      <div class="flex min-h-0 flex-col border-t border-retro-border/40 pt-4">
        <template v-if="show.supportingBands.length">
          <p class="mb-2 shrink-0 font-mono text-xs text-retro-muted">With</p>
          <ul
            :id="lineupId"
            :tabindex="lineupExpanded ? 0 : undefined"
            :aria-label="`Supporting bands for ${show.headliner}`"
            class="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-retro-green"
          >
            <li
              v-for="(band, index) in visibleBands"
              :key="index"
              class="break-words text-sm leading-5 text-retro-text"
            >
              {{ band }}
            </li>
          </ul>
          <PixelButton
            v-if="show.supportingBands.length > 3"
            type="button"
            surface="pixel"
            tone="green"
            variant="ghost"
            size="sm"
            :aria-expanded="lineupExpanded"
            :aria-controls="lineupId"
            class="mt-2 max-w-full shrink-0 whitespace-normal text-left"
            @click="lineupExpanded = !lineupExpanded"
          >
            {{
              lineupExpanded ? 'Show fewer bands' : `Show all ${show.supportingBands.length} bands`
            }}
          </PixelButton>
        </template>
        <p v-else class="text-sm leading-5 text-retro-muted">No supporting bands listed.</p>
      </div>
    </PixelCardBody>

    <PixelCardFooter class="h-28 px-5 pt-3 pb-3">
      <div class="flex items-center justify-between gap-4">
        <span
          role="status"
          aria-live="polite"
          aria-atomic="true"
          class="font-mono text-sm text-retro-text"
        >
          {{ show.likeCount }} {{ show.likeCount === 1 ? 'like' : 'likes' }}
        </span>
        <PixelIconButton
          type="button"
          surface="pixel"
          size="md"
          :tone="show.liked ? 'pink' : 'neutral'"
          :aria-pressed="show.liked"
          :aria-busy="savingLike"
          :disabled="savingLike"
          :label="`${show.liked ? 'Unlike' : 'Like'} ${show.headliner}`"
          @click="toggleLike"
        >
          <template #icon>
            <svg
              viewBox="0 0 16 16"
              class="size-5"
              fill="currentColor"
              shape-rendering="crispEdges"
              aria-hidden="true"
              focusable="false"
            >
              <path
                :d="show.liked ? heartOutline : `${heartOutline} ${heartInset}`"
                fill-rule="evenodd"
              />
            </svg>
          </template>
        </PixelIconButton>
      </div>
      <p
        v-if="likeError"
        role="alert"
        class="mt-2 max-h-10 overflow-y-auto text-sm leading-5 text-retro-pink"
      >
        {{ likeError }}
      </p>
    </PixelCardFooter>
  </PixelCard>
</template>
