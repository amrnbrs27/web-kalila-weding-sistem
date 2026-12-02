<script setup>
import Settings from './Settings.vue';

const emit = defineEmits(['navigate']);
</script>

<template>
  <Settings @navigate="emit('navigate', $event)" />
</template>

