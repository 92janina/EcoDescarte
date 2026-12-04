<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import L from 'leaflet'
import { listarPontos } from '../services/pontosService'
import { listarCategorias } from '../services/categoriasService'
const iconePadrao = L.divIcon({
  className: 'eco-pin',
  html: `
    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="42" viewBox="0 0 24 36" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.35));">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z" fill="#1b4332" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="5" fill="#d8f3dc"/>
    </svg>
  `,
  iconSize: [30, 42],
  iconAnchor: [15, 42],
  popupAnchor: [0, -38]
})

const categorias = ref(['Todos'])

const pontos = ref([])
const carregando = ref(true)
const erroCarga = ref('')
const categoriaSelecionada = ref('Todos')
const termoBusca = ref('')
const localizacaoUsuario = ref(null)
const statusGeo = ref('')
const buscandoGeo = ref(false)

const mapaContainer = ref(null)
let mapa = null
let camadaMarcadores = null
let marcadorUsuario = null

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

const pontosFiltrados = computed(() => {
  const busca = termoBusca.value.trim().toLowerCase()
  const buscaNumerica = busca.replace(/\D/g, '')

  const lista = pontos.value.filter((ponto) => {
    const bateCategoria =
      categoriaSelecionada.value === 'Todos' ||
      (ponto.materiais || []).includes(categoriaSelecionada.value)

    if (!bateCategoria) return false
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

  // Agrupa pontos com coordenadas idênticas sem alterar a posição original
  const gruposPorCoordenada = new Map()

  pontosFiltrados.value.forEach((ponto) => {
    const lat = Number(ponto.lat)
    const lng = Number(ponto.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return

    const chave = `${lat.toFixed(5)},${lng.toFixed(5)}`
    if (!gruposPorCoordenada.has(chave)) {
      gruposPorCoordenada.set(chave, { lat, lng, pontos: [] })
    }
    gruposPorCoordenada.get(chave).pontos.push(ponto)
  })

  const coordenadas = []

  gruposPorCoordenada.forEach((grupo) => {
    const popupDom = criarPopupGrupo(grupo.pontos)

    L.marker([grupo.lat, grupo.lng], { icon: iconePadrao })
      .addTo(camadaMarcadores)
      .bindPopup(popupDom)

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
    statusGeo.value = 'Seu navegador não suporta geolocalização. Use a busca por CEP, bairro ou cidade.'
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
        'Não foi possível obter sua localização. Você pode buscar manualmente por CEP, bairro ou cidade.'
    },
    { enableHighAccuracy: false, timeout: 8000 }
  )
}

function focarNoPonto(ponto) {
  const lat = Number(ponto.lat)
  const lng = Number(ponto.lng)
  if (!mapa || !Number.isFinite(lat) || !Number.isFinite(lng)) return

  mapa.setView([lat, lng], 15)
  mapaContainer.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
    categorias.value = ['Todos', ...listaCategorias.map((c) => c.nome)]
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

watch([categoriaSelecionada, termoBusca], () => {
  atualizarMarcadores()
})
</script>

<template>
  <section id="mapa-secao" class="mapa-wrapper" aria-labelledby="titulo-mapa">
    <div class="mapa-header">
      <h2 id="titulo-mapa">Pontos de Coleta no Mapa</h2>

      <div class="controles-busca">
        <div class="campo-controle">
          <label for="busca-localizacao">Buscar por local:</label>
          <input
            id="busca-localizacao"
            v-model="termoBusca"
            type="search"
            placeholder="CEP, bairro, cidade ou nome..."
          />
        </div>

        <div class="campo-controle">
          <label for="filtro-categoria">Filtrar por resíduo:</label>
          <select id="filtro-categoria" v-model="categoriaSelecionada">
            <option v-for="cat in categorias" :key="cat" :value="cat">
              {{ cat }}
            </option>
          </select>
        </div>

        <button
          type="button"
          class="btn-localizacao"
          :disabled="buscandoGeo"
          @click="usarMinhaLocalizacao"
        >
          {{ buscandoGeo ? 'Localizando...' : 'Usar minha localização' }}
        </button>
      </div>
    </div>

    <p v-if="statusGeo" class="aviso-geo" role="status">{{ statusGeo }}</p>
    <p v-if="erroCarga" class="aviso-erro" role="alert">{{ erroCarga }}</p>

    <div
      ref="mapaContainer"
      class="mapa-box"
      role="region"
      aria-label="Mapa interativo de pontos de coleta"
    ></div>

    <div class="lista-pontos-secao">
      <h3>
        Pontos encontrados ({{ pontosFiltrados.length }})
      </h3>

      <p v-if="carregando" class="estado-lista">Carregando pontos de coleta...</p>

      <p v-else-if="pontosFiltrados.length === 0" class="estado-lista">
        Nenhum ponto de coleta encontrado para os filtros selecionados.
      </p>

      <ul v-else class="lista-pontos">
        <li v-for="ponto in pontosFiltrados" :key="ponto.id" class="item-ponto">
          <div class="item-topo">
            <strong>{{ ponto.nome }}</strong>
            <div class="badges-topo">
              <span v-if="ponto.distanciaKm != null" class="badge-distancia">
                {{ ponto.distanciaKm.toFixed(1) }} km
              </span>
              <span v-if="ponto.coordenadasAproximadas" class="badge-aprox">
                Localização aproximada
              </span>
            </div>
          </div>

          <p class="item-endereco">{{ ponto.endereco }}</p>
          <p class="item-horario">Horário: {{ ponto.horario }}</p>
          <p class="item-materiais">
            <strong>Materiais:</strong> {{ (ponto.materiais || []).join(', ') }}
          </p>

          <button type="button" class="btn-ver-mapa" @click="focarNoPonto(ponto)">
            Centralizar no mapa
          </button>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.mapa-wrapper {
  margin-top: 2.5rem;
}

.mapa-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1rem;
}

.mapa-header h2 {
  color: #1b4332;
  font-size: 1.5rem;
}

.controles-busca {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.campo-controle {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.campo-controle label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #1b4332;
}

.campo-controle input,
.campo-controle select {
  padding: 0.48rem 0.75rem;
  border-radius: 6px;
  border: 1px solid #b7e4c7;
  background-color: #ffffff;
  color: #1b4332;
  font-size: 0.92rem;
}

.campo-controle input {
  min-width: 220px;
}

.btn-localizacao {
  background-color: #2d6a4f;
  color: #ffffff;
  border: none;
  padding: 0.52rem 0.9rem;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-localizacao:hover:not(:disabled) {
  background-color: #1b4332;
}

.btn-localizacao:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.aviso-geo {
  background-color: #d8f3dc;
  color: #1b4332;
  padding: 0.55rem 0.85rem;
  border-radius: 6px;
  font-size: 0.88rem;
  margin-bottom: 0.75rem;
}

.aviso-erro {
  background-color: #fee2e2;
  color: #b91c1c;
  padding: 0.55rem 0.85rem;
  border-radius: 6px;
  font-size: 0.88rem;
  margin-bottom: 0.75rem;
}

.mapa-box {
  width: 100%;
  height: 420px;
  border-radius: 12px;
  border: 2px solid #d8f3dc;
  z-index: 1;
}

.lista-pontos-secao {
  margin-top: 1.75rem;
}

.lista-pontos-secao h3 {
  color: #1b4332;
  font-size: 1.15rem;
  margin-bottom: 0.85rem;
}

.estado-lista {
  color: #4b5563;
  background-color: #f9fafb;
  padding: 1rem;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.lista-pontos {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 1rem;
}

.item-ponto {
  background-color: #ffffff;
  border: 1px solid #d8f3dc;
  border-radius: 10px;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.item-topo {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem;
}

.item-topo strong {
  color: #1b4332;
  font-size: 1rem;
}

.badges-topo {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.badge-distancia {
  background-color: #d8f3dc;
  color: #1b4332;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

.badge-aprox {
  background-color: #fef3c7;
  color: #92400e;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

.item-endereco,
.item-horario,
.item-materiais {
  font-size: 0.88rem;
  color: #374151;
  margin: 0;
}

.btn-ver-mapa {
  align-self: flex-start;
  margin-top: 0.4rem;
  background: transparent;
  color: #1b4332;
  border: 1px solid #2d6a4f;
  padding: 0.35rem 0.7rem;
  border-radius: 6px;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-ver-mapa:hover {
  background-color: #d8f3dc;
}
</style>