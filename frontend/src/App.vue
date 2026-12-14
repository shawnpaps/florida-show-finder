<script setup lang="ts">
import './styles/global.css'
import { ref } from 'vue'
import {
  PixelButton,
  PixelInput,
  PxlKitSurfaceProvider,
  PixelSectionHeader,
} from '@pxlkit/ui-kit-vue'

import PostShowModal from './components/PostShowModal.vue'
import ShowCard from './components/ShowCard.vue'
</script>
<template>
  <PxlKitSurfaceProvider surface="pixel">
    <main class="min-h-screen p-5 relative">
      <header class="flex items-center justify-between">
        <PixelSectionHeader
          title="Florida Hardcore Shows"
          description="Social Media Sucks for Shows. Post them here. "
        />
        <div>
          <PixelButton>Post A Show</PixelButton>
        </div>
      </header>
      <section class="mt-8">
        <div id="upcoming-shows-container" class="h-200 grid xl:grid-cols-3 gap-4 overflow-scroll">
          <ShowCard />
          <ShowCard />
          <ShowCard />
          <ShowCard />

          <ShowCard />
          <ShowCard />
          <ShowCard />
          <ShowCard />

          <ShowCard />
        </div>
        <PostShowModal />
      </section>
    </main>
  </PxlKitSurfaceProvider>
</template>
