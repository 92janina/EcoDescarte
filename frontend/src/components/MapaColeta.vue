<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import L from 'leaflet'
import { listarPontos } from '../services/pontosService'
import { listarCategorias } from '../services/categoriasService'
import CategoriaIcone from './CategoriaIcone.vue'

const iconePadrao = L.divIcon({
  className: 'eco-pin',
  html: `
    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="42" viewBox="0 0 24 36" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z" fill="#1b4332" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="5" fill="#d8f3dc"/>
    </svg>
  `,
  iconSize: [30, 42],
  iconAnchor: [15, 42],
  popupAnchor: [0, -38]
})

const pontos = ref([])
const categorias = ref([])
const categoriasSelecionadas = ref([])
const termoBusca = ref('')

const carregando = ref(true)
const erroCarga = ref('')
const localizacaoUsuario = ref(null)
const statusGeo = ref('')
const buscandoGeo = ref(false)
const pontoAtivoId = ref(null)

const mapaContainer = ref(null)
let mapa = null
let camadaMarcadores = null
let marcadorUsuario = null
const marcadoresPorCoordenada = new Map()

function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function alternarCategoria(nomeCategoria) {
  const idx = categoriasSelecionadas.value.indexOf(nomeCategoria)
  if (idx === -1) {
    categoriasSelecionadas.value.push(nomeCategoria)
  } else {
    categoriasSelecionadas.value.splice(idx, 1)
  }
}

function removerFiltroCategoria(nomeCategoria) {
  categoriasSelecionadas.value = categoriasSelecionadas.value.filter(
    (nome) => nome !== nomeCategoria
  )
}

function limparFiltros() {
  categoriasSelecionadas.value = []
  termoBusca.value = ''
}

const totalFiltrosAtivos = computed(() => {
  return categoriasSelecionadas.value.length + (termoBusca.value.trim() ? 1 : 0)
})

const categoriasSelecionadasObjetos = computed(() => {
  return categoriasSelecionadas.value
    .map((nome) => categorias.value.find((c) => c.nome === nome))
    .filter(Boolean)
})

