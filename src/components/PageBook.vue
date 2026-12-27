<template>
  <div class="book-wrap" tabindex="0" :aria-label="`${label} book`" @keydown.left.prevent="prev" @keydown.right.prevent="next">
    <div class="book">
      <div class="book__pages" @click="onPageClick" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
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
            <img
              v-if="nearby(i) && sheet.front"
              :src="sheet.front.src"
              :alt="`${label} page ${2 * i + 1}`"
              decoding="async"
            />
            <span v-if="sheet.front" class="book__number book__number--right">{{ 2 * i + 1 }}</span>
          </div>
          <div class="book__face book__face--back">
            <img
              v-if="nearby(i) && sheet.back"
              :src="sheet.back.src"
              :alt="`${label} page ${2 * i + 2}`"
              decoding="async"
            />
            <span v-if="sheet.back" class="book__number book__number--left">{{ 2 * i + 2 }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="book-controls">
      <button type="button" class="book-controls__arrow" :disabled="turned === 0" aria-label="Previous page" @click="prev">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>

      <div class="book-controls__dots">
        <button
          v-for="n in lastTurn + 1"
          :key="n"
          type="button"
          class="book-controls__dot"
          :class="{ 'book-controls__dot--active': n - 1 === turned }"
          :aria-label="`Go to spread ${n}`"
          @click="setTurned(n - 1)"
        ></button>
      </div>

      <button type="button" class="book-controls__arrow" :disabled="turned === lastTurn" aria-label="Next page" @click="next">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>

    <p class="book-controls__count">{{ countText }}</p>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'

const props = defineProps({
  // The pages in order: [{ src: '/program/1-program.png' }, ...]. Two pages make one sheet: page 1 front, page 2 back.
  pages: { type: Array, required: true },
  label: { type: String, default: 'Book' },
  // Shown on the left page when the book is closed, and on the right page after the last page is turned.
  coverText: { type: String, default: '' },
  endText: { type: String, default: '' },
})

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

function next() {
  setTurned(turned.value + 1)
}

function prev() {
  setTurned(turned.value - 1)
}

// Clicking the right half turns forward, the left half turns back.
function onPageClick(event) {
  const box = event.currentTarget.getBoundingClientRect()
  if (event.clientX < box.left + box.width / 2) prev()
  else next()
}

// Swipe left or right on a phone to turn the page. A short move is ignored.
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

// The page numbers on the spread that is open.
const countText = computed(() => {
  const total = props.pages.length
  const shown = []
  if (turned.value > 0 && 2 * turned.value <= total) shown.push(2 * turned.value)
  if (turned.value < sheets.value.length && 2 * turned.value + 1 <= total) shown.push(2 * turned.value + 1)

  if (shown.length === 2) return `Pages ${shown[0]}–${shown[1]} of ${total}`
  if (shown.length === 1) return `Page ${shown[0]} of ${total}`
  return 'The end'
})

onBeforeUnmount(() => {
  clearTimeout(clearTimer)
})
</script>
