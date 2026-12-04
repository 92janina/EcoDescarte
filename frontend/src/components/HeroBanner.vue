<script setup>
function irParaMapa() {
  const secaoMapa = document.getElementById('mapa-secao')
  if (secaoMapa) {
    secaoMapa.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}
</script>

<template>
  <section class="hero-banner" aria-labelledby="hero-titulo">
    <div class="hero-card">
      <!-- Lado Esquerdo: Título, frase e ações -->
      <div class="hero-conteudo">
        <span class="hero-selo">Coleta Seletiva Inteligente</span>

        <h1 id="hero-titulo" class="hero-titulo">
          Descarte consciente,<br />
          <span>destino correto.</span>
        </h1>

        <p class="hero-subtitulo">
          Encontre pontos de coleta próximos, saiba como separar cada tipo de resíduo
          e registre suas entregas para acompanhar seu impacto ambiental.
        </p>

        <div class="hero-acoes">
          <button type="button" class="btn-primario" @click="irParaMapa">
            Encontrar pontos próximos
          </button>

          <RouterLink to="/categorias" class="btn-secundario">
            Guia de resíduos
          </RouterLink>
        </div>
      </div>

      <!-- Lado Direito: Ilustração vetorial ambiental -->
      <div class="hero-ilustracao" aria-hidden="true">
        <svg
          viewBox="0 0 620 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          class="svg-cena"
        >
          <!-- Nuvens azuis estilizadas -->
          <path
            d="M425 112h64a12 12 0 0 0 0-24 16 16 0 0 0-30-5 14 14 0 0 0-24 9 10 10 0 0 0-10 20Z"
            fill="#2563eb"
          />
          <path
            d="M512 146h54a10 10 0 0 0 0-20 13 13 0 0 0-24-4 11 11 0 0 0-20 7 9 9 0 0 0-10 17Z"
            stroke="#2563eb"
            stroke-width="1.8"
            fill="#ffffff"
          />
          <line x1="520" y1="138" x2="558" y2="138" stroke="#2563eb" stroke-width="1.5" />
          <line x1="526" y1="142" x2="552" y2="142" stroke="#2563eb" stroke-width="1.5" />

          <!-- Montanha e viaduto ao fundo -->
          <path
            d="M312 245V132c0-36 62-36 62 0v48h78l34-104c6-18 22-18 28 0l74 185"
            stroke="#111827"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <!-- Bandeira verde no topo da montanha -->
          <line x1="500" y1="62" x2="500" y2="40" stroke="#111827" stroke-width="1.8" />
          <polygon points="500,40 517,46 500,52" fill="#10b981" />

          <!-- Pinheiros na encosta -->
          <g fill="#10b981">
            <polygon points="330,132 323,146 337,146" />
            <polygon points="330,141 321,156 339,156" />
            <polygon points="354,132 347,146 361,146" />
            <polygon points="354,141 345,156 363,156" />
          </g>
          <line x1="330" y1="156" x2="330" y2="165" stroke="#111827" stroke-width="1.6" />
          <line x1="354" y1="156" x2="354" y2="165" stroke="#111827" stroke-width="1.6" />

          <!-- Aqueduto escuro -->
          <path
            d="M374 180h78v34h-10v-18a6 6 0 0 0-12 0v18h-12v-18a6 6 0 0 0-12 0v18h-12v-18a6 6 0 0 0-12 0v18h-10v-34Z"
            fill="#111827"
          />

          <!-- Colinas verdes e escuras -->
          <path
            d="M215 292c32-62 94-76 146-42 46 30 96-38 152-24 34 8 60 34 76 66H215Z"
            fill="#10b981"
          />
          <path d="M168 292c28-54 78-54 106 0H168Z" fill="#111827" />
          <path d="M468 292c34-58 92-58 126 0H468Z" fill="#111827" />

          <!-- Turbinas eólicas (energia limpa) -->
          <g stroke="#111827" stroke-width="1.7" stroke-linecap="round">
            <line x1="150" y1="292" x2="150" y2="195" />
            <line x1="150" y1="195" x2="150" y2="173" />
            <line x1="150" y1="195" x2="169" y2="206" />
            <line x1="150" y1="195" x2="131" y2="206" />

            <line x1="184" y1="292" x2="184" y2="212" />
            <line x1="184" y1="212" x2="184" y2="193" />
            <line x1="184" y1="212" x2="200" y2="221" />
            <line x1="184" y1="212" x2="168" y2="221" />
          </g>

          <!-- Estradas contínuas -->
          <line x1="90" y1="292" x2="594" y2="292" stroke="#111827" stroke-width="1.8" />
          <path
            d="M145 344h432c18 0 18 34 0 34H225"
            stroke="#111827"
            stroke-width="1.8"
            stroke-linecap="round"
          />

          <!-- Prédio ecológico com torre à esquerda -->
          <rect x="96" y="246" width="24" height="46" fill="#ffffff" stroke="#111827" stroke-width="1.8" />
          <polygon points="94,246 108,224 122,246" fill="#10b981" stroke="#111827" stroke-width="1.8" />
          <circle cx="108" cy="259" r="5" stroke="#111827" stroke-width="1.5" />
          <rect x="120" y="264" width="38" height="28" fill="#ffffff" stroke="#111827" stroke-width="1.8" />
          <polygon points="118,264 139,250 160,264" fill="#10b981" stroke="#111827" stroke-width="1.8" />
          <rect x="127" y="272" width="7" height="7" fill="#111827" />
          <rect x="141" y="272" width="7" height="7" fill="#111827" />

          <!-- Casa 1 + sacola azul de reciclagem -->
          <rect x="208" y="262" width="36" height="30" fill="#ffffff" stroke="#111827" stroke-width="1.8" />
          <polygon points="205,262 226,246 247,262" fill="#10b981" stroke="#111827" stroke-width="1.8" />
          <rect x="215" y="270" width="7" height="7" fill="#111827" />
          <rect x="229" y="270" width="7" height="7" fill="#111827" />
          <path d="M192 292l2-11h8l2 11H192Z" fill="#2563eb" />

          <!-- Painéis solares -->
          <g fill="#111827">
            <polygon points="274,292 279,281 293,281 288,292" />
            <polygon points="294,292 299,281 313,281 308,292" />
          </g>

          <!-- Casa 2 (Ecoponto) -->
          <rect x="334" y="254" width="44" height="38" fill="#ffffff" stroke="#111827" stroke-width="1.8" />
          <polygon points="330,254 356,238 382,254" fill="#10b981" stroke="#111827" stroke-width="1.8" />
          <rect x="342" y="262" width="7" height="7" fill="#111827" />
          <rect x="353" y="262" width="7" height="7" fill="#111827" />
          <rect x="364" y="262" width="7" height="7" fill="#111827" />
          <rect x="351" y="277" width="10" height="15" fill="#10b981" />

          <!-- Casa 3 + lixeira seletiva azul -->
          <rect x="424" y="262" width="34" height="30" fill="#ffffff" stroke="#111827" stroke-width="1.8" />
          <polygon points="421,262 441,247 461,262" fill="#10b981" stroke="#111827" stroke-width="1.8" />
          <rect x="431" y="270" width="7" height="7" fill="#111827" />
          <rect x="444" y="270" width="7" height="7" fill="#111827" />
          <path d="M466 292l2-11h8l2 11h-12Z" fill="#2563eb" />

          <!-- Casa 4 em primeiro plano à direita -->
          <rect x="454" y="310" width="60" height="34" fill="#ffffff" stroke="#111827" stroke-width="1.8" />
          <polygon points="450,310 484,292 518,310" fill="#10b981" stroke="#111827" stroke-width="1.8" />
          <rect x="464" y="319" width="8" height="8" fill="#111827" />
          <rect x="478" y="319" width="8" height="8" fill="#111827" />
          <rect x="492" y="319" width="8" height="8" fill="#111827" />
          <g fill="#111827">
            <polygon points="528,344 533,333 547,333 542,344" />
            <polygon points="548,344 553,333 567,333 562,344" />
          </g>

          <!-- Caminhão de coleta seletiva -->
          <g>
            <rect
              x="318"
              y="320"
              width="38"
              height="20"
              rx="2.5"
              fill="#10b981"
              stroke="#111827"
              stroke-width="1.8"
            />
            <circle cx="337" cy="330" r="5" stroke="#ffffff" stroke-width="1.6" />
            <path
              d="M356 326h11l5 7v7h-16v-14Z"
              fill="#ffffff"
              stroke="#111827"
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <circle cx="328" cy="341" r="4.5" fill="#111827" />
            <circle cx="328" cy="341" r="1.6" fill="#ffffff" />
            <circle cx="363" cy="341" r="4.5" fill="#111827" />
            <circle cx="363" cy="341" r="1.6" fill="#ffffff" />
          </g>

          <!-- Árvores minimalistas e sacolas de coleta na via inferior -->
          <g>
            <circle cx="172" cy="322" r="10" fill="#10b981" />
            <line x1="172" y1="332" x2="172" y2="344" stroke="#111827" stroke-width="1.7" />

            <circle cx="258" cy="324" r="9" fill="#10b981" />
            <line x1="258" y1="333" x2="258" y2="344" stroke="#111827" stroke-width="1.7" />

            <path d="M236 344l2-11h8l2 11h-12Z" fill="#2563eb" />
            <path d="M412 344l2-11h8l2 11h-12Z" fill="#2563eb" />

            <circle cx="272" cy="360" r="9" fill="#10b981" />
            <line x1="272" y1="369" x2="272" y2="378" stroke="#111827" stroke-width="1.7" />

            <circle cx="394" cy="360" r="9" fill="#10b981" />
            <line x1="394" y1="369" x2="394" y2="378" stroke="#111827" stroke-width="1.7" />

            <path d="M332 378l2-10h8l2 10h-12Z" fill="#2563eb" />
          </g>
        </svg>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero-banner {
  margin-bottom: 2.25rem;
}

.hero-card {
  background-color: #ffffff;
  border-radius: 20px;
  padding: 2.75rem 2.5rem 2rem;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
  border: 1px solid #e5e7eb;
  display: grid;
  grid-template-columns: 1.05fr 1.15fr;
  align-items: center;
  gap: 2rem;
  overflow: hidden;
}

.hero-conteudo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.1rem;
}

