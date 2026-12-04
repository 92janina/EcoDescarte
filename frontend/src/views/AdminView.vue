<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import {
  listarPontos,
  criarPonto,
  atualizarPonto,
  excluirPonto
} from '../services/pontosService'
import {
  listarCategorias,
  criarCategoria,
  atualizarCategoria,
  excluirCategoria,
  ICONES_DISPONIVEIS
} from '../services/categoriasService'
import { obterIndicadoresDashboard } from '../services/dashboardService'
import CategoriaIcone from '../components/CategoriaIcone.vue'

const abaAtiva = ref('dashboard')

// --- ESTADO DO DASHBOARD ---
const carregandoDashboard = ref(true)
const erroDashboard = ref('')
const dashboard = ref({
  totais: {
    pontos: 0,
    categorias: 0,
    cidadaos: 0,
    descartes: 0
  },
  distribuicaoPorCategoria: []
})

// --- ESTADO DOS PONTOS DE COLETA ---
const pontos = ref([])
const categorias = ref([])

function criarFormPontoVazio() {
  return {
    nome: '',
    cep: '',
    logradouro: '',
    numero: '',
    bairro: '',
    cidade: '',
    uf: '',
    horario: '',
    lat: '',
    lng: '',
    materiais: []
  }
}

const formPonto = ref(criarFormPontoVazio())
const formPontoRef = ref(null)

const editandoPontoId = ref(null)
const carregandoPontos = ref(true)
const buscandoCep = ref(false)
const salvandoPonto = ref(false)
const excluindoPontoId = ref(null)

const erroCep = ref('')
const erroFormPonto = ref('')
const erroListaPontos = ref('')
const sucessoPonto = ref('')

// --- ESTADO DAS CATEGORIAS ---
const temasCategoria = [
  { nome: 'Azul Celeste', cor: '#0284c7', borda: '#0ea5e9' },
  { nome: 'Verde Esmeralda', cor: '#059669', borda: '#10b981' },
  { nome: 'Laranja Vibrante', cor: '#ea580c', borda: '#f97316' },
  { nome: 'Coral', cor: '#dc2626', borda: '#f43f5e' },
  { nome: 'Turquesa', cor: '#0891b2', borda: '#06b6d4' },
  { nome: 'Amarelo Solar', cor: '#d97706', borda: '#eab308' },
  { nome: 'Verde Lima', cor: '#65a30d', borda: '#84cc16' },
  { nome: 'Rosa Magenta', cor: '#db2777', borda: '#ec4899' },
  { nome: 'Roxo', cor: '#9333ea', borda: '#a855f7' },
  { nome: 'Marrom', cor: '#92400e', borda: '#b45309' },
  { nome: 'Grafite', cor: '#374151', borda: '#4b5563' }
]

function criarFormCategoriaVazio() {
  return {
    nome: '',
    icone: 'plastico',
    temaIndex: 1,
    descricao: '',
    dica: ''
  }
}

const formCategoria = ref(criarFormCategoriaVazio())
const formCategoriaRef = ref(null)

const editandoCategoriaId = ref(null)
const salvandoCategoria = ref(false)
const excluindoCategoriaId = ref(null)

const erroFormCategoria = ref('')
const erroListaCategorias = ref('')
const sucessoCategoria = ref('')

function exibirFeedback(alvoRef, texto) {
  alvoRef.value = texto
  setTimeout(() => {
    alvoRef.value = ''
  }, 3500)
}

async function recarregarDashboard() {
  erroDashboard.value = ''
  try {
    dashboard.value = await obterIndicadoresDashboard()
  } catch {
    erroDashboard.value = 'Não foi possível atualizar os indicadores do dashboard.'
  } finally {
    carregandoDashboard.value = false
  }
}

onMounted(async () => {
  try {
    const [listaPontos, listaCategorias] = await Promise.all([
      listarPontos(),
      listarCategorias()
    ])
    pontos.value = listaPontos
    categorias.value = listaCategorias
  } catch {
    erroListaPontos.value = 'Não foi possível carregar os dados administrativos.'
  } finally {
    carregandoPontos.value = false
  }

  await recarregarDashboard()
})

