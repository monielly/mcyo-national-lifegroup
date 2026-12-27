<template>
  <div class="app">
    <div v-if="showWelcome" class="welcome-splash" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div class="welcome-card">
        <img class="welcome-card__logo" src="/mcyo.jpg" alt="MCYO logo" />
        <h1 id="welcome-title" class="welcome-card__title">Welcome to the Lifegroup</h1>
        <p class="welcome-card__text">MCYO National Fellowship - 2026</p>
        <p class="welcome-card__details">
          Find your Lifegroup: open the Lifegroups tab, enter your age, and see your team and its members.
        </p>
        <button type="button" class="welcome-card__button" @click="enterLifegroup">Let's get started!</button>
      </div>
    </div>


    <header class="topbar">
      <img class="topbar__logo" src="/mcyo.jpg" alt="MCYO logo" />
      <div class="topbar__text">
        <div class="topbar__title">
          <span class="topbar__word">The</span>
          <span class="topbar__letter topbar__letter--red">L</span><span class="topbar__word">ife</span><span class="topbar__letter">g</span><span class="topbar__word">roup</span>
        </div>
        <div class="topbar__subtitle">by MCYO</div>
      </div>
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

      <section v-if="active === 'lifegroups'" class="panel" role="tabpanel">
        <h2 class="panel__title">Lifegroups</h2>

        <form class="age-card" @submit.prevent="submitAge">
          <div class="age-card__header">What is your age?</div>
          <div class="age-card__body">
            <div class="age-card__row">
              <input
                id="age-input"
                :value="ageInput"
                class="age-card__input"
                type="text"
                inputmode="numeric"
                pattern="[0-9]*"
                maxlength="2"
                placeholder="e.g. 12"
                aria-label="Your age"
                @input="onAgeInput"
              />
              <button type="submit" class="age-card__button" :disabled="buttonLoading">
                <img v-if="buttonLoading" class="logo-spinner age-card__logo" src="/mcyo.jpg" alt="" aria-hidden="true" />
                Enter to my Lifegroup
              </button>
            </div>
            <p v-if="ageError" class="age-card__error">{{ ageError }}</p>
          </div>
        </form>

        <template v-if="shownAge !== null">
          <div class="age-result">
            <ul class="age-result__summary">
              <li>Age: <span class="age-result__value">{{ shownAge }}</span></li>
              <li>Delegates: <span class="age-result__value">{{ matches.length }}</span></li>
              <li>Teams: <span class="age-result__value">{{ teams.length }}</span></li>
            </ul>
          </div>

          <p v-if="loading" class="panel__text">Loading...</p>
          <p v-else-if="error" class="panel__text">{{ error }}</p>
          <p v-else-if="matches.length === 0" class="panel__text">No delegates aged {{ shownAge }}.</p>
          <div v-else>
            <div v-for="team in teams" :key="team.number" class="team-card">
              <div class="team-card__header" :style="{ background: team.color }">
                <span>Team {{ team.number }}</span>
                <span>{{ team.members.length }} {{ team.members.length === 1 ? 'delegate' : 'delegates' }}</span>
              </div>
              <div class="table-wrap">
                <table class="delegates">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Fullname</th>
                      <th>Nickname</th>
                      <th>Church</th>
                      <th>District</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(delegate, index) in team.members" :key="index">
                      <td>{{ index + 1 }}</td>
                      <td>{{ delegate.fullname }}</td>
                      <td>{{ delegate.nickname }}</td>
                      <td>{{ delegate.church }}</td>
                      <td>{{ delegate.district }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </template>
      </section>

      <section v-else-if="active === 'programme'" class="panel" role="tabpanel">
        <h2 class="panel__title">Programme</h2>
        <PageBook :pages="programPages" label="Programme" cover-text="MCYO NATIONAL FELLOWSHIP 2026" end-text="~END~" />
      </section>

      <section v-else-if="active === 'reminders'" class="panel" role="tabpanel">
        <h2 class="panel__title">Reminders</h2>
        <PageBook :pages="reminderPages" label="Reminders" cover-text="MCYO NATIONAL FELLOWSHIP 2026" />
      </section>
    </main>

    <button
      v-if="showToTop"
      type="button"
      class="to-top"
      aria-label="Back to top"
      @click="scrollToTop"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  </div>
</template>

<script setup>
import { computed, h, onBeforeUnmount, onMounted, ref } from 'vue'
import { Loading } from 'quasar'
import PageBook from './components/PageBook.vue'

const tabs = [
  { key: 'programme', label: 'Programme' },
  { key: 'reminders', label: 'Reminders' },
  { key: 'lifegroups', label: 'Lifegroups' },
]

// The Programme and Reminders pages, in order (files in public/program and public/reminders).
const programPages = [1, 2, 3, 4].map((n) => ({ src: `/program/${n}-program.png` }))
const reminderPages = [1, 2, 3].map((n) => ({ src: `/reminders/${n}-reminder.png` }))

const showWelcome = ref(true)
const active = ref('programme')

// The MCYO logo, turning in place, used as the loader's spinner.
const LogoSpinner = {
  props: {
    size: { type: [String, Number], default: 72 },
    color: { type: String, default: '' },
  },
  render() {
    const px = typeof this.size === 'number' ? `${this.size}px` : this.size
    return h('img', {
      src: '/mcyo.jpg',
      alt: 'MCYO logo',
      class: 'logo-spinner',
      style: { width: px, height: px },
    })
  },
}

// The full-page loader shows for 2 seconds, then the page.
const LOADER_MS = 2000

function showLoader(message) {
  Loading.show({
    spinner: LogoSpinner,
    spinnerSize: 72,
    spinnerColor: 'primary',
    backgroundColor: 'rgba(20, 20, 20, 0.85)',
    message,
    messageColor: 'white',
  })
}

function enterLifegroup() {
  showWelcome.value = false
  showLoader('Loading your Lifegroup...')
  setTimeout(() => Loading.hide(), LOADER_MS)
}

// The Per Category/Age list saved by the MCYO backend into this project's public folder.
const delegates = ref([])
const loading = ref(false)
const error = ref('')

// The age card: names only appear for the age the visitor types, and only delegates of that exact age.
const ageInput = ref('')
const ageError = ref('')
const buttonLoading = ref(false)
const shownAge = ref(null)

// The delegates of the age entered, as saved by the backend (already split into teams).
const matches = computed(() => {
  if (shownAge.value === null) return []
  return delegates.value.filter((delegate) => Number(delegate.age) === shownAge.value)
})

// Teams for the age entered: the backend gives each delegate a team number and team colour.
const teams = computed(() => {
  const byTeam = new Map()

  for (const delegate of matches.value) {
    if (!byTeam.has(delegate.team)) {
      byTeam.set(delegate.team, { number: delegate.team, color: delegate.team_color, members: [] })
    }
    byTeam.get(delegate.team).members.push(delegate)
  }

  return [...byTeam.values()].sort((a, b) => a.number - b.number)
})

// Whole numbers only: any other character typed or pasted is dropped as it is entered.
function onAgeInput(event) {
  const digits = event.target.value.replace(/\D/g, '')
  event.target.value = digits
  ageInput.value = digits
}

function submitAge() {
  // Ignore a second press while the loader is already showing.
  if (Loading.isActive || buttonLoading.value) return

  const age = Number(ageInput.value.trim())
  if (!Number.isInteger(age) || age < 1 || age > 99) {
    ageError.value = 'Enter an age from 1 to 99.'
    shownAge.value = null
    return
  }

  ageError.value = ''
  // The button spinner and the full-page loader start together and end together.
  buttonLoading.value = true
  showLoader('Finding your Lifegroup...')
  setTimeout(() => {
    buttonLoading.value = false
    shownAge.value = age
    Loading.hide()
  }, LOADER_MS)
}

async function loadDelegates() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch(`/per-category-age.json?t=${Date.now()}`, { cache: 'no-store' })
    // The dev server answers a missing file with the page itself, so check for JSON, not just the status.
    const isJson = (res.headers.get('content-type') || '').includes('json')
    if (!res.ok || !isJson) {
      error.value = 'No list has been saved yet.'
      return
    }
    delegates.value = await res.json()
  } catch {
    error.value = 'The list could not be loaded.'
  } finally {
    loading.value = false
  }
}

// The back-to-top arrow shows once the page is scrolled down.
const showToTop = ref(false)

function onScroll() {
  showToTop.value = window.scrollY > 200
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  loadDelegates()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>
