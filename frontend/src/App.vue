<script setup lang="ts">
import './styles/global.css'
import { ref } from 'vue'
import { PixelButton, PxlKitSurfaceProvider, PixelSectionHeader } from '@pxlkit/ui-kit-vue'
import PostShowModal from './components/PostShowModal.vue'
import ShowCard from './components/ShowCard.vue'
import type { ShowDetails } from './types/show'

const modalOpen = ref(false)
const postedShows = ref<ShowDetails[]>([])
</script>

<template>
  <PxlKitSurfaceProvider surface="pixel">
    <main class="min-h-screen p-5 relative">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <PixelSectionHeader
          title="Florida Hardcore Shows"
          description="Social Media Sucks for Shows. Post them here. "
        />
        <div>
          <PixelButton @click="modalOpen = true">Post A Show</PixelButton>
        </div>
      </header>
      <section class="mt-8">
        <div
          id="upcoming-shows-container"
          class="h-200 grid xl:grid-cols-3 gap-4 overflow-scroll"
        ></div>
        <PostShowModal v-model:open="modalOpen" @submit="postedShows.unshift($event)" />
      </section>
    </main>
  </PxlKitSurfaceProvider>
</template>