// --- AÇÕES DE PONTOS DE COLETA ---
async function buscarCep() {
  erroCep.value = ''
  const cepLimpo = formPonto.value.cep.replace(/\D/g, '')

  if (!cepLimpo) return

  if (cepLimpo.length !== 8) {
    erroCep.value = 'Digite um CEP válido com 8 números.'
    return
  }

  buscandoCep.value = true
  try {
    const { data } = await axios.get(`https://viacep.com.br/ws/${cepLimpo}/json/`)
    if (data.erro) {
      erroCep.value = 'CEP não encontrado.'
      return
    }
    formPonto.value.cep = data.cep || formPonto.value.cep
    formPonto.value.logradouro = data.logradouro || ''
    formPonto.value.bairro = data.bairro || ''
    formPonto.value.cidade = data.localidade || ''
    formPonto.value.uf = data.uf || ''
  } catch {
    erroCep.value = 'Erro ao consultar o ViaCEP. Preencha o endereço manualmente.'
  } finally {
    buscandoCep.value = false
  }
}

function iniciarEdicaoPonto(ponto) {
  erroFormPonto.value = ''
  erroCep.value = ''
  sucessoPonto.value = ''
  editandoPontoId.value = ponto.id

  const nomesCategorias = new Set(categorias.value.map((c) => c.nome))
  const materiaisValidos = Array.isArray(ponto.materiais)
    ? ponto.materiais.filter((m) => nomesCategorias.has(m))
    : []

  formPonto.value = {
    nome: ponto.nome || '',
    cep: ponto.cep || '',
    logradouro: ponto.logradouro || '',
    numero: ponto.numero || '',
    bairro: ponto.bairro || '',
    cidade: ponto.cidade || '',
    uf: ponto.uf || '',
    horario: ponto.horario === 'Horário não informado' ? '' : ponto.horario || '',
    lat: ponto.lat !== undefined && ponto.lat !== null ? String(ponto.lat) : '',
    lng: ponto.lng !== undefined && ponto.lng !== null ? String(ponto.lng) : '',
    materiais: materiaisValidos
  }

  formPontoRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function cancelarEdicaoPonto() {
  editandoPontoId.value = null
  erroFormPonto.value = ''
  erroCep.value = ''
  formPonto.value = criarFormPontoVazio()
}

function validarFormularioPonto() {
  if (!formPonto.value.nome.trim()) {
    return 'Informe o nome do ponto de coleta.'
  }

  const cepLimpo = formPonto.value.cep.replace(/\D/g, '')
  if (cepLimpo && cepLimpo.length !== 8) {
    return 'O CEP deve conter 8 dígitos.'
  }

  if (!formPonto.value.logradouro.trim()) {
    return 'Informe a rua ou avenida do ponto de coleta.'
  }

  if (!formPonto.value.cidade.trim() || formPonto.value.uf.trim().length !== 2) {
    return 'Informe a cidade e a UF com 2 letras (ex: RS).'
  }

  const temLat = String(formPonto.value.lat).trim() !== ''
  const temLng = String(formPonto.value.lng).trim() !== ''

  if (temLat !== temLng) {
    return 'Preencha tanto a latitude quanto a longitude, ou deixe ambas em branco.'
  }

  if (temLat && temLng) {
    const latNum = Number(formPonto.value.lat)
    const lngNum = Number(formPonto.value.lng)
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      return 'Latitude inválida. Use um valor entre -90 e 90 (ex: -30.0811).'
    }
    if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      return 'Longitude inválida. Use um valor entre -180 e 180 (ex: -51.0233).'
    }
  }

  if (formPonto.value.materiais.length === 0) {
    return 'Selecione pelo menos um material aceito.'
  }

  return ''
}

async function salvarPonto() {
  erroFormPonto.value = ''
  const mensagemValidacao = validarFormularioPonto()

  if (mensagemValidacao) {
    erroFormPonto.value = mensagemValidacao
    return
  }

  salvandoPonto.value = true
  try {
    const materiaisIds = categorias.value
      .filter((c) => formPonto.value.materiais.includes(c.nome))
      .map((c) => c.id)

    const payload = {
      nome: formPonto.value.nome.trim(),
      cep: formPonto.value.cep.trim(),
      logradouro: formPonto.value.logradouro.trim(),
      numero: formPonto.value.numero.trim(),
      bairro: formPonto.value.bairro.trim(),
      cidade: formPonto.value.cidade.trim(),
      uf: formPonto.value.uf.trim().toUpperCase(),
      horario: formPonto.value.horario.trim() || 'Horário não informado',
      lat: String(formPonto.value.lat).trim(),
      lng: String(formPonto.value.lng).trim(),
      materiais: [...formPonto.value.materiais],
      materiaisIds
    }

    if (editandoPontoId.value) {
      const pontoAtualizado = await atualizarPonto(editandoPontoId.value, payload)
      const indice = pontos.value.findIndex((p) => p.id === editandoPontoId.value)
      if (indice !== -1) {
        pontos.value[indice] = pontoAtualizado
      }
      editandoPontoId.value = null
      formPonto.value = criarFormPontoVazio()
      exibirFeedback(sucessoPonto, 'Ponto de coleta atualizado com sucesso!')
    } else {
      const pontoSalvo = await criarPonto(payload)
      pontos.value.unshift(pontoSalvo)
      formPonto.value = criarFormPontoVazio()
      exibirFeedback(sucessoPonto, 'Ponto de coleta cadastrado com sucesso!')
    }

    await recarregarDashboard()
  } catch (err) {
    erroFormPonto.value =
      err?.message || 'Não foi possível salvar o ponto de coleta. Verifique os dados e tente novamente.'
  } finally {
    salvandoPonto.value = false
  }
}

