<template>
  <div class="app">
    <header class="topbar">
      <img class="topbar__logo" src="/mcyo.jpg" alt="MCYO logo" />
      <div class="topbar__title">Lifegroup</div>
    </header>

    <main class="page">
      <nav class="pills" role="tablist" aria-label="Lifegroup sections">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          role="tab"
          class="pill"
          :class="{ 'pill--active': active === tab.key }"
          :aria-selected="active === tab.key"
          @click="active = tab.key"
        >
          {{ tab.label }}
        </button>
      </nav>

      <section class="panel" role="tabpanel">
        <h2 class="panel__title">{{ current.label }}</h2>
        <p class="panel__text">{{ current.text }}</p>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const tabs = [
  { key: 'programme', label: 'Programme', text: 'The programme will be shown here.' },
  { key: 'reminders', label: 'Reminders', text: 'Reminders will be shown here.' },
  { key: 'lifegroups', label: 'Lifegroups', text: 'Lifegroups will be shown here.' },
]

const active = ref('programme')
const current = computed(() => tabs.find((tab) => tab.key === active.value))
</script>
