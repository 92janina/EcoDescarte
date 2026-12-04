<script setup>
defineProps({
  nome: {
    type: String,
    default: 'plastico'
  },
  tamanho: {
    type: [Number, String],
    default: 38
  }
})
</script>

<template>
  <!-- Papel e Papelão -->
  <svg
    v-if="nome === 'papel'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M14 3H7a2 2 0 0 0-2 2v11" />
    <rect x="9" y="7" width="10" height="14" rx="2" />
    <path d="M12 11h4" />
    <path d="M12 15h4" />
  </svg>

  <!-- Vidro -->
  <svg
    v-else-if="nome === 'vidro'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M9 3h2v3l1.5 2.5V20a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V8.5L9 6V3z" />
    <path d="M14.5 5h2v2.5l1.2 2V20a1 1 0 0 1-1 1h-2.4" />
    <path d="M7.5 13h5" />
  </svg>

  <!-- Plástico -->
  <svg
    v-else-if="nome === 'plastico'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M10 2h4v2.5h-4z" />
    <path d="M9 4.5h6l1 3v11.5a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7.5l1-3z" />
    <path d="M8 11h8" />
    <path d="M8 15h8" />
  </svg>

  <!-- Óleo de Cozinha (Galão) -->
  <svg
    v-else-if="nome === 'oleo'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M9 3h4v2H9z" />
    <path d="M7 7.5A2.5 2.5 0 0 1 9.5 5h5A2.5 2.5 0 0 1 17 7.5v11a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 18.5v-11z" />
    <path d="M13 8h2v4h-2z" />
    <path d="M10 15.5c0 1.1.9 2 2 2s2-.9 2-2c0-1.2-2-3-2-3s-2 1.8-2 3z" />
  </svg>

  <!-- Pilhas e Baterias -->
  <svg
    v-else-if="nome === 'pilhas'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M10 2h4v2h-4z" />
    <rect x="7" y="4" width="10" height="17" rx="2" />
    <path d="M12.5 9l-2 3.5h3L11.5 16" />
  </svg>

  <!-- Eletrônicos -->
  <svg
    v-else-if="nome === 'eletronicos'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <rect x="7" y="2.5" width="10" height="19" rx="2.2" />
    <path d="M7 6h10" />
    <path d="M7 17.5h10" />
    <circle cx="12" cy="19.5" r="0.6" fill="currentColor" />
  </svg>

  <!-- Metal (Lata) -->
  <svg
    v-else-if="nome === 'metal'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <ellipse cx="12" cy="5" rx="5" ry="2" />
    <path d="M7 5v13c0 1.1 2.2 2 5 2s5-.9 5-2V5" />
    <path d="M7 11.5c0 1.1 2.2 2 5 2s5-.9 5-2" />
  </svg>

  <!-- Lâmpadas -->
  <svg
    v-else-if="nome === 'lampadas'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M9 18h6" />
    <path d="M10 21h4" />
    <path d="M15.5 14c1.2-1.1 2-2.7 2-4.5a5.5 5.5 0 1 0-11 0c0 1.8.8 3.4 2 4.5.7.6 1 1.3 1 2h5c0-.7.3-1.4 1-2z" />
  </svg>

  <!-- Químicos -->
  <svg
    v-else-if="nome === 'quimico'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M9 3h6" />
    <path d="M10 3v5.5L5.2 17a2 2 0 0 0 1.7 3h10.2a2 2 0 0 0 1.7-3L14 8.5V3" />
    <path d="M7.5 14h9" />
  </svg>

  <!-- Têxtil -->
  <svg
    v-else-if="nome === 'textil'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8.5 4L4 7l2.5 3.5L8.5 9v11h7V9l2 1.5L20 7l-4.5-3a3.5 3.5 0 0 1-7 0z" />
  </svg>

  <!-- Orgânico -->
  <svg
    v-else-if="nome === 'organico'"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 6c0-2 1.5-3 3-3" />
    <path d="M8 7c2.5-1 5.5-1 8 0-1.5 2-1.5 8 0 10-2.5 1-5.5 1-8 0 1.5-2 1.5-8 0-10z" />
  </svg>

  <!-- Rejeitos / Misto -->
  <svg
    v-else
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M4 7h16" />
    <path d="M9 7V4h6v3" />
    <path d="M6.5 7l1 13h9l1-13" />
  </svg>
</template>