async function removerPonto(ponto) {
  const confirmou = window.confirm(
    `Deseja realmente excluir o ponto "${ponto.nome}"? Essa ação não poderá ser desfeita.`
  )
  if (!confirmou) return

  erroListaPontos.value = ''
  excluindoPontoId.value = ponto.id

  try {
    pontos.value = await excluirPonto(ponto.id)
    if (editandoPontoId.value === ponto.id) {
      cancelarEdicaoPonto()
    }
    exibirFeedback(sucessoPonto, 'Ponto de coleta removido com sucesso!')
    await recarregarDashboard()
  } catch {
    erroListaPontos.value = 'Erro ao remover o ponto de coleta. Tente novamente.'
  } finally {
    excluindoPontoId.value = null
  }
}

// --- AÇÕES DE CATEGORIAS ---
function iniciarEdicaoCategoria(cat) {
  erroFormCategoria.value = ''
  erroListaCategorias.value = ''
  sucessoCategoria.value = ''
  editandoCategoriaId.value = cat.id

  const idxTema = temasCategoria.findIndex(
    (t) => t.borda === cat.borda || t.cor === cat.cor
  )

  formCategoria.value = {
    nome: cat.nome || '',
    icone: cat.icone || 'plastico',
    temaIndex: idxTema !== -1 ? idxTema : 1,
    descricao: cat.descricao || '',
    dica: cat.dica || ''
  }

  formCategoriaRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function cancelarEdicaoCategoria() {
  editandoCategoriaId.value = null
  erroFormCategoria.value = ''
  formCategoria.value = criarFormCategoriaVazio()
}

function validarFormularioCategoria() {
  if (!formCategoria.value.nome.trim()) {
    return 'Informe o nome da categoria.'
  }
  if (!formCategoria.value.descricao.trim()) {
    return 'Informe uma descrição dos materiais incluídos nesta categoria.'
  }
  if (!formCategoria.value.dica.trim()) {
    return 'Informe a orientação de como preparar e descartar este material.'
  }
  return ''
}

async function salvarCategoria() {
  erroFormCategoria.value = ''
  erroListaCategorias.value = ''

  const mensagemValidacao = validarFormularioCategoria()
  if (mensagemValidacao) {
    erroFormCategoria.value = mensagemValidacao
    return
  }

  const tema = temasCategoria[formCategoria.value.temaIndex] || temasCategoria[1]

  salvandoCategoria.value = true
  try {
    const payload = {
      nome: formCategoria.value.nome.trim(),
      icone: formCategoria.value.icone || 'plastico',
      cor: tema.cor,
      borda: tema.borda,
      descricao: formCategoria.value.descricao.trim(),
      dica: formCategoria.value.dica.trim()
    }

    if (editandoCategoriaId.value) {
      await atualizarCategoria(editandoCategoriaId.value, payload)
      editandoCategoriaId.value = null
      formCategoria.value = criarFormCategoriaVazio()
      exibirFeedback(sucessoCategoria, 'Categoria atualizada com sucesso!')
    } else {
      await criarCategoria(payload)
      formCategoria.value = criarFormCategoriaVazio()
      exibirFeedback(sucessoCategoria, 'Categoria cadastrada com sucesso!')
    }

    categorias.value = await listarCategorias()
    await recarregarDashboard()
  } catch (err) {
    erroFormCategoria.value =
      err?.message || 'Não foi possível salvar a categoria. Tente novamente.'
  } finally {
    salvandoCategoria.value = false
  }
}

async function removerCategoria(cat) {
  const confirmou = window.confirm(
    `Deseja excluir a categoria "${cat.nome}"? Caso ela esteja vinculada a pontos ou descartes, a exclusão será bloqueada.`
  )
  if (!confirmou) return

  erroListaCategorias.value = ''
  erroFormCategoria.value = ''
  excluindoCategoriaId.value = cat.id

  try {
    categorias.value = await excluirCategoria(cat.id)
    if (editandoCategoriaId.value === cat.id) {
      cancelarEdicaoCategoria()
    }
    exibirFeedback(sucessoCategoria, 'Categoria removida com sucesso!')
    await recarregarDashboard()
  } catch (err) {
    erroListaCategorias.value =
      err?.message || 'Não foi possível excluir a categoria.'
  } finally {
    excluindoCategoriaId.value = null
  }
}
</script>

<template>
  <section class="admin-page">
    <div class="header">
      <h1>Painel Administrativo</h1>
      <p>Acompanhe os indicadores do sistema e gerencie pontos de coleta e categorias.</p>
    </div>

    <!-- Navegação por abas -->
    <div class="tabs" role="tablist" aria-label="Seções administrativas">
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :class="{ ativa: abaAtiva === 'dashboard' }"
        :aria-selected="abaAtiva === 'dashboard'"
        @click="abaAtiva = 'dashboard'"
      >
        Visão Geral (Dashboard)
      </button>
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :class="{ ativa: abaAtiva === 'pontos' }"
        :aria-selected="abaAtiva === 'pontos'"
        @click="abaAtiva = 'pontos'"
      >
        Pontos de Coleta ({{ pontos.length }})
      </button>
      <button
        type="button"
        role="tab"
        class="tab-btn"
        :class="{ ativa: abaAtiva === 'categorias' }"
        :aria-selected="abaAtiva === 'categorias'"
        @click="abaAtiva = 'categorias'"
      >
        Categorias ({{ categorias.length }})
      </button>
    </div>

    <!-- ABA 1: DASHBOARD ADMINISTRATIVO -->
    <div v-if="abaAtiva === 'dashboard'" class="dashboard-section" role="tabpanel">
      <p v-if="erroDashboard" class="erro-box" role="alert">{{ erroDashboard }}</p>
      <p v-else-if="carregandoDashboard" class="estado-vazio">Carregando indicadores...</p>

      <template v-else>
        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Pontos de coleta</span>
            <strong class="kpi-valor">{{ dashboard.totais.pontos }}</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Categorias ativas</span>
            <strong class="kpi-valor">{{ dashboard.totais.categorias }}</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Cidadãos cadastrados</span>
            <strong class="kpi-valor">{{ dashboard.totais.cidadaos }}</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Descartes registrados</span>
            <strong class="kpi-valor">{{ dashboard.totais.descartes }}</strong>
          </div>
        </div>

        <div class="card dist-card">
          <h2>Distribuição de Descartes por Categoria</h2>
          <p class="subtitulo-card">
            Proporção calculada a partir dos registros reais lançados no sistema.
          </p>

          <p v-if="dashboard.totais.descartes === 0" class="estado-vazio">
            Ainda não há descartes registrados para exibir a distribuição por categoria.
          </p>

          <div v-else class="dist-lista">
            <div
              v-for="item in dashboard.distribuicaoPorCategoria"
              :key="item.categoria_id"
              class="dist-item"
            >
              <div class="dist-topo">
                <span class="dist-nome">
                  <span
                    class="mini-dot"
                    :style="{ backgroundColor: item.cor }"
                    aria-hidden="true"
                  ></span>
                  {{ item.nome }}
                </span>
                <span class="dist-metrica">
                  {{ item.quantidade }} {{ item.quantidade === 1 ? 'registro' : 'registros' }} ({{ item.percentual }}%)
                </span>
              </div>
              <div
                class="barra-fundo"
                role="progressbar"
                :aria-valuenow="item.percentual"
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div
                  class="barra-preenchimento"
                  :style="{ width: `${item.percentual}%`, backgroundColor: item.cor }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- ABA 2: GESTÃO DE PONTOS DE COLETA -->
    <div v-else-if="abaAtiva === 'pontos'" class="admin-grid" role="tabpanel">
      <form
        ref="formPontoRef"
        class="card form-card"
        :class="{ 'em-edicao': editandoPontoId }"
        @submit.prevent="salvarPonto"
      >
        <div class="form-header">
          <h2>{{ editandoPontoId ? 'Editar Ponto de Coleta' : 'Novo Ponto de Coleta' }}</h2>
          <span v-if="editandoPontoId" class="badge-edicao">Modo edição</span>
        </div>

        <div class="field">
          <label for="ponto-nome">Nome do Ponto *</label>
          <input
            id="ponto-nome"
            v-model="formPonto.nome"
            type="text"
            maxlength="120"
            placeholder="Ex: Ecoponto Bairro Centro"
            required
          />
        </div>

        <div class="field-row">
          <div class="field">
            <label for="ponto-cep">CEP</label>
            <div class="cep-group">
              <input
                id="ponto-cep"
                v-model="formPonto.cep"
                type="text"
                placeholder="Ex: 94410-000"
                maxlength="9"
                @blur="buscarCep"
              />
              <button type="button" class="btn-cep" :disabled="buscandoCep" @click="buscarCep">
                {{ buscandoCep ? 'Buscando...' : 'Buscar' }}
              </button>
            </div>
            <small v-if="erroCep" class="erro" role="alert">{{ erroCep }}</small>
          </div>

          <div class="field numero-field">
            <label for="ponto-numero">Número</label>
            <input
              id="ponto-numero"
              v-model="formPonto.numero"
              type="text"
              maxlength="20"
              placeholder="Ex: 120"
            />
          </div>
        </div>

        <div class="field">
          <label for="ponto-logradouro">Rua / Avenida *</label>
          <input
            id="ponto-logradouro"
            v-model="formPonto.logradouro"
            type="text"
            maxlength="150"
            placeholder="Preenchido pelo CEP ou digitado manualmente"
            required
          />
        </div>

        <div class="field-row">
          <div class="field">
            <label for="ponto-bairro">Bairro</label>
            <input
              id="ponto-bairro"
              v-model="formPonto.bairro"
              type="text"
              maxlength="100"
              placeholder="Bairro"
            />
          </div>
          <div class="field">
            <label for="ponto-cidade">Cidade *</label>
            <input
              id="ponto-cidade"
              v-model="formPonto.cidade"
              type="text"
              maxlength="100"
              placeholder="Cidade"
              required
            />
          </div>
          <div class="field uf-field">
            <label for="ponto-uf">UF *</label>
            <input
              id="ponto-uf"
              v-model="formPonto.uf"
              type="text"
              maxlength="2"
              placeholder="RS"
              required
            />
          </div>
        </div>

        <div class="field">
          <label for="ponto-horario">Horário de Funcionamento</label>
          <input
            id="ponto-horario"
            v-model="formPonto.horario"
            type="text"
            maxlength="120"
            placeholder="Ex: Seg a Sex: 08h às 18h"
          />
        </div>

        <div class="field-row">
          <div class="field">
            <label for="ponto-lat">Latitude (opcional)</label>
            <input
              id="ponto-lat"
              v-model="formPonto.lat"
              type="text"
              placeholder="Ex: -30.0811"
            />
          </div>
          <div class="field">
            <label for="ponto-lng">Longitude (opcional)</label>
            <input
              id="ponto-lng"
              v-model="formPonto.lng"
              type="text"
              placeholder="Ex: -51.0233"
            />
          </div>
        </div>
        <small class="dica-coord">
          Deixe em branco para calcular pelo endereço automaticamente ou ajuste manualmente se o pino ficar aproximado.
        </small>

        <fieldset class="field fieldset-materiais">
          <legend>Materiais Aceitos *</legend>
          <p v-if="categorias.length === 0" class="estado-vazio">
            Cadastre pelo menos uma categoria na aba "Categorias" antes de criar um ponto.
          </p>
          <div v-else class="checkbox-grid">
            <label v-for="cat in categorias" :key="cat.id" class="checkbox-item">
              <input v-model="formPonto.materiais" type="checkbox" :value="cat.nome" />
              <span>{{ cat.nome }}</span>
            </label>
          </div>
        </fieldset>

        <p v-if="erroFormPonto" class="erro-box" role="alert">{{ erroFormPonto }}</p>
        <p v-if="sucessoPonto" class="sucesso" role="status">{{ sucessoPonto }}</p>

        <div class="form-actions">
          <button type="submit" class="btn-submit" :disabled="salvandoPonto">
            {{
              salvandoPonto
                ? 'Salvando...'
                : editandoPontoId
                  ? 'Salvar Alterações'
                  : 'Cadastrar Ponto'
            }}
          </button>

          <button
            v-if="editandoPontoId"
            type="button"
            class="btn-cancel"
            :disabled="salvandoPonto"
            @click="cancelarEdicaoPonto"
          >
            Cancelar
          </button>
        </div>
      </form>

      <div class="card list-card">
        <h2>Pontos Cadastrados ({{ pontos.length }})</h2>

        <p v-if="erroListaPontos" class="erro-box" role="alert">{{ erroListaPontos }}</p>
        <p v-if="carregandoPontos" class="estado-vazio">Carregando pontos de coleta...</p>

        <p v-else-if="pontos.length === 0" class="estado-vazio">
          Nenhum ponto de coleta cadastrado no momento.
        </p>

        <div v-else class="lista">
          <article
            v-for="ponto in pontos"
            :key="ponto.id"
            class="ponto-item"
            :class="{ 'item-selecionado': editandoPontoId === ponto.id }"
          >
            <div class="ponto-info">
              <div class="ponto-titulo-row">
                <h3>{{ ponto.nome }}</h3>
                <span v-if="ponto.coordenadasAproximadas" class="badge-aprox">
                  Localização aproximada
                </span>
              </div>
              <p>{{ ponto.endereco }}</p>
              <small>Horário: {{ ponto.horario }}</small>
              <div class="tags">
                <span v-for="mat in ponto.materiais" :key="mat" class="tag">{{ mat }}</span>
              </div>
            </div>

            <div class="ponto-acoes">
              <button
                type="button"
                class="btn-edit"
                :disabled="salvandoPonto || excluindoPontoId === ponto.id"
                @click="iniciarEdicaoPonto(ponto)"
              >
                Editar
              </button>
              <button
                type="button"
                class="btn-delete"
                :disabled="excluindoPontoId === ponto.id"
                @click="removerPonto(ponto)"
              >
                {{ excluindoPontoId === ponto.id ? 'Excluindo...' : 'Excluir' }}
              </button>
            </div>
          </article>
        </div>
      </div>
    </div>

    <!-- ABA 3: GESTÃO DE CATEGORIAS -->
    <div v-else class="admin-grid" role="tabpanel">
      <form
        ref="formCategoriaRef"
        class="card form-card"
        :class="{ 'em-edicao': editandoCategoriaId }"
        @submit.prevent="salvarCategoria"
      >
        <div class="form-header">
          <h2>{{ editandoCategoriaId ? 'Editar Categoria' : 'Nova Categoria de Resíduo' }}</h2>
          <span v-if="editandoCategoriaId" class="badge-edicao">Modo edição</span>
        </div>

        <div class="field">
          <label for="cat-nome">Nome da Categoria *</label>
          <input
            id="cat-nome"
            v-model="formCategoria.nome"
            type="text"
            maxlength="80"
            placeholder="Ex: Lâmpadas Fluorescentes"
            required
          />
        </div>

        <div class="field">
          <label for="cat-cor">Cor do Círculo</label>
          <select id="cat-cor" v-model="formCategoria.temaIndex">
            <option v-for="(tema, idx) in temasCategoria" :key="tema.nome" :value="idx">
              {{ tema.nome }}
            </option>
          </select>
        </div>

        <fieldset class="field fieldset-materiais">
          <legend>Ícone do Resíduo</legend>
          <div class="icon-picker">
            <button
              v-for="ic in ICONES_DISPONIVEIS"
              :key="ic.id"
              type="button"
              class="icon-option"
              :class="{ selecionado: formCategoria.icone === ic.id }"
              :title="ic.rotulo"
              :aria-pressed="formCategoria.icone === ic.id"
              @click="formCategoria.icone = ic.id"
            >
              <span
                class="icon-preview"
                :style="{
                  background: `linear-gradient(135deg, ${temasCategoria[formCategoria.temaIndex]?.borda || '#10b981'}, ${temasCategoria[formCategoria.temaIndex]?.cor || '#059669'})`
                }"
              >
                <CategoriaIcone :nome="ic.id" :tamanho="20" />
              </span>
              <small>{{ ic.rotulo }}</small>
            </button>
          </div>
        </fieldset>

        <div class="field">
          <label for="cat-descricao">Descrição dos Materiais *</label>
          <textarea
            id="cat-descricao"
            v-model="formCategoria.descricao"
            rows="3"
            maxlength="300"
            placeholder="Ex: Lâmpadas tubulares, compactas e de LED sem quebra."
            required
          ></textarea>
        </div>

        <div class="field">
          <label for="cat-dica">Orientação de Descarte *</label>
          <textarea
            id="cat-dica"
            v-model="formCategoria.dica"
            rows="3"
            maxlength="300"
            placeholder="Ex: Embale na caixa original ou em papelão para evitar rompimento."
            required
          ></textarea>
        </div>

        <p v-if="erroFormCategoria" class="erro-box" role="alert">{{ erroFormCategoria }}</p>
        <p v-if="sucessoCategoria" class="sucesso" role="status">{{ sucessoCategoria }}</p>

        <div class="form-actions">
          <button type="submit" class="btn-submit" :disabled="salvandoCategoria">
            {{
              salvandoCategoria
                ? 'Salvando...'
                : editandoCategoriaId
                  ? 'Salvar Categoria'
                  : 'Cadastrar Categoria'
            }}
          </button>

          <button
            v-if="editandoCategoriaId"
            type="button"
            class="btn-cancel"
            :disabled="salvandoCategoria"
            @click="cancelarEdicaoCategoria"
          >
            Cancelar
          </button>
        </div>
      </form>

      <div class="card list-card">
        <h2>Categorias Cadastradas ({{ categorias.length }})</h2>

        <p v-if="erroListaCategorias" class="erro-box" role="alert">{{ erroListaCategorias }}</p>

        <p v-if="categorias.length === 0" class="estado-vazio">
          Nenhuma categoria cadastrada no momento.
        </p>

        <div v-else class="lista">
          <article
            v-for="cat in categorias"
            :key="cat.id"
            class="ponto-item"
            :class="{ 'item-selecionado': editandoCategoriaId === cat.id }"
          >
            <div class="ponto-info">
              <div class="ponto-titulo-row">
                <span
                  class="cat-badge-icone"
                  :style="{
                    background: `linear-gradient(135deg, ${cat.borda}, ${cat.cor})`,
                    color: '#ffffff'
                  }"
                  aria-hidden="true"
                >
                  <CategoriaIcone :nome="cat.icone" :tamanho="18" />
                </span>
                <h3>{{ cat.nome }}</h3>
              </div>
              <p>{{ cat.descricao }}</p>
              <small><strong>Orientação:</strong> {{ cat.dica }}</small>
            </div>

            <div class="ponto-acoes">
              <button
                type="button"
                class="btn-edit"
                :disabled="salvandoCategoria || excluindoCategoriaId === cat.id"
                @click="iniciarEdicaoCategoria(cat)"
              >
                Editar
              </button>
              <button
                type="button"
                class="btn-delete"
                :disabled="excluindoCategoriaId === cat.id"
                @click="removerCategoria(cat)"
              >
                {{ excluindoCategoriaId === cat.id ? 'Excluindo...' : 'Excluir' }}
              </button>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.admin-page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 2.5rem 1.5rem;
}

