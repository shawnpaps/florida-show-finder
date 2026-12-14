<script setup lang="ts">
import { PixelButton, PixelIconButton } from '@pxlkit/ui-kit-vue'
</script>

<script></script>

<template>
  <!-- Start of Show Card -->
  <article class="border-4 relative h-150">
    <figure>
      <img src="" />
    </figure>
    <div class="bg-black text-white absolute bottom-0 p-5">
      <span class="text-2xl font-pixel">Headliner Band Name</span>
      <ul>
        <li class="font-pixel">Supporting Act 1</li>
        <li class="font-pixel">Supporting Act 2</li>
      </ul>
    </div>
    <div class="ml-auto w-fit p-5 bg-black text-white font-semibold">
      <p class="font-pixel">12/20/2026</p>
      <p>The Noise Box</p>
      <p class="text-xs">Brandon, FL</p>
    </div>
    <div class="absolute bottom-0 right-0 p-5">
      <PixelButton><3</PixelButton>
    </div>
  </article>
  <!-- End of Show Card -->
</template>
