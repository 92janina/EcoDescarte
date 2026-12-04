<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { listarPontos } from '../services/pontosService'
import { listarCategorias } from '../services/categoriasService'
import {
  listarDescartes,
  criarDescarte,
  excluirDescarte as removerDescarteService
} from '../services/descartesService'

function obterDataHojeLocal() {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

const categorias = ref([])
const pontosCadastrados = ref([])
const descartes = ref([])

const carregando = ref(true)
const salvando = ref(false)
const excluindoId = ref(null)

const erroCarga = ref('')
const erroForm = ref('')
const erroHistorico = ref('')
const mensagemSucesso = ref('')

const dataMaxima = obterDataHojeLocal()

function criarFormVazio() {
  return {
    categoriaId: '',
    pontoId: '',
    quantidade: '',
    data: obterDataHojeLocal(),
    observacao: ''
  }
}

const form = ref(criarFormVazio())

function formatarPonto(ponto) {
  return `${ponto.nome} - ${ponto.endereco}`
}

const categoriaSelecionada = computed(() => {
  return categorias.value.find((c) => c.id === form.value.categoriaId) || null
})

const pontoSelecionado = computed(() => {
  return pontosCadastrados.value.find((p) => p.id === form.value.pontoId) || null
})

const pontosFiltrados = computed(() => {
  if (!categoriaSelecionada.value) return pontosCadastrados.value
  const nomeCat = categoriaSelecionada.value.nome
  const idCat = categoriaSelecionada.value.id

  return pontosCadastrados.value.filter(
    (p) =>
      (Array.isArray(p.materiais) && p.materiais.includes(nomeCat)) ||
      (Array.isArray(p.materiaisIds) && p.materiaisIds.includes(idCat))
  )
})

watch(
  () => form.value.categoriaId,
  () => {
    const idsValidos = pontosFiltrados.value.map((p) => p.id)
    if (form.value.pontoId && !idsValidos.includes(form.value.pontoId)) {
      form.value.pontoId = ''
    }
  }
)

onMounted(async () => {
  try {
    const [listaPontos, listaCategorias, historicoUsuario] = await Promise.all([
      listarPontos(),
      listarCategorias(),
      listarDescartes()
    ])
    pontosCadastrados.value = listaPontos
    categorias.value = listaCategorias
    descartes.value = historicoUsuario
  } catch {
    erroCarga.value = 'Não foi possível carregar os dados do seu histórico no momento.'
  } finally {
    carregando.value = false
  }
})

function validarFormulario() {
  if (!categoriaSelecionada.value) {
    return 'Selecione o tipo de material descartado.'
  }

  if (!pontoSelecionado.value) {
    return 'Selecione o ponto de coleta onde o descarte foi realizado.'
  }

  const qtd = form.value.quantidade.trim()
  if (!qtd) {
    return 'Informe a quantidade ou descrição do material.'
  }
  if (qtd.length > 100) {
    return 'A quantidade deve ter no máximo 100 caracteres.'
  }

  if (!form.value.data) {
    return 'Informe a data do descarte.'
  }
  if (form.value.data > obterDataHojeLocal()) {
    return 'A data do descarte não pode ser futura.'
  }

  if (form.value.observacao.trim().length > 250) {
    return 'A observação deve ter no máximo 250 caracteres.'
  }

  return ''
}

async function registrarDescarte() {
  erroForm.value = ''
  const mensagemErro = validarFormulario()
  if (mensagemErro) {
    erroForm.value = mensagemErro
    return
  }

  salvando.value = true
  try {
    const novoRegistro = await criarDescarte({
      categoria_id: categoriaSelecionada.value.id,
      categoria: categoriaSelecionada.value.nome,
      ponto_id: pontoSelecionado.value.id,
      ponto: formatarPonto(pontoSelecionado.value),
      quantidade: form.value.quantidade.trim(),
      data: form.value.data,
      observacao: form.value.observacao.trim()
    })

    descartes.value.unshift(novoRegistro)
    form.value = criarFormVazio()

    mensagemSucesso.value = 'Descarte registrado com sucesso!'
    setTimeout(() => {
      mensagemSucesso.value = ''
    }, 3500)
  } catch (err) {
    erroForm.value = err?.message || 'Não foi possível registrar o descarte. Tente novamente.'
  } finally {
    salvando.value = false
  }
}

async function excluirDescarte(item) {
  const confirmou = window.confirm(
    `Deseja excluir o registro de "${item.categoria}" (${formatarData(item.data)})?`
  )
  if (!confirmou) return

  erroHistorico.value = ''
  excluindoId.value = item.id
  try {
    descartes.value = await removerDescarteService(item.id)
  } catch (err) {
    erroHistorico.value = err?.message || 'Erro ao excluir o registro.'
  } finally {
    excluindoId.value = null
  }
}

function formatarData(dataIso) {
  if (!dataIso) return ''
  const [ano, mes, dia] = dataIso.split('-')
  return `${dia}/${mes}/${ano}`
}

const totalDescartes = computed(() => descartes.value.length)

const categoriasDiferentes = computed(() => {
  return new Set(descartes.value.map((d) => d.categoria_id ?? d.categoria)).size
})

const pontosVisitados = computed(() => {
  return new Set(descartes.value.map((d) => d.ponto_id ?? d.ponto)).size
})
</script>

<template>
  <section class="descartes-page">
    <div class="header">
      <h1>Meus Descartes</h1>
      <p>Registre seus descartes conscientes e acompanhe seu histórico individual.</p>
    </div>

    <p v-if="erroCarga" class="erro-box" role="alert">{{ erroCarga }}</p>

    <!-- Indicadores rápidos -->
    <div class="stats-grid">
      <div class="stat-card">
        <span class="stat-number">{{ totalDescartes }}</span>
        <span class="stat-label">Descartes Realizados</span>
      </div>
      <div class="stat-card">
        <span class="stat-number">{{ categoriasDiferentes }}</span>
        <span class="stat-label">Tipos de Materiais</span>
      </div>
      <div class="stat-card">
        <span class="stat-number">{{ pontosVisitados }}</span>
        <span class="stat-label">Pontos Utilizados</span>
      </div>
    </div>

    <div class="content-grid">
      <!-- Formulário de Novo Registro -->
      <form class="card form-card" @submit.prevent="registrarDescarte">
        <h2>Registrar Novo Descarte</h2>

        <div class="field">
          <label for="descarte-categoria">Tipo de Material *</label>
          <select id="descarte-categoria" v-model="form.categoriaId" required>
            <option value="" disabled>Selecione uma categoria</option>
            <option v-for="cat in categorias" :key="cat.id" :value="cat.id">
              {{ cat.nome }}
            </option>
          </select>
        </div>

        <div class="field">
          <label for="descarte-ponto">Ponto de Coleta *</label>
          <select
            id="descarte-ponto"
            v-model="form.pontoId"
            required
            :disabled="pontosFiltrados.length === 0"
          >
            <option value="" disabled>
              {{
                pontosFiltrados.length === 0
                  ? 'Nenhum ponto aceita este material'
                  : 'Selecione o local do descarte'
              }}
            </option>
            <option v-for="p in pontosFiltrados" :key="p.id" :value="p.id">
              {{ formatarPonto(p) }}
            </option>
          </select>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="descarte-quantidade">Quantidade / Descrição *</label>
            <input
              id="descarte-quantidade"
              v-model="form.quantidade"
              type="text"
              maxlength="100"
              placeholder="Ex: 2 litros, 3 kg, 1 celular"
              required
            />
          </div>

          <div class="field date-field">
            <label for="descarte-data">Data *</label>
            <input
              id="descarte-data"
              v-model="form.data"
              type="date"
              :max="dataMaxima"
              required
            />
          </div>
        </div>

        <div class="field">
          <label for="descarte-observacao">Observação (opcional)</label>
          <input
            id="descarte-observacao"
            v-model="form.observacao"
            type="text"
            maxlength="250"
            placeholder="Ex: Material limpo e separado"
          />
        </div>

        <p v-if="erroForm" class="erro-box" role="alert">{{ erroForm }}</p>
        <p v-if="mensagemSucesso" class="sucesso" role="status">{{ mensagemSucesso }}</p>

        <button type="submit" class="btn-submit" :disabled="salvando">
          {{ salvando ? 'Salvando registro...' : 'Salvar Registro' }}
        </button>
      </form>

      <!-- Histórico -->
      <div class="card history-card">
        <h2>Histórico de Descartes</h2>

        <p v-if="erroHistorico" class="erro-box" role="alert">{{ erroHistorico }}</p>
        <p v-if="carregando" class="vazio">Carregando seu histórico...</p>

        <p v-else-if="descartes.length === 0" class="vazio">
          Você ainda não registrou nenhum descarte nesta conta. Comece usando o formulário ao lado!
        </p>

        <div v-else class="lista">
          <article v-for="item in descartes" :key="item.id" class="registro-item">
            <div class="registro-info">
              <div class="registro-topo">
                <span class="tag">{{ item.categoria }}</span>
                <span class="data">{{ formatarData(item.data) }}</span>
              </div>
              <h3>{{ item.quantidade }}</h3>
              <p class="ponto">{{ item.ponto }}</p>
              <small v-if="item.observacao" class="obs">{{ item.observacao }}</small>
            </div>

            <button
              type="button"
              class="btn-delete"
              :disabled="excluindoId === item.id"
              :aria-label="`Excluir registro de ${item.categoria}`"
              @click="excluirDescarte(item)"
            >
              {{ excluindoId === item.id ? 'Excluindo...' : 'Excluir' }}
            </button>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.descartes-page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 2.5rem 1.5rem;
}

