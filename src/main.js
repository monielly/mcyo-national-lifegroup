import { createApp } from 'vue'
import { Loading, Quasar } from 'quasar'
import 'quasar/dist/quasar.css'
import './style.css'

import App from './App.vue'

const app = createApp(App)

// Same loader as the MCYO app (Quasar's Loading plugin). The primary colour is the MCYO yellow.
app.use(Quasar, {
  plugins: { Loading },
  config: { brand: { primary: '#f0b90b' } },
})

app.mount('#app')
