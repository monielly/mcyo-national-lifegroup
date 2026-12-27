<template>
  <div class="book-wrap" tabindex="0" :aria-label="`${label} book`" @keydown.left.prevent="prev" @keydown.right.prevent="next">
    <div class="book">
      <!-- Phones: one page at a time, full width -->
      <div v-if="narrow" class="book__single" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
        <Transition :name="direction" mode="out-in">
          <div :key="step" class="book__single-page">
            <p v-if="current.kind === 'cover'" class="book__text book__text--solo">{{ coverText }}</p>
            <p v-else-if="current.kind === 'end'" class="book__text book__text--solo">{{ endText }}</p>
            <template v-else>
              <PageSkeleton v-if="!isLoaded(current.src)" class="book__skeleton book__skeleton--single" single />
              <img
                :src="current.src"
                :alt="`${label} page ${current.number}`"
                :class="{ 'book__img--pending': !isLoaded(current.src) }"
                decoding="async"
                @load="markLoaded(current.src)"
                @error="markLoaded(current.src)"
              />
            </template>
          </div>
        </Transition>
      </div>

      <!-- Tablets and computers: two pages side by side -->
      <div v-else class="book__pages" @click="onPageClick" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
        <!-- The paper under the sheets: left and right halves with the spine between them -->
        <div class="book__half book__half--left">
          <p v-if="turned === 0" class="book__text">{{ coverText }}</p>
        </div>
        <div class="book__half book__half--right">
          <p v-if="turned === lastTurn" class="book__text">{{ endText }}</p>
        </div>
        <div class="book__spine"></div>

        <!-- Each sheet has a front and a back. A turned sheet lies on the left, its back showing. -->
        <div
          v-for="(sheet, i) in sheets"
          :key="i"
          class="book__sheet"
          :class="{ 'book__sheet--turned': i < turned }"
          :style="{ zIndex: zIndexOf(i) }"
        >
          <div class="book__face book__face--front">
            <PageSkeleton v-if="nearby(i) && sheet.front && !isLoaded(sheet.front.src)" class="book__skeleton" />
            <img
              v-if="nearby(i) && sheet.front"
              :src="sheet.front.src"
              :alt="`${label} page ${2 * i + 1}`"
              :class="{ 'book__img--pending': !isLoaded(sheet.front.src) }"
              decoding="async"
              @load="markLoaded(sheet.front.src)"
              @error="markLoaded(sheet.front.src)"
            />
          </div>
          <div class="book__face book__face--back">
            <PageSkeleton v-if="nearby(i) && sheet.back && !isLoaded(sheet.back.src)" class="book__skeleton" />
            <img
              v-if="nearby(i) && sheet.back"
              :src="sheet.back.src"
              :alt="`${label} page ${2 * i + 2}`"
              :class="{ 'book__img--pending': !isLoaded(sheet.back.src) }"
              decoding="async"
              @load="markLoaded(sheet.back.src)"
              @error="markLoaded(sheet.back.src)"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="book-controls">
      <button type="button" class="book-controls__arrow" :disabled="atStart" aria-label="Previous page" @click="prev">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>

      <div class="book-controls__dots">
        <template v-if="narrow">
          <button
            v-for="(item, i) in singleSteps"
            :key="i"
            type="button"
            class="book-controls__dot"
            :class="{ 'book-controls__dot--active': i === step }"
            :aria-label="`Go to page ${i + 1}`"
            @click="goStep(i)"
          ></button>
        </template>
        <template v-else>
          <button
            v-for="n in lastTurn + 1"
            :key="n"
            type="button"
            class="book-controls__dot"
            :class="{ 'book-controls__dot--active': n - 1 === turned }"
            :aria-label="`Go to spread ${n}`"
            @click="setTurned(n - 1)"
          ></button>
        </template>
      </div>

      <button type="button" class="book-controls__arrow" :disabled="atEnd" aria-label="Next page" @click="next">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>

    <p class="book-controls__count">{{ countText }}</p>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import PageSkeleton from './PageSkeleton.vue'

const props = defineProps({
  // The pages in order: [{ src: '/program/1-program.png' }, ...]. Two pages make one sheet: page 1 front, page 2 back.
  pages: { type: Array, required: true },
  label: { type: String, default: 'Book' },
  // Shown on the left page when the book is closed, and on the right page after the last page is turned.
  coverText: { type: String, default: '' },
  endText: { type: String, default: '' },
})

// The image addresses that have finished loading (or failed). Until then, a shimmer placeholder shows.
const loadedSrcs = reactive(new Set())

