<script setup lang="ts">
import './styles/global.css'
import { onMounted, ref } from 'vue'
import { PixelButton, PxlKitSurfaceProvider, PixelSectionHeader } from '@pxlkit/ui-kit-vue'
import PostShowModal from './components/PostShowModal.vue'
import ShowCard from './components/ShowCard.vue'
import TourpassFooter from './components/TourpassFooter.vue'
import ThemeToggle from './components/ThemeToggle.vue'
import { listShows } from './api/shows'
import type { Show, ShowLikeStatus } from './types/show'

const modalOpen = ref(false)
const shows = ref<Show[]>([])
const loading = ref(true)
const loadError = ref('')
const postedMessage = ref('')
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

onMounted(loadShows)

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
        <div
          id="upcoming-shows-container"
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
          <p v-else-if="!shows.length && !loadError" class="col-span-full text-sm text-retro-muted">
            No upcoming shows yet. Post the first one.
          </p>
          <ShowCard v-for="show in shows" :key="show.id" :show="show" @like-change="likeChanged" />
        </div>
        <PostShowModal v-model:open="modalOpen" @submit="showPosted" />
      </section>
      <TourpassFooter />
    </main>
  </PxlKitSurfaceProvider>
</template>