.header {
  margin-bottom: 1.5rem;
}

.header h1 {
  color: #1b4332;
  font-size: 2rem;
}

.header p {
  color: #4b5563;
  margin-top: 0.35rem;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-bottom: 1.75rem;
  border-bottom: 2px solid #d8f3dc;
  padding-bottom: 0.75rem;
}

.tab-btn {
  background-color: #f0fdf4;
  color: #1b4332;
  border: 1px solid #b7e4c7;
  padding: 0.6rem 1.1rem;
  border-radius: 8px;
  font-size: 0.94rem;
  font-weight: 600;
  cursor: pointer;
}

.tab-btn:hover {
  background-color: #d8f3dc;
}

.tab-btn.ativa {
  background-color: #1b4332;
  color: #ffffff;
  border-color: #1b4332;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.1rem;
  margin-bottom: 1.75rem;
}

@media (max-width: 850px) {
  .kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 500px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}

.kpi-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 1.25rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-top: 4px solid #2d6a4f;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.kpi-label {
  font-size: 0.88rem;
  color: #4b5563;
  font-weight: 600;
}

.kpi-valor {
  font-size: 2rem;
  color: #1b4332;
  line-height: 1.1;
}

.dist-card h2 {
  margin-bottom: 0.35rem !important;
}

.subtitulo-card {
  font-size: 0.9rem;
  color: #6b7280;
  margin-bottom: 1.25rem;
}

