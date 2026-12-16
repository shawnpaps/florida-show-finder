<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId, watch } from 'vue'
import { PixelButton, PixelInput, PixelModal } from '@pxlkit/ui-kit-vue'
import { createShow, ShowsApiError } from '../api/shows'
import type { Show, ShowDetails } from '../types/show'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ submit: [show: Show] }>()
const formId = `post-show-${useId()}`
const form = ref<HTMLFormElement | null>(null)
const emptyDetails = (): ShowDetails => ({
  headliner: '',
  supportingBands: [],
  flyerUrl: '',
  date: '',
  venue: '',
  city: '',
  state: '',
})
const details = reactive(emptyDetails())
const supportingBands = ref<{ id: number; name: string }[]>([])
const errors = ref<Partial<Record<keyof ShowDetails, string>>>({})
const submitting = ref(false)
const submitError = ref('')
const errorMessage = ref<HTMLElement | null>(null)
const modalOpen = computed({
  get: () => open.value,
  set: (value: boolean) => {
    if (!submitting.value) open.value = value
  },
})
let nextBandId = 0

// Closing keeps the draft in memory; a successful submission clears it.
watch(open, () => {
  errors.value = {}
  submitError.value = ''
})

async function addSupportingBand() {
  const id = nextBandId++
  supportingBands.value.push({ id, name: '' })
  await nextTick()
  document.getElementById(`${formId}-band-${id}`)?.focus()
}

async function removeSupportingBand(id: number) {
  const index = supportingBands.value.findIndex((band) => band.id === id)
  supportingBands.value = supportingBands.value.filter((band) => band.id !== id)
  await nextTick()
  const nextBand = supportingBands.value[index] ?? supportingBands.value[index - 1]
  document
    .getElementById(nextBand ? `${formId}-band-${nextBand.id}` : `${formId}-add-band`)
    ?.focus()
}

