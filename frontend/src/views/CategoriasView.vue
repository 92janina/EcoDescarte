<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { listarCategorias } from '../services/categoriasService'
import CategoriaIcone from '../components/CategoriaIcone.vue'

const busca = ref('')
const categorias = ref([])
const categoriaSelecionadaId = ref(null)
const carregando = ref(true)
const erroCarga = ref('')

onMounted(async () => {
  try {
    categorias.value = await listarCategorias()
    if (categorias.value.length > 0) {
      categoriaSelecionadaId.value = categorias.value[0].id
    }
  } catch {
    erroCarga.value = 'Não foi possível carregar o guia de resíduos no momento.'
  } finally {
    carregando.value = false
  }
})

const categoriasFiltradas = computed(() => {
  if (!busca.value.trim()) return categorias.value
  const termo = busca.value.toLowerCase()
  return categorias.value.filter(
    (c) =>
      c.nome.toLowerCase().includes(termo) ||
      c.descricao.toLowerCase().includes(termo) ||
      c.dica.toLowerCase().includes(termo)
  )
})

watch(categoriasFiltradas, (lista) => {
  if (lista.length === 0) {
    categoriaSelecionadaId.value = null
    return
  }
  const aindaVisivel = lista.some((c) => c.id === categoriaSelecionadaId.value)
  if (!aindaVisivel) {
    categoriaSelecionadaId.value = lista[0].id
  }
})

const categoriaAtiva = computed(() => {
  return (
    categoriasFiltradas.value.find((c) => c.id === categoriaSelecionadaId.value) ||
    categoriasFiltradas.value[0] ||
    null
  )
})
</script>

<template>
  <section class="categorias-page">
    <div class="showcase-card">
      <div class="header">
        <h1>TIPOS DE RESÍDUOS</h1>
        <p>Selecione uma categoria abaixo para ver como separar e descartar corretamente.</p>

        <div class="busca-wrapper">
          <label for="busca-categoria" class="sr-only">Buscar resíduo</label>
          <input
            id="busca-categoria"
            v-model="busca"
            type="search"
            class="input-busca"
            placeholder="Buscar resíduo (ex: óleo, pilha, vidro)..."
          />
        </div>
      </div>

      <p v-if="erroCarga" class="erro-box" role="alert">{{ erroCarga }}</p>
      <p v-else-if="carregando" class="vazio">Carregando tipos de resíduos...</p>

      <template v-else>
        <div
          v-if="categoriasFiltradas.length > 0"
          class="circulos-grid"
          role="listbox"
          aria-label="Tipos de resíduos"
        >
          <button
            v-for="cat in categoriasFiltradas"
            :key="cat.id"
            type="button"
            role="option"
            :aria-selected="categoriaAtiva?.id === cat.id"
            class="tipo-item"
            :class="{ ativo: categoriaAtiva?.id === cat.id }"
            @click="categoriaSelecionadaId = cat.id"
          >
            <span
              class="circulo-icone"
              :style="{
                background: `linear-gradient(135deg, ${cat.borda} 0%, ${cat.cor} 100%)`
              }"
            >
              <CategoriaIcone :nome="cat.icone" :tamanho="40" />
            </span>
            <span class="tipo-rotulo">{{ cat.nome }}</span>
          </button>
        </div>

        <p v-else class="vazio">
          Nenhuma categoria encontrada para "{{ busca }}".
        </p>

        <!-- Painel de orientação do material selecionado -->
        <article
          v-if="categoriaAtiva"
          class="detalhe-box"
          :style="{ borderLeftColor: categoriaAtiva.cor }"
        >
          <div class="detalhe-topo">
            <span
              class="mini-circulo"
              :style="{
                background: `linear-gradient(135deg, ${categoriaAtiva.borda} 0%, ${categoriaAtiva.cor} 100%)`
              }"
            >
              <CategoriaIcone :nome="categoriaAtiva.icone" :tamanho="22" />
            </span>
            <div>
              <h2>{{ categoriaAtiva.nome }}</h2>
              <p class="descricao">{{ categoriaAtiva.descricao }}</p>
            </div>
          </div>

          <div class="dica">
            <strong>Como descartar:</strong> {{ categoriaAtiva.dica }}
          </div>

          <div class="detalhe-acoes">
            <RouterLink to="/#mapa-secao" class="btn-mapa">
              Ver pontos de coleta no mapa
            </RouterLink>
          </div>
        </article>
      </template>
    </div>
  </section>