.dist-lista {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.dist-item {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.dist-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.92rem;
}

.dist-nome {
  font-weight: 600;
  color: #1f2937;
  display: inline-flex;
  align-items: center;
}

.mini-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 0.45rem;
}

.dist-metrica {
  color: #4b5563;
  font-size: 0.86rem;
}

.barra-fundo {
  width: 100%;
  height: 10px;
  background-color: #e5e7eb;
  border-radius: 999px;
  overflow: hidden;
}

.barra-preenchimento {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.admin-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  align-items: start;
}

@media (max-width: 850px) {
  .admin-grid {
    grid-template-columns: 1fr;
  }
}

.card {
  background: #ffffff;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 2px solid transparent;
}

.card.em-edicao {
  border-color: #40916c;
}

.form-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}

.card h2 {
  color: #1b4332;
  font-size: 1.3rem;
  margin-bottom: 1.25rem;
}

.form-header h2 {
  margin-bottom: 0;
}

.badge-edicao {
  background-color: #d8f3dc;
  color: #1b4332;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-bottom: 1rem;
  flex: 1;
}

.field label,
.fieldset-materiais legend {
  font-size: 0.9rem;
  font-weight: 600;
  color: #374151;
}

.fieldset-materiais {
  border: none;
  padding: 0;
  margin-top: 0.25rem;
}

