import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CategoriasView from '../views/CategoriasView.vue'
import AdminView from '../views/AdminView.vue'
import LoginView from '../views/LoginView.vue'
import MeusDescartesView from '../views/MeusDescartesView.vue'

function getUsuarioLogado() {
  try {
    const salvo = localStorage.getItem('ecodescarte_user')
    return salvo ? JSON.parse(salvo) : null
  } catch {
    return null
  }
}

function estaAutenticado() {
  return Boolean(getUsuarioLogado()?.email)
}

function ehAdmin() {
  return getUsuarioLogado()?.perfil === 'admin'
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/categorias',
      name: 'categorias',
      component: CategoriasView
    },
    {
      path: '/meus-descartes',
      name: 'meus-descartes',
      component: MeusDescartesView,
      meta: { requiresAuth: true }
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminView,
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true }
    }
  ]
})

router.beforeEach((to) => {
  const autenticado = estaAutenticado()

  if (to.meta.requiresAuth && !autenticado) {
    return {
      name: 'login',
      query: { redirect: to.fullPath }
    }
  }

  if (to.meta.requiresAdmin && !ehAdmin()) {
    return { name: 'home' }
  }

  if (to.meta.guestOnly && autenticado) {
    return { name: 'home' }
  }
})

export default router