const pontosFiltrados = computed(() => {
  const busca = termoBusca.value.trim().toLowerCase()
  const buscaNumerica = busca.replace(/\D/g, '')

  const lista = pontos.value.filter((ponto) => {
    const materiaisPonto = ponto.materiais || []
    const bateCategorias =
      categoriasSelecionadas.value.length === 0 ||
      categoriasSelecionadas.value.some((catNome) => materiaisPonto.includes(catNome))

    if (!bateCategorias) return false
    if (!busca) return true

    const camposTexto = [
      ponto.nome,
      ponto.endereco,
      ponto.bairro,
      ponto.cidade,
      ponto.uf
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const cepLimpo = (ponto.cep || '').replace(/\D/g, '')
    const bateCep = buscaNumerica.length >= 3 && cepLimpo.includes(buscaNumerica)

    return camposTexto.includes(busca) || bateCep
  })

  if (!localizacaoUsuario.value) return lista

  return [...lista]
    .map((ponto) => {
      const lat = Number(ponto.lat)
      const lng = Number(ponto.lng)
      const distanciaKm =
        Number.isFinite(lat) && Number.isFinite(lng)
          ? calcularDistanciaKm(
              localizacaoUsuario.value.lat,
              localizacaoUsuario.value.lng,
              lat,
              lng
            )
          : null
      return { ...ponto, distanciaKm }
    })
    .sort((a, b) => (a.distanciaKm ?? Infinity) - (b.distanciaKm ?? Infinity))
})

// Monta o conteúdo do popup usando DOM + textContent para evitar injeção de HTML (XSS)
function criarPopupGrupo(grupo) {
  const container = document.createElement('div')
  container.style.minWidth = '200px'
  container.style.maxWidth = '270px'

  if (grupo.length > 1) {
    const avisoGrupo = document.createElement('div')
    avisoGrupo.textContent = `${grupo.length} pontos neste local`
    avisoGrupo.style.fontSize = '11px'
    avisoGrupo.style.fontWeight = '700'
    avisoGrupo.style.color = '#1b4332'
    avisoGrupo.style.backgroundColor = '#d8f3dc'
    avisoGrupo.style.padding = '3px 6px'
    avisoGrupo.style.borderRadius = '4px'
    avisoGrupo.style.marginBottom = '8px'
    container.appendChild(avisoGrupo)
  }

  grupo.forEach((ponto, index) => {
    const bloco = document.createElement('div')
    if (index > 0) {
      bloco.style.borderTop = '1px solid #e5e7eb'
      bloco.style.paddingTop = '8px'
      bloco.style.marginTop = '8px'
    }

    const titulo = document.createElement('strong')
    titulo.textContent = ponto.nome || 'Ponto de Coleta'
    titulo.style.display = 'block'
    titulo.style.color = '#1b4332'
    titulo.style.fontSize = '14px'
    bloco.appendChild(titulo)

    if (ponto.coordenadasAproximadas) {
      const badgeAprox = document.createElement('span')
      badgeAprox.textContent = 'Localização aproximada'
      badgeAprox.style.display = 'inline-block'
      badgeAprox.style.fontSize = '11px'
      badgeAprox.style.color = '#92400e'
      badgeAprox.style.backgroundColor = '#fef3c7'
      badgeAprox.style.padding = '1px 6px'
      badgeAprox.style.borderRadius = '4px'
      badgeAprox.style.marginTop = '3px'
      bloco.appendChild(badgeAprox)
    }

    const enderecoEl = document.createElement('div')
    enderecoEl.textContent = ponto.endereco || ''
    enderecoEl.style.fontSize = '12px'
    enderecoEl.style.color = '#374151'
    enderecoEl.style.marginTop = '4px'
    bloco.appendChild(enderecoEl)

    const horarioEl = document.createElement('div')
    horarioEl.textContent = `Horário: ${ponto.horario || 'Não informado'}`
    horarioEl.style.fontSize = '12px'
    horarioEl.style.color = '#4b5563'
    horarioEl.style.marginTop = '2px'
    bloco.appendChild(horarioEl)

    const materiaisWrap = document.createElement('div')
    materiaisWrap.style.marginTop = '6px'
    materiaisWrap.style.fontSize = '12px'

    const labelAceita = document.createElement('strong')
    labelAceita.textContent = 'Aceita: '
    materiaisWrap.appendChild(labelAceita)

    const listaMateriais = document.createElement('span')
    listaMateriais.textContent = (ponto.materiais || []).join(', ')
    materiaisWrap.appendChild(listaMateriais)

    bloco.appendChild(materiaisWrap)
    container.appendChild(bloco)
  })

  return container
}

function atualizarMarcadores() {
  if (!camadaMarcadores) return
  camadaMarcadores.clearLayers()
  marcadoresPorCoordenada.clear()

  const gruposPorCoordenada = new Map()

  pontosFiltrados.value.forEach((ponto) => {
    const lat = Number(ponto.lat)
    const lng = Number(ponto.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return

    const chave = `${lat.toFixed(5)},${lng.toFixed(5)}`
    if (!gruposPorCoordenada.has(chave)) {
      gruposPorCoordenada.set(chave, { chave, lat, lng, pontos: [] })
    }
    gruposPorCoordenada.get(chave).pontos.push(ponto)
  })

  const coordenadas = []

  gruposPorCoordenada.forEach((grupo) => {
    const popupDom = criarPopupGrupo(grupo.pontos)

    const marker = L.marker([grupo.lat, grupo.lng], { icon: iconePadrao })
      .addTo(camadaMarcadores)
      .bindPopup(popupDom)

    marcadoresPorCoordenada.set(grupo.chave, marker)
    coordenadas.push([grupo.lat, grupo.lng])
  })

  if (localizacaoUsuario.value) {
    coordenadas.push([localizacaoUsuario.value.lat, localizacaoUsuario.value.lng])
  }

  if (coordenadas.length > 0 && mapa) {
    mapa.fitBounds(coordenadas, { padding: [50, 50], maxZoom: 14 })
  }
}

function usarMinhaLocalizacao() {
  statusGeo.value = ''

  if (!navigator.geolocation) {
    statusGeo.value =
      'Seu navegador não suporta geolocalização. Use a busca por cidade, bairro ou CEP.'
    return
  }

  buscandoGeo.value = true
  navigator.geolocation.getCurrentPosition(
    (posicao) => {
      buscandoGeo.value = false
      const { latitude, longitude } = posicao.coords
      localizacaoUsuario.value = { lat: latitude, lng: longitude }
      statusGeo.value = 'Pontos ordenados pela proximidade com a sua localização.'

      if (mapa) {
        if (marcadorUsuario) {
          marcadorUsuario.remove()
        }
        const popupUsuario = document.createElement('strong')
        popupUsuario.textContent = 'Sua localização atual'

        marcadorUsuario = L.circleMarker([latitude, longitude], {
          radius: 8,
          color: '#1d4ed8',
          fillColor: '#3b82f6',
          fillOpacity: 0.9,
          weight: 2
        })
          .addTo(mapa)
          .bindPopup(popupUsuario)
      }

      atualizarMarcadores()
    },
    () => {
      buscandoGeo.value = false
      statusGeo.value =
        'Não foi possível obter sua localização. Busque manualmente por cidade, bairro ou CEP.'
    },
    { enableHighAccuracy: false, timeout: 8000 }
  )
}

function focarNoPonto(ponto) {
  const lat = Number(ponto.lat)
  const lng = Number(ponto.lng)
  if (!mapa || !Number.isFinite(lat) || !Number.isFinite(lng)) return

  pontoAtivoId.value = ponto.id
  mapa.setView([lat, lng], 15)

  const chave = `${lat.toFixed(5)},${lng.toFixed(5)}`
  const marker = marcadoresPorCoordenada.get(chave)
  if (marker) {
    marker.openPopup()
  }

  if (window.innerWidth <= 920) {
    mapaContainer.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

onMounted(async () => {
  mapa = L.map(mapaContainer.value).setView([-30.045, -51.15], 11)

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(mapa)

  camadaMarcadores = L.layerGroup().addTo(mapa)

  try {
    const [listaPontos, listaCategorias] = await Promise.all([
      listarPontos(),
      listarCategorias()
    ])
    pontos.value = listaPontos
    categorias.value = listaCategorias
    atualizarMarcadores()
  } catch {
    erroCarga.value = 'Não foi possível carregar os pontos de coleta no momento.'
  } finally {
    carregando.value = false
  }
})

onUnmounted(() => {
  if (mapa) {
    mapa.remove()
    mapa = null
  }
})

watch(
  [categoriasSelecionadas, termoBusca],
  () => {
    atualizarMarcadores()
  },
  { deep: true }
)
</script>

<template>
  <section id="mapa-secao" class="mapa-wrapper" aria-labelledby="titulo-mapa">
    <div class="secao-cabecalho">
      <h2 id="titulo-mapa">Encontrar pontos próximos</h2>
      <p>Busque por cidade, bairro ou CEP, filtre pelos materiais e visualize no mapa.</p>
    </div>

    <div class="recycle-card">
      <!-- PAINEL ESQUERDO: BUSCA, ÍCONES DE RESÍDUOS E LISTA -->
      <div class="painel-esquerdo">
        <!-- Barra de busca + botão de geolocalização -->
        <div class="busca-grupo">
          <div class="campo-busca-box">
            <label for="busca-localizacao" class="sr-only">
              Buscar por cidade, bairro ou CEP
            </label>
            <svg
              class="icone-lupa"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>

            <input
              id="busca-localizacao"
              v-model="termoBusca"
              type="text"
              placeholder="Cidade, bairro, CEP ou nome..."
            />

            <button
              v-if="termoBusca"
              type="button"
              class="btn-limpar-texto"
              aria-label="Limpar texto da busca"
              @click="termoBusca = ''"
            >
              &times;
            </button>
          </div>

          <button
            type="button"
            class="btn-minha-localizacao"
            :class="{ ativo: Boolean(localizacaoUsuario) }"
            :disabled="buscandoGeo"
            @click="usarMinhaLocalizacao"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3" />
              <path d="M12 19v3" />
              <path d="M2 12h3" />
              <path d="M19 12h3" />
            </svg>
            <span>{{ buscandoGeo ? 'Localizando...' : 'Usar minha localização' }}</span>
          </button>
        </div>

        <p v-if="statusGeo" class="aviso-geo" role="status">{{ statusGeo }}</p>
        <p v-if="erroCarga" class="aviso-erro" role="alert">{{ erroCarga }}</p>

        <!-- Grade de ícones de materiais (seleção múltipla) -->
        <div class="filtro-materiais-bloco">
          <div class="filtro-materiais-topo">
            <span class="filtro-titulo">Entregar recicláveis</span>
            <button
              v-if="totalFiltrosAtivos > 0"
              type="button"
              class="btn-limpar-tudo"
              @click="limparFiltros"
            >
              Limpar ({{ totalFiltrosAtivos }})
            </button>
          </div>

          <div class="materiais-grid" role="group" aria-label="Filtrar pontos por material">
            <button
              v-for="cat in categorias"
              :key="cat.id"
              type="button"
              class="material-tile"
              :class="{
                selecionado: categoriasSelecionadas.includes(cat.nome),
                esmaecido:
                  categoriasSelecionadas.length > 0 &&
                  !categoriasSelecionadas.includes(cat.nome)
              }"
              :aria-pressed="categoriasSelecionadas.includes(cat.nome)"
              @click="alternarCategoria(cat.nome)"
            >
              <span
                class="tile-quadrado"
                :style="{
                  background: `linear-gradient(135deg, ${cat.borda} 0%, ${cat.cor} 100%)`
                }"
              >
                <CategoriaIcone :nome="cat.icone" :tamanho="24" />
              </span>
              <span class="tile-nome">{{ cat.nome }}</span>
            </button>
          </div>
        </div>

        <!-- Contador e etiquetas (chips) dos filtros selecionados -->
        <div class="resultados-resumo">
          <span class="contador-pontos">
            {{
              pontosFiltrados.length === 1
                ? 'Encontrado 1 ponto'
                : `Encontrados ${pontosFiltrados.length} pontos`
            }}
          </span>

          <div v-if="categoriasSelecionadasObjetos.length > 0" class="chips-ativos">
            <button
              v-for="cat in categoriasSelecionadasObjetos"
              :key="cat.id"
              type="button"
              class="chip-filtro"
              :style="{ backgroundColor: cat.cor }"
              :aria-label="`Remover filtro ${cat.nome}`"
              @click="removerFiltroCategoria(cat.nome)"
            >
              <CategoriaIcone :nome="cat.icone" :tamanho="13" />
              <span>{{ cat.nome }}</span>
              <span class="chip-x" aria-hidden="true">&times;</span>
            </button>
          </div>
        </div>

        <!-- Lista textual sincronizada com o mapa -->
        <div class="lista-container">
          <p v-if="carregando" class="estado-lista">Carregando pontos de coleta...</p>

          <p v-else-if="pontosFiltrados.length === 0" class="estado-lista">
            Nenhum ponto de coleta encontrado para os filtros atuais.
          </p>

          <ul v-else class="lista-pontos">
            <li
              v-for="ponto in pontosFiltrados"
              :key="ponto.id"
              class="item-ponto"
              :class="{ 'item-ativo': pontoAtivoId === ponto.id }"
              @click="focarNoPonto(ponto)"
            >
              <div class="item-topo">
                <strong>{{ ponto.nome }}</strong>
                <div class="badges-topo">
                  <span v-if="ponto.distanciaKm != null" class="badge-distancia">
                    {{ ponto.distanciaKm.toFixed(1) }} km
                  </span>
                  <span v-if="ponto.coordenadasAproximadas" class="badge-aprox">
                    Aproximado
                  </span>
                </div>
              </div>

              <p class="item-endereco">{{ ponto.endereco }}</p>
              <p class="item-horario">{{ ponto.horario }}</p>

              <div class="item-materiais-tags">
                <span v-for="mat in ponto.materiais" :key="mat" class="mini-tag">
                  {{ mat }}
                </span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <!-- PAINEL DIREITO: MAPA INTERATIVO -->
      <div class="painel-direito">
        <div
          ref="mapaContainer"
          class="mapa-box"
          role="region"
          aria-label="Mapa interativo de pontos de coleta"
        ></div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.mapa-wrapper {
  margin-top: 2.5rem;
}

.secao-cabecalho {
  margin-bottom: 1.15rem;
}

.secao-cabecalho h2 {
  color: #1b4332;
  font-size: 1.6rem;
  font-weight: 700;
}

.secao-cabecalho p {
  color: #4b5563;
  font-size: 0.95rem;
  margin-top: 0.25rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

.recycle-card {
  display: grid;
  grid-template-columns: 460px 1fr;
  background-color: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.08);
  border: 1px solid #e5e7eb;
  min-height: 600px;
}

.painel-esquerdo {
  padding: 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  border-right: 1px solid #e5e7eb;
  background-color: #ffffff;
}

.busca-grupo {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.campo-busca-box {
  position: relative;
  display: flex;
  align-items: center;
  border: 1.5px solid #d1d5db;
  border-radius: 10px;
  background-color: #ffffff;
  padding: 0 0.75rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.campo-busca-box:focus-within {
  border-color: #1b4332;
  box-shadow: 0 0 0 3px rgba(27, 67, 50, 0.12);
}

.icone-lupa {
  color: #6b7280;
  flex-shrink: 0;
}

.campo-busca-box input {
  width: 100%;
  border: none;
  outline: none;
  padding: 0.7rem 0.6rem;
  font-size: 0.95rem;
  color: #111827;
  background: transparent;
}

.btn-limpar-texto {
  background: transparent;
  border: none;
  color: #6b7280;
  font-size: 1.35rem;
  line-height: 1;
  cursor: pointer;
  padding: 0 0.25rem;
}

.btn-limpar-texto:hover {
  color: #111827;
}

.btn-minha-localizacao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  width: 100%;
  padding: 0.58rem 0.9rem;
  border-radius: 9px;
  border: 1px solid #b7e4c7;
  background-color: #f0fdf4;
  color: #1b4332;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-minha-localizacao:hover:not(:disabled) {
  background-color: #d8f3dc;
}

.btn-minha-localizacao.ativo {
  background-color: #1b4332;
  color: #ffffff;
  border-color: #1b4332;
}

.btn-minha-localizacao:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.aviso-geo {
  background-color: #d8f3dc;
  color: #1b4332;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  font-size: 0.84rem;
  margin: 0;
}

.aviso-erro {
  background-color: #fee2e2;
  color: #b91c1c;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  font-size: 0.84rem;
  margin: 0;
}

.filtro-materiais-bloco {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.filtro-materiais-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filtro-titulo {
  font-size: 0.95rem;
  font-weight: 700;
  color: #111827;
}

.btn-limpar-tudo {
  background: transparent;
  border: none;
  color: #6b7280;
  font-size: 0.83rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
}

.btn-limpar-tudo:hover {
  color: #1b4332;
}

.materiais-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.65rem 0.45rem;
}

.material-tile {
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
  padding: 0.35rem 0.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.2s ease, background-color 0.2s ease;
}

.material-tile:hover {
  transform: translateY(-2px);
  background-color: #f9fafb;
}

.material-tile.esmaecido {
  opacity: 0.45;
}

.material-tile.esmaecido:hover {
  opacity: 0.85;
}

.tile-quadrado {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.12);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.material-tile.selecionado .tile-quadrado {
  transform: scale(1.06);
  box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #1b4332, 0 6px 14px rgba(0, 0, 0, 0.18);
}

.tile-nome {
  font-size: 0.76rem;
  font-weight: 600;
  color: #1f2937;
  text-align: center;
  line-height: 1.2;
}

.resultados-resumo {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding-top: 0.65rem;
  border-top: 1px solid #f3f4f6;
}

.contador-pontos {
  font-size: 0.86rem;
  font-weight: 600;
  color: #4b5563;
}

.chips-ativos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chip-filtro {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0.28rem 0.55rem;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
}

.chip-filtro:hover {
  opacity: 0.9;
}

.chip-x {
  font-size: 0.95rem;
  line-height: 1;
  margin-left: 0.15rem;
}

.lista-container {
  flex: 1;
  overflow-y: auto;
  max-height: 290px;
  padding-right: 0.2rem;
}

.estado-lista {
  color: #6b7280;
  background-color: #f9fafb;
  padding: 0.9rem;
  border-radius: 8px;
  font-size: 0.88rem;
  text-align: center;
}

.lista-pontos {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.item-ponto {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 0.75rem 0.85rem;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.item-ponto:hover,
.item-ponto.item-ativo {
  background-color: #f0fdf4;
  border-color: #2d6a4f;
}

.item-topo {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem;
}

.item-topo strong {
  color: #1b4332;
  font-size: 0.92rem;
}

.badges-topo {
  display: flex;
  gap: 0.3rem;
  flex-shrink: 0;
}

.badge-distancia {
  background-color: #d8f3dc;
  color: #1b4332;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
}

.badge-aprox {
  background-color: #fef3c7;
  color: #92400e;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
}

.item-endereco,
.item-horario {
  font-size: 0.81rem;
  color: #4b5563;
  margin: 0.2rem 0 0;
}

.item-materiais-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-top: 0.45rem;
}

.mini-tag {
  background-color: #ffffff;
  border: 1px solid #d1d5db;
  color: #374151;
  font-size: 0.72rem;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
}

.painel-direito {
  position: relative;
  min-height: 600px;
}

.mapa-box {
  width: 100%;
  height: 100%;
  min-height: 600px;
  z-index: 1;
}

@media (max-width: 920px) {
  .recycle-card {
    grid-template-columns: 1fr;
  }

  .painel-esquerdo {
    border-right: none;
    border-bottom: 1px solid #e5e7eb;
  }

  .lista-container {
    max-height: 260px;
  }

  .painel-direito,
  .mapa-box {
    min-height: 380px;
    height: 380px;
  }
}
</style>