<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  login,
  register,
  estaAutenticado,
  obterUsuarioAtual
} from '../services/authService'

const router = useRouter()
const route = useRoute()

const veioDeRotaProtegida = computed(() => Boolean(route.query.redirect))

const modo = ref('login') // 'login' ou 'cadastro'
const carregando = ref(false)
const mostrarSenha = ref(false)
const mostrarConfirmarSenha = ref(false)
const erro = ref('')
const sucesso = ref('')

const form = ref({
  nome: '',
  email: '',
  senha: '',
  confirmarSenha: ''
})

function trocarModo(novoModo) {
  if (carregando.value) return
  modo.value = novoModo
  mostrarSenha.value = false
  mostrarConfirmarSenha.value = false
  erro.value = ''
  sucesso.value = ''
}

function obterDestinoSeguro(usuario) {
  const redirectBruto = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
  const ehRotaInterna = redirectBruto.startsWith('/') && !redirectBruto.startsWith('//')
  const destino = ehRotaInterna ? redirectBruto : '/'

  if (destino === '/admin' && usuario?.perfil !== 'admin') {
    return '/'
  }
  return destino
}

async function handleSubmit() {
  erro.value = ''
  sucesso.value = ''

  const emailLimpo = form.value.email.trim().toLowerCase()

  if (!emailLimpo || !form.value.senha) {
    erro.value = 'Preencha o e-mail e a senha.'
    return
  }

  if (modo.value === 'cadastro') {
    if (!form.value.nome.trim()) {
      erro.value = 'Informe o seu nome completo.'
      return
    }
    if (form.value.senha.length < 6) {
      erro.value = 'A senha deve ter pelo menos 6 caracteres.'
      return
    }
    if (form.value.senha !== form.value.confirmarSenha) {
      erro.value = 'As senhas não conferem.'
      return
    }
  }

  carregando.value = true
  try {
    let usuario = null

    if (modo.value === 'cadastro') {
      await register({
        nome: form.value.nome.trim(),
        email: emailLimpo,
        senha: form.value.senha
      })

      if (!estaAutenticado()) {
        await login({
          email: emailLimpo,
          senha: form.value.senha
        })
      }

      usuario = obterUsuarioAtual()
      sucesso.value = 'Conta criada com sucesso! Redirecionando...'
    } else {
      usuario = await login({
        email: emailLimpo,
        senha: form.value.senha
      })
      sucesso.value = 'Login realizado com sucesso! Redirecionando...'
    }

    const destino = obterDestinoSeguro(usuario)
    setTimeout(() => {
      router.push(destino)
    }, 800)
  } catch (err) {
    erro.value = err?.message || 'Não foi possível concluir a autenticação. Tente novamente.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <section class="auth-page">
    <div class="auth-card">
      <div class="auth-header">
        <h1>EcoDescarte</h1>
        <p>
          {{
            modo === 'login'
              ? 'Entre para registrar e acompanhar seus descartes.'
              : 'Crie sua conta gratuita e comece a registrar seus descartes.'
          }}
        </p>
      </div>

      <p v-if="veioDeRotaProtegida" class="msg-aviso" role="status">
        Faça login para acessar esta página.
      </p>

      <div class="tabs" role="tablist" aria-label="Modo de autenticação">
        <button
          type="button"
          role="tab"
          :aria-selected="modo === 'login'"
          :class="['tab-btn', { active: modo === 'login' }]"
          :disabled="carregando"
          @click="trocarModo('login')"
        >
          Entrar
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="modo === 'cadastro'"
          :class="['tab-btn', { active: modo === 'cadastro' }]"
          :disabled="carregando"
          @click="trocarModo('cadastro')"
        >
          Criar Conta
        </button>
      </div>

      <form class="auth-form" @submit.prevent="handleSubmit">
        <div v-if="modo === 'cadastro'" class="field">
          <label for="auth-nome">Nome completo</label>
          <input
            id="auth-nome"
            v-model="form.nome"
            type="text"
            maxlength="120"
            autocomplete="name"
            placeholder="Ex: Maria Silva"
            :disabled="carregando"
            required
          />
        </div>

        <div class="field">
          <label for="auth-email">E-mail</label>
          <input
            id="auth-email"
            v-model="form.email"
            type="email"
            maxlength="150"
            autocomplete="email"
            placeholder="seu@email.com"
            :disabled="carregando"
            required
          />
        </div>

        <div class="field">
          <label for="auth-senha">Senha</label>
          <div class="password-control">
            <input
              id="auth-senha"
              v-model="form.senha"
              :type="mostrarSenha ? 'text' : 'password'"
              minlength="6"
              :autocomplete="modo === 'login' ? 'current-password' : 'new-password'"
              placeholder="••••••••"
              :disabled="carregando"
              required
            />
            <button
              type="button"
              class="password-toggle"
              :aria-label="mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'"
              :aria-pressed="mostrarSenha"
              :disabled="carregando"
              @click="mostrarSenha = !mostrarSenha"
            >
              {{ mostrarSenha ? 'Ocultar' : 'Mostrar' }}
            </button>
          </div>
        </div>

        <div v-if="modo === 'cadastro'" class="field">
          <label for="auth-confirmar-senha">Confirmar senha</label>
          <div class="password-control">
            <input
              id="auth-confirmar-senha"
              v-model="form.confirmarSenha"
              :type="mostrarConfirmarSenha ? 'text' : 'password'"
              minlength="6"
              autocomplete="new-password"
              placeholder="Repita sua senha"
              :disabled="carregando"
              required
            />
            <button
              type="button"
              class="password-toggle"
              :aria-label="mostrarConfirmarSenha ? 'Ocultar confirmação da senha' : 'Mostrar confirmação da senha'"
              :aria-pressed="mostrarConfirmarSenha"
              :disabled="carregando"
              @click="mostrarConfirmarSenha = !mostrarConfirmarSenha"
            >
              {{ mostrarConfirmarSenha ? 'Ocultar' : 'Mostrar' }}
            </button>
          </div>
        </div>

        <p v-if="erro" class="msg-erro" role="alert">{{ erro }}</p>
        <p v-if="sucesso" class="msg-sucesso" role="status">{{ sucesso }}</p>

        <button type="submit" class="btn-submit" :disabled="carregando">
          {{
            carregando
              ? modo === 'login'
                ? 'Entrando...'
                : 'Cadastrando...'
              : modo === 'login'
                ? 'Entrar'
                : 'Cadastrar'
          }}
        </button>
      </form>
    </div>
  </section>
</template>

<style scoped>
.msg-aviso {
  color: #92400e;
  background-color: #fef3c7;
  padding: 0.65rem;
  border-radius: 6px;
  font-size: 0.88rem;
  text-align: center;
  margin-bottom: 1rem;
}

.auth-page {
  min-height: calc(100vh - 70px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  background: #ffffff;
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
}

.auth-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.auth-header h1 {
  color: #1b4332;
  font-size: 1.6rem;
  margin-bottom: 0.4rem;
}

.auth-header p {
  color: #4b5563;
  font-size: 0.92rem;
}

.tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  background-color: #f3f4f6;
  border-radius: 8px;
  padding: 0.25rem;
  margin-bottom: 1.5rem;
}

.tab-btn {
  border: none;
  background: transparent;
  padding: 0.6rem;
  border-radius: 6px;
  font-weight: 600;
  color: #4b5563;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background-color: #ffffff;
  color: #1b4332;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.tab-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #374151;
}

.field input {
  padding: 0.65rem 0.85rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.95rem;
}

.password-control {
  display: flex;
  gap: 0.5rem;
}

.password-control input {
  flex: 1;
  min-width: 0;
}

.password-toggle {
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #f9fafb;
  color: #1b4332;
  padding: 0 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.password-toggle:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.password-toggle:focus-visible {
  outline: 2px solid #2d6a4f;
  outline-offset: 2px;
}

.field input:focus {
  outline: none;
  border-color: #2d6a4f;
  box-shadow: 0 0 0 2px rgba(45, 106, 79, 0.15);
}

.btn-submit {
  background-color: #1b4332;
  color: #ffffff;
  border: none;
  padding: 0.8rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  margin-top: 0.4rem;
}

.btn-submit:hover:not(:disabled) {
  background-color: #2d6a4f;
}

.btn-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.msg-erro {
  color: #b91c1c;
  background-color: #fee2e2;
  padding: 0.6rem;
  border-radius: 6px;
  font-size: 0.88rem;
  text-align: center;
}

.msg-sucesso {
  color: #15803d;
  background-color: #dcfce7;
  padding: 0.6rem;
  border-radius: 6px;
  font-size: 0.88rem;
  text-align: center;
}
</style>