.header {
  margin-bottom: 1.75rem;
}

.header h1 {
  color: #1b4332;
  font-size: 2rem;
}

.header p {
  color: #4b5563;
  margin-top: 0.35rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.25rem;
  margin-bottom: 2rem;
}

@media (max-width: 700px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

.stat-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 1.25rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-left: 5px solid #2d6a4f;
  display: flex;
  flex-direction: column;
}

.stat-number {
  font-size: 2rem;
  font-weight: 700;
  color: #1b4332;
}

.stat-label {
  font-size: 0.9rem;
  color: #4b5563;
  margin-top: 0.2rem;
}

.content-grid {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 2rem;
  align-items: start;
}

@media (max-width: 850px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}

.card {
  background: #ffffff;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.card h2 {
  color: #1b4332;
  font-size: 1.3rem;
  margin-bottom: 1.25rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-bottom: 1rem;
  flex: 1;
}

.field label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #374151;
}

.field input,
.field select {
  padding: 0.65rem 0.8rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.95rem;
  background-color: #ffffff;
}

.field input:focus,
.field select:focus {
  outline: none;
  border-color: #2d6a4f;
  box-shadow: 0 0 0 2px rgba(45, 106, 79, 0.15);
}

.field-row {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.date-field {
  max-width: 165px;
}

.btn-submit {
  width: 100%;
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
  padding: 0.6rem;
  border-radius: 6px;
  font-size: 0.9rem;
  margin-bottom: 0.75rem;
  text-align: center;
}

.vazio {
  color: #6b7280;
  font-size: 0.95rem;
  padding: 1rem 0;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.registro-item {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.registro-topo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.45rem;
}

.tag {
  background-color: #d8f3dc;
  color: #1b4332;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
}

.data {
  font-size: 0.82rem;
  color: #6b7280;
}

.registro-info h3 {
  color: #1f2937;
  font-size: 1.05rem;
  margin-bottom: 0.25rem;
}

.ponto {
  font-size: 0.9rem;
  color: #4b5563;
}

.obs {
  display: block;
  margin-top: 0.3rem;
  color: #6b7280;
}

.btn-delete {
  background-color: #fee2e2;
  color: #b91c1c;
  border: none;
  padding: 0.4rem 0.7rem;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}

.btn-delete:hover:not(:disabled) {
  background-color: #fecaca;
}

.btn-delete:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
</style>