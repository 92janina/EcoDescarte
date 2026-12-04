<script setup>
import HeroBanner from '../components/HeroBanner.vue'
import MapaColeta from '../components/MapaColeta.vue'
</script>

<template>
  <main class="home-page">
    <HeroBanner />
    <MapaColeta />
  </main>
</template>

<style scoped>
.home-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3.5rem;
}
</style>