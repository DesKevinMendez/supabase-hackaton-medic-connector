import { createApp } from 'vue'
import { initTheme, useRequestKey } from 'ornito'
import 'ornito/style.css'
import './dashboard.css'
import App from './App.vue'
import router from './router'
import { useRequest } from './core/composables/useRequest'
import { useAuth } from './core/composables/useAuth'

initTheme()

await useAuth().init()

createApp(App).use(router).provide(useRequestKey, useRequest).mount('#app')
