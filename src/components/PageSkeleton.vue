<template>
  <!-- A page-shaped placeholder: a title bar and grey text lines, shimmering, while the page image loads. -->
  <div class="page-skeleton" :class="{ 'page-skeleton--single': single }" aria-hidden="true">
    <span class="page-skeleton__bar page-skeleton__bar--title"></span>
    <span
      v-for="(width, i) in LINE_WIDTHS"
      :key="i"
      class="page-skeleton__bar"
      :style="{ width }"
    ></span>
  </div>
</template>

<script setup>
defineProps({
  // Used on phones, where the page is shown full width.
  single: { type: Boolean, default: false },
})

// The text lines: each one a little shorter or longer, the last one short, like a paragraph.
const LINE_WIDTHS = ['100%', '96%', '100%', '88%', '100%', '92%', '100%', '70%', '100%', '84%', '58%']
</script>