async function submit() {
  if (submitting.value) return
  submitError.value = ''
  const nextErrors: typeof errors.value = {}
  for (const field of ['headliner', 'venue', 'city', 'state'] as const) {
    if (!details[field].trim()) nextErrors[field] = 'This field is required.'
  }
  if (details.flyerUrl.trim()) {
    try {
      const url = new URL(details.flyerUrl.trim())
      if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Unsupported URL')
    } catch {
      nextErrors.flyerUrl = 'Enter a full image URL starting with https:// or http://.'
    }
  }
  const parsedDate = new Date(`${details.date}T12:00:00`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(details.date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getFullYear() !== Number(details.date.slice(0, 4)) ||
    parsedDate.getMonth() + 1 !== Number(details.date.slice(5, 7)) ||
    parsedDate.getDate() !== Number(details.date.slice(8, 10))
  ) {
    nextErrors.date = 'Choose a valid show date.'
  }
  errors.value = nextErrors
  if (Object.keys(nextErrors).length) {
    await nextTick()
    form.value?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
    return
  }

  const payload: ShowDetails = {
    headliner: details.headliner.trim(),
    supportingBands: supportingBands.value.map((band) => band.name.trim()).filter(Boolean),
    flyerUrl: details.flyerUrl.trim(),
    date: details.date,
    venue: details.venue.trim(),
    city: details.city.trim(),
    state: details.state.trim(),
  }
  submitting.value = true
  try {
    const show = await createShow(payload)
    emit('submit', show)
    open.value = false
    Object.assign(details, emptyDetails())
    supportingBands.value = []
  } catch (error) {
    if (error instanceof ShowsApiError) {
      errors.value = error.fieldErrors
      submitError.value = error.message
    } else {
      submitError.value = 'Could not save your show. Please try again.'
    }
    await nextTick()
    errorMessage.value?.focus()
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <PixelModal v-model:open="modalOpen" title="Post a show" size="lg" close-label="Close post show modal">
    <template #description>Enter the show details. Fields marked * are required.</template>
    <form
      :id="formId"
      ref="form"
      data-post-show-form
      :aria-busy="submitting"
      class="space-y-7"
      novalidate
      @submit.prevent="submit"
    >
      <p v-if="submitError" ref="errorMessage" role="alert" tabindex="-1" class="text-sm text-retro-pink">
        {{ submitError }}
      </p>
      <fieldset :disabled="submitting" class="min-w-0 space-y-4">
        <legend class="mb-4 font-pixel text-[10px] leading-5 text-retro-green">Lineup</legend>
        <PixelInput
          :id="`${formId}-headliner`"
          v-model="details.headliner"
          label="Headlining band *"
          name="headliner"
          placeholder="Headlining band name"
          tone="green"
          :error="errors.headliner"
          required
        />
        <div>
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span class="font-mono text-xs font-semibold text-retro-text"
              >Supporting bands <span class="font-normal text-retro-muted">(optional)</span></span
            >
            <PixelButton
              :id="`${formId}-add-band`"
              type="button"
              tone="green"
              variant="outline"
              size="sm"
              @click="addSupportingBand"
              >+ Add band</PixelButton
            >
          </div>
          <p
            v-if="!supportingBands.length"
            class="border-2 border-dashed border-retro-border p-4 text-xs leading-5 text-retro-muted"
          >
            Add as many supporting bands as needed.
          </p>
          <div v-else class="space-y-3">
            <div
              v-for="(band, index) in supportingBands"
              :key="band.id"
              class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2"
            >
              <PixelInput
                :id="`${formId}-band-${band.id}`"
                v-model="band.name"
                :aria-label="`Supporting band ${index + 1}`"
                :name="`supporting-band-${band.id}`"
                :placeholder="`Supporting band ${index + 1}`"
                tone="green"
              />
              <PixelButton
                type="button"
                tone="neutral"
                variant="outline"
                :aria-label="`Remove supporting band ${index + 1}`"
                @click="removeSupportingBand(band.id)"
                >×</PixelButton
              >
            </div>
          </div>
          <span class="sr-only" role="status">{{ supportingBands.length }} supporting bands.</span>
          <p v-if="errors.supportingBands" class="mt-2 text-sm text-retro-pink">{{ errors.supportingBands }}</p>
        </div>
      </fieldset>

      <fieldset :disabled="submitting" class="min-w-0 space-y-4 border-t-2 border-retro-border pt-5">
        <legend class="pr-3 font-pixel text-[10px] leading-5 text-retro-green">
          Date and location
        </legend>
        <div class="grid gap-4 sm:grid-cols-2">
          <PixelInput
            :id="`${formId}-date`"
            v-model="details.date"
            type="date"
            label="Date *"
            name="date"
            tone="green"
            :error="errors.date"
            required
          />
          <PixelInput
            :id="`${formId}-venue`"
            v-model="details.venue"
            label="Venue name *"
            name="venue"
            placeholder="Venue name"
            tone="green"
            :error="errors.venue"
            required
          />
        </div>
        <div class="grid gap-4 sm:grid-cols-[1fr_1fr]">
          <PixelInput
            :id="`${formId}-city`"
            v-model="details.city"
            label="City *"
            name="city"
            placeholder="Tampa"
            autocomplete="address-level2"
            tone="green"
            :error="errors.city"
            required
          />
          <PixelInput
            :id="`${formId}-state`"
            v-model="details.state"
            label="State *"
            name="state"
            placeholder="FL or Florida"
            autocomplete="address-level1"
            tone="green"
            :error="errors.state"
            required
          />
        </div>
      </fieldset>

      <fieldset :disabled="submitting" class="min-w-0 border-t-2 border-retro-border pt-5">
        <legend class="pr-3 font-pixel text-[10px] leading-5 text-retro-green">Flyer</legend>
        <PixelInput
          :id="`${formId}-flyer`"
          v-model="details.flyerUrl"
          type="url"
          inputmode="url"
          label="Flyer image URL (optional)"
          name="flyerUrl"
          placeholder="https://example.com/your-flyer.jpg"
          hint="Leave blank if there is no flyer. Otherwise, use a direct image URL."
          tone="green"
          :error="errors.flyerUrl"
        />
      </fieldset>
    </form>
    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-between gap-3">
        <p class="font-mono text-[11px] text-retro-muted">Your show will be published when you submit.</p>
        <div class="flex gap-2">
          <PixelButton type="button" tone="neutral" variant="ghost" :disabled="submitting" @click="modalOpen = false"
            >Cancel</PixelButton
          >
          <PixelButton type="submit" :form="formId" tone="green" :loading="submitting">
            {{ submitting ? 'Posting…' : 'Post Show' }}
          </PixelButton>
        </div>
      </div>
    </template>
  </PixelModal>
</template>

<style>
/* PixelModal supplies its dialog semantics, focus trap, and Escape handling.
   Let its body scroll independently so long lineups fit on small screens. */
[role='dialog']:has([data-post-show-form]) > :last-child {
  display: flex;
  max-height: calc(100dvh - 2rem);
  flex-direction: column;
}

[role='dialog']:has([data-post-show-form]) > :last-child > * {
  flex-shrink: 0;
}

[role='dialog']:has([data-post-show-form]) > :last-child > :has(> [data-post-show-form]) {
  min-height: 0;
  flex-shrink: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
}
</style>