.hero-selo {
  background-color: #d8f3dc;
  color: #1b4332;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
}

.hero-titulo {
  color: #10b981;
  font-size: 2.45rem;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.02em;
  margin: 0;
}

.hero-titulo span {
  color: #1b4332;
}

.hero-subtitulo {
  color: #374151;
  font-size: 1.02rem;
  line-height: 1.55;
  max-width: 460px;
  margin: 0;
}

.hero-acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  margin-top: 0.4rem;
}

.btn-primario {
  background-color: #1b4332;
  color: #ffffff;
  border: none;
  padding: 0.82rem 1.45rem;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.15s;
}

.btn-primario:hover {
  background-color: #2d6a4f;
  transform: translateY(-1px);
}

.btn-secundario {
  background-color: #f0fdf4;
  color: #1b4332;
  border: 1.5px solid #b7e4c7;
  padding: 0.8rem 1.35rem;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.2s;
}

.btn-secundario:hover {
  background-color: #d8f3dc;
}

.hero-ilustracao {
  display: flex;
  justify-content: center;
  align-items: flex-end;
}

.svg-cena {
  width: 100%;
  max-width: 580px;
  height: auto;
  display: block;
}

@media (max-width: 920px) {
  .hero-card {
    grid-template-columns: 1fr;
    padding: 2rem 1.5rem 1.5rem;
  }

  .hero-titulo {
    font-size: 2rem;
  }
}
</style>