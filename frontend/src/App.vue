<script setup lang="ts">
import './styles/global.css'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  PixelButton,
  PxlKitSurfaceProvider,
  PixelSectionHeader,
  PixelTabs,
  PixelTabsList,
  PixelTabsPanel,
  PixelTabsTrigger,
} from '@pxlkit/ui-kit-vue'
import PostShowModal from './components/PostShowModal.vue'
import ShowCard from './components/ShowCard.vue'
import TourpassFooter from './components/TourpassFooter.vue'
import ThemeToggle from './components/ThemeToggle.vue'
import { listShows } from './api/shows'
import type { Show, ShowLikeStatus } from './types/show'
import { getShowWeek } from './utils/showWeek'

const modalOpen = ref(false)
const shows = ref<Show[]>([])
const loading = ref(true)
const loadError = ref('')
const postedMessage = ref('')
const activeTab = ref('all')
const currentWeek = ref(getShowWeek())
const showTabs = computed(() => [
  {
    id: 'all',
    label: 'All Shows',
    shows: shows.value,
    emptyMessage: 'No upcoming shows yet. Post the first one.',
  },
  {
    id: 'week',
    label: 'This Week',
    shows: shows.value.filter(
      (show) => show.date >= currentWeek.value.start && show.date <= currentWeek.value.end,
    ),
    emptyMessage: 'No upcoming shows this week. Check All Shows or post one.',
  },
])
let weekTimer: ReturnType<typeof setInterval> | undefined
let latestLoad = 0
let likeRevision = 0
const likeChanges = new Map<number, { revision: number; status: ShowLikeStatus }>()

async function loadShows() {
  const request = ++latestLoad
  const likesAtStart = likeRevision
  loading.value = true
  loadError.value = ''
  try {
    const result = await listShows()
    if (request === latestLoad) {
      shows.value = result.map((show) => {
        const change = likeChanges.get(show.id)
        return change && change.revision > likesAtStart ? { ...show, ...change.status } : show
      })
    }
  } catch (error) {
    if (request === latestLoad) {
      loadError.value =
        error instanceof Error ? error.message : 'Could not load shows. Please try again.'
    }
  } finally {
    if (request === latestLoad) loading.value = false
  }
}

function showPosted(show: Show) {
  shows.value = [...shows.value.filter((item) => item.id !== show.id), show].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id - b.id,
  )
  postedMessage.value = 'Your show has been posted.'
  void loadShows()
}

function refreshWeek() {
  const week = getShowWeek()
  if (week.start !== currentWeek.value.start) currentWeek.value = week
}

onMounted(() => {
  void loadShows()
  weekTimer = setInterval(refreshWeek, 60_000)
  window.addEventListener('focus', refreshWeek)
})

onUnmounted(() => {
  clearInterval(weekTimer)
  window.removeEventListener('focus', refreshWeek)
})

function likeChanged(status: ShowLikeStatus) {
  likeChanges.set(status.id, { revision: ++likeRevision, status })
  shows.value = shows.value.map((show) => (show.id === status.id ? { ...show, ...status } : show))
}
</script>

<template>
  <PxlKitSurfaceProvider surface="pixel">
    <main class="min-h-screen p-5 relative">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <PixelSectionHeader
          title="Florida Hardcore Shows"
          description="A forum designed to help you find local shows easier. "
        />
        <div class="flex flex-wrap items-center gap-4">
          <ThemeToggle />
          <PixelButton @click="modalOpen = true">Post A Show</PixelButton>
        </div>
      </header>
      <section class="mt-8">
        <p v-if="postedMessage" role="status" class="mb-4 text-sm text-retro-green">
          {{ postedMessage }}
        </p>
        <div
          v-if="loadError"
          role="alert"
          class="mb-4 flex flex-wrap items-center gap-3 text-sm text-retro-pink"
        >
          <p>{{ loadError }}</p>
          <PixelButton type="button" tone="green" variant="outline" size="sm" @click="loadShows"
            >Retry</PixelButton
          >
        </div>
        <PixelTabs v-model="activeTab" keep-mounted>
          <PixelTabsList aria-label="Filter shows">
            <PixelTabsTrigger v-for="tab in showTabs" :key="tab.id" :value="tab.id">
              {{ tab.label }}
            </PixelTabsTrigger>
          </PixelTabsList>
          <PixelTabsPanel v-for="tab in showTabs" :key="tab.id" :value="tab.id" class="px-0 py-0">
            <p v-if="tab.id === 'week'" class="mb-4 text-sm text-retro-muted">
              Upcoming shows · {{ currentWeek.label }} · Mon–Sun (Eastern time)
            </p>
            <div
              :id="`upcoming-shows-${tab.id}`"
              :aria-busy="loading"
              class="grid auto-rows-fr grid-cols-1 items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              <p
                v-if="loading && !shows.length"
                role="status"
                class="col-span-full text-sm text-retro-muted"
              >
                Loading shows…
              </p>
              <p
                v-else-if="!tab.shows.length && !loading && !loadError"
                role="status"
                class="col-span-full text-sm text-retro-muted"
              >
                {{ tab.emptyMessage }}
              </p>
              <ShowCard
                v-for="show in tab.shows"
                :key="show.id"
                :show="show"
                @like-change="likeChanged"
              />
            </div>
          </PixelTabsPanel>
        </PixelTabs>
        <PostShowModal v-model:open="modalOpen" @submit="showPosted" />
      </section>
      <TourpassFooter />
    </main>
  </PxlKitSurfaceProvider>
</template>
