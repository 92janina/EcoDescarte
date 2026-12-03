<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import L from 'leaflet'
import { listarPontos } from '../services/pontosService'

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

const categorias = [
  'Todos',
  'Eletrônicos',
  'Pilhas e Baterias',
  'Óleo de Cozinha',
  'Vidro',
  'Plástico',
  'Papel e Papelão'
]

const pontos = ref([])
const categoriaSelecionada = ref('Todos')
const mapaContainer = ref(null)
let mapa = null
let camadaMarcadores = null

function atualizarMarcadores() {
  if (!camadaMarcadores) return
  camadaMarcadores.clearLayers()

  const filtrados =
    categoriaSelecionada.value === 'Todos'
      ? pontos.value
      : pontos.value.filter((p) => (p.materiais || []).includes(categoriaSelecionada.value))

  const coordenadas = []
  const chavesUsadas = new Map()

  filtrados.forEach((ponto) => {
    let lat = Number(ponto.lat)
    let lng = Number(ponto.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return

    // Evita que dois pontos com a mesma coordenada fiquem sobrepostos
    const chave = `${lat.toFixed(4)},${lng.toFixed(4)}`
    const repeticoes = chavesUsadas.get(chave) || 0
    if (repeticoes > 0) {
      lat += repeticoes * 0.0008
      lng += repeticoes * 0.0008
    }
    chavesUsadas.set(chave, repeticoes + 1)

    const popupHtml = `
      <div style="min-width: 180px;">
        <strong style="color: #1b4332; font-size: 14px;">${ponto.nome}</strong><br/>
        <small>${ponto.endereco}</small><br/>
        <small>🕒 ${ponto.horario}</small><br/>
        <div style="margin-top: 6px; font-size: 12px;">
          <strong>Aceita:</strong> ${(ponto.materiais || []).join(', ')}
        </div>
      </div>
    `

    L.marker([lat, lng], { icon: iconePadrao })
      .addTo(camadaMarcadores)
      .bindPopup(popupHtml)

    coordenadas.push([lat, lng])
  })

  if (coordenadas.length > 0 && mapa) {
    mapa.fitBounds(coordenadas, { padding: [50, 50], maxZoom: 14 })
  }
}

onMounted(async () => {
  mapa = L.map(mapaContainer.value).setView([-30.045, -51.15], 11)

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(mapa)

  camadaMarcadores = L.layerGroup().addTo(mapa)

  pontos.value = await listarPontos()
  atualizarMarcadores()
})

onUnmounted(() => {
  if (mapa) {
    mapa.remove()
    mapa = null
  }
})

watch(categoriaSelecionada, () => {
  atualizarMarcadores()
})
</script>

<template>
  <div id="mapa-secao" class="mapa-wrapper">
    <div class="mapa-header">
      <h2>Pontos de Coleta no Mapa</h2>
      <div class="filtro">
        <label for="filtro-categoria">Filtrar por resíduo:</label>
        <select id="filtro-categoria" v-model="categoriaSelecionada">
          <option v-for="cat in categorias" :key="cat" :value="cat">
            {{ cat }}
          </option>
        </select>
      </div>
    </div>

    <div ref="mapaContainer" class="mapa-box"></div>
  </div>
</template>

<style scoped>
.mapa-wrapper {
  margin-top: 2.5rem;
}

.mapa-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1rem;
}

.mapa-header h2 {
  color: #1b4332;
  font-size: 1.5rem;
}

.filtro {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filtro select {
  padding: 0.45rem 0.75rem;
  border-radius: 6px;
  border: 1px solid #b7e4c7;
  background-color: #ffffff;
  color: #1b4332;
  font-weight: 500;
}

.mapa-box {
  width: 100%;
  height: 420px;
  border-radius: 12px;
  border: 2px solid #d8f3dc;
  z-index: 1;
}
</style>