.field input[type='text'],
.field select,
.field textarea {
  padding: 0.6rem 0.8rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.95rem;
  font-family: inherit;
  background-color: #ffffff;
}

.field input:focus,
.field select:focus,
.field textarea:focus {
  outline: none;
  border-color: #2d6a4f;
  box-shadow: 0 0 0 2px rgba(45, 106, 79, 0.15);
}

.field-row {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.numero-field {
  max-width: 115px;
}

.uf-field {
  max-width: 75px;
}

.cep-group {
  display: flex;
  gap: 0.5rem;
}

.cep-group input {
  flex: 1;
}

.btn-cep {
  background-color: #40916c;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0 0.9rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-cep:hover:not(:disabled) {
  background-color: #2d6a4f;
}

.btn-cep:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.dica-coord {
  display: block;
  color: #6b7280;
  font-size: 0.8rem;
  margin-top: -0.65rem;
  margin-bottom: 0.9rem;
}

.checkbox-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
  margin-top: 0.35rem;
}

.checkbox-item {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-weight: 400 !important;
  cursor: pointer;
}

.icon-picker {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
  margin-top: 0.35rem;
}

.icon-option {
  background: #f9fafb;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0.45rem 0.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}

.icon-option:hover {
  background-color: #f3f4f6;
}

.icon-option.selecionado {
  border-color: #1b4332;
  background-color: #f0fdf4;
  box-shadow: 0 0 0 2px rgba(27, 67, 50, 0.2);
}

.icon-preview {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.btn-submit {
  flex: 1;
  background-color: #1b4332;
  color: #ffffff;
  border: none;
  padding: 0.8rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-submit:hover:not(:disabled) {
  background-color: #2d6a4f;
}

.btn-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.btn-cancel {
  background-color: #f3f4f6;
  color: #374151;
  border: 1px solid #d1d5db;
  padding: 0.8rem 1.1rem;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancel:hover:not(:disabled) {
  background-color: #e5e7eb;
}

.erro {
  color: #dc2626;
  font-size: 0.85rem;
}

.erro-box {
  color: #b91c1c;
  background-color: #fee2e2;
  padding: 0.65rem;
  border-radius: 6px;
  font-size: 0.88rem;
  margin-bottom: 0.75rem;
}

.sucesso {
  color: #15803d;
  background-color: #dcfce7;
  padding: 0.65rem;
  border-radius: 6px;
  font-size: 0.9rem;
  margin-bottom: 0.75rem;
  text-align: center;
}

.estado-vazio {
  color: #6b7280;
  background-color: #f9fafb;
  border: 1px dashed #d1d5db;
  padding: 1rem;
  border-radius: 8px;
  text-align: center;
  font-size: 0.92rem;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.ponto-item {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.ponto-item.item-selecionado {
  border-color: #40916c;
  background-color: #f0fdf4;
}

.ponto-titulo-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}

.cat-badge-icone {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ponto-info h3 {
  color: #1b4332;
  font-size: 1.05rem;
  margin: 0;
}

.badge-aprox {
  background-color: #fef3c7;
  color: #92400e;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.12rem 0.5rem;
  border-radius: 999px;
}

.ponto-info p {
  font-size: 0.9rem;
  color: #4b5563;
  margin-bottom: 0.25rem;
}

.ponto-info small {
  color: #6b7280;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.6rem;
}

.tag {
  background-color: #d8f3dc;
  color: #1b4332;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
}

.ponto-acoes {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  flex-shrink: 0;
}

.btn-edit {
  background-color: #d8f3dc;
  color: #1b4332;
  border: none;
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-edit:hover:not(:disabled) {
  background-color: #b7e4c7;
}

.btn-delete {
  background-color: #fee2e2;
  color: #b91c1c;
  border: none;
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-delete:hover:not(:disabled) {
  background-color: #fecaca;
}
</style>