</template>

<style scoped>
.categorias-page {
  max-width: 980px;
  margin: 0 auto;
  padding: 2.5rem 1.5rem;
}

.showcase-card {
  background: #ffffff;
  border-radius: 20px;
  padding: 2.75rem 2rem;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.06);
}

.header {
  text-align: center;
  margin-bottom: 2.5rem;
}

.header h1 {
  color: #111827;
  font-size: 1.85rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin-bottom: 0.5rem;
}

.header p {
  color: #6b7280;
  font-size: 0.96rem;
  margin-bottom: 1.5rem;
}

.busca-wrapper {
  display: flex;
  justify-content: center;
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

.input-busca {
  width: 100%;
  max-width: 420px;
  padding: 0.68rem 1rem;
  border-radius: 999px;
  border: 1px solid #d1d5db;
  background-color: #f9fafb;
  font-size: 0.95rem;
  outline: none;
  transition: all 0.2s;
}

.input-busca:focus {
  background-color: #ffffff;
  border-color: #1b4332;
  box-shadow: 0 0 0 3px rgba(27, 67, 50, 0.12);
}

.erro-box {
  background-color: #fee2e2;
  color: #b91c1c;
  padding: 0.85rem;
  border-radius: 10px;
  text-align: center;
  margin-bottom: 1.5rem;
}

.circulos-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem 1.5rem;
  justify-items: center;
  max-width: 640px;
  margin: 0 auto;
}

.tipo-item {
  background: transparent;
  border: none;
  border-radius: 14px;
  padding: 0.45rem 0.6rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.8rem;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.tipo-item:focus {
  outline: none;
}

.tipo-item:focus-visible {
  outline: 2px solid #1b4332;
  outline-offset: 4px;
}

.tipo-item:hover {
  transform: translateY(-4px);
}

.circulo-icone {
  width: 92px;
  height: 92px;
  border-radius: 50%;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.tipo-item.ativo .circulo-icone {
  transform: scale(1.06);
  box-shadow: 0 0 0 4px #ffffff, 0 0 0 7px #1b4332, 0 10px 22px rgba(0, 0, 0, 0.15);
}

.tipo-rotulo {
  color: #111827;
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-align: center;
  line-height: 1.3;
}

.detalhe-box {
  margin-top: 2.75rem;
  padding: 1.5rem;
  background-color: #f9fafb;
  border-radius: 14px;
  border: 1px solid #e5e7eb;
  border-left-width: 6px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.detalhe-topo {
  display: flex;
  align-items: flex-start;
  gap: 0.9rem;
}

.mini-circulo {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.detalhe-topo h2 {
  color: #111827;
  font-size: 1.15rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 0.25rem;
}

.descricao {
  color: #374151;
  font-size: 0.95rem;
  line-height: 1.5;
}

.dica {
  background-color: #ffffff;
  color: #1b4332;
  padding: 0.9rem 1rem;
  border-radius: 10px;
  border: 1px solid #d8f3dc;
  font-size: 0.92rem;
  line-height: 1.5;
}

.detalhe-acoes {
  display: flex;
  justify-content: flex-end;
}

.btn-mapa {
  background-color: #1b4332;
  color: #ffffff;
  text-decoration: none;
  padding: 0.55rem 1.05rem;
  border-radius: 8px;
  font-size: 0.88rem;
  font-weight: 600;
  transition: background-color 0.2s;
}

.btn-mapa:hover {
  background-color: #2d6a4f;
}

.vazio {
  text-align: center;
  color: #6b7280;
  margin-top: 1.5rem;
}

@media (max-width: 540px) {
  .showcase-card {
    padding: 2rem 1.25rem;
  }

  .circulos-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .circulo-icone {
    width: 80px;
    height: 80px;
  }
}
</style>