function isLoaded(src) {
  return loadedSrcs.has(src)
}

function markLoaded(src) {
  loadedSrcs.add(src)
}

const sheets = computed(() => {
  const list = []
  for (let i = 0; i < props.pages.length; i += 2) {
    list.push({ front: props.pages[i], back: props.pages[i + 1] || null })
  }
  return list
})

// How many sheets are turned over to the left. 0 = closed on the first page, all sheets = the back cover.
const turned = ref(0)

// The last spread that can be turned to. With an odd number of pages, the last sheet's back is empty,
// so the book stops on the spread that shows the last page.
const lastTurn = computed(() => (props.pages.length % 2 === 1 ? sheets.value.length - 1 : sheets.value.length))

// The sheet that is turning right now is lifted above the others while it moves.
const movingIndex = ref(null)
const TURN_MS = 900
let clearTimer = null

function zIndexOf(i) {
  if (i === movingIndex.value) return 1000
  if (i < turned.value) return i + 1
  return sheets.value.length - i
}

// Only the sheets next to the one being read are rendered, so the big images load as they are needed.
function nearby(i) {
  return i >= turned.value - 1 && i <= turned.value + 1
}

function setTurned(n) {
  const from = turned.value
  const target = Math.min(Math.max(n, 0), lastTurn.value)
  if (target === from) return

  movingIndex.value = Math.min(from, target)
  turned.value = target

  clearTimeout(clearTimer)
  clearTimer = setTimeout(() => {
    movingIndex.value = null
  }, TURN_MS)
}

// Phones show one page at a time. Tablets and computers show the open book.
const mobile = window.matchMedia('(max-width: 600px)')
const narrow = ref(mobile.matches)

function onMediaChange(event) {
  narrow.value = event.matches
}

mobile.addEventListener('change', onMediaChange)

// On phones: the cover, then each page, then the end (if there is one).
const singleSteps = computed(() => {
  const steps = [{ kind: 'cover' }]
  props.pages.forEach((page, i) => steps.push({ kind: 'page', src: page.src, number: i + 1 }))
  if (props.endText) steps.push({ kind: 'end' })
  return steps
})

const step = ref(0)
const direction = ref('page-next')
const current = computed(() => singleSteps.value[step.value])

function goStep(i) {
  const target = Math.min(Math.max(i, 0), singleSteps.value.length - 1)
  if (target === step.value) return
  direction.value = target > step.value ? 'page-next' : 'page-prev'
  step.value = target
}

function next() {
  if (narrow.value) goStep(step.value + 1)
  else setTurned(turned.value + 1)
}

function prev() {
  if (narrow.value) goStep(step.value - 1)
  else setTurned(turned.value - 1)
}

const atStart = computed(() => (narrow.value ? step.value === 0 : turned.value === 0))
const atEnd = computed(() =>
  narrow.value ? step.value === singleSteps.value.length - 1 : turned.value === lastTurn.value,
)

// Clicking the right half turns forward, the left half turns back (tablets and computers).
function onPageClick(event) {
  const box = event.currentTarget.getBoundingClientRect()
  if (event.clientX < box.left + box.width / 2) prev()
  else next()
}

// Swipe left or right to turn the page. A short move is ignored.
const SWIPE_MIN_PX = 50
let touchStartX = 0

function onTouchStart(event) {
  touchStartX = event.touches[0].clientX
}

function onTouchEnd(event) {
  const dx = event.changedTouches[0].clientX - touchStartX
  if (Math.abs(dx) < SWIPE_MIN_PX) return
  if (dx < 0) next()
  else prev()
}

// The page numbers on the spread that is open (tablets and computers).
const spreadCountText = computed(() => {
  const total = props.pages.length
  const shown = []
  if (turned.value > 0 && 2 * turned.value <= total) shown.push(2 * turned.value)
  if (turned.value < sheets.value.length && 2 * turned.value + 1 <= total) shown.push(2 * turned.value + 1)

  if (shown.length === 2) return `Pages ${shown[0]}–${shown[1]} of ${total}`
  if (shown.length === 1) return `Page ${shown[0]} of ${total}`
  return 'The end'
})

const singleCountText = computed(() => {
  const item = current.value
  if (item.kind === 'cover') return 'Start'
  if (item.kind === 'end') return 'The end'
  return `Page ${item.number} of ${props.pages.length}`
})

const countText = computed(() => (narrow.value ? singleCountText.value : spreadCountText.value))

onBeforeUnmount(() => {
  clearTimeout(clearTimer)
  mobile.removeEventListener('change', onMediaChange)
})
</script>
