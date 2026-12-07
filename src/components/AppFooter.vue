<template>
  <v-footer
    app
    height="40"
  >
    <a
      v-for="item in items"
      :key="item.title"
      class="d-inline-block mx-2 social-link"
      :href="item.href"
      rel="noopener noreferrer"
      target="_blank"
      :title="item.title"
    >
      <v-icon
        :icon="item.icon"
        :size="item.icon === '$vuetify' ? 24 : 16"
      />
    </a>

    <div
      class="text-caption text-disabled"
      style="position: absolute; right: 16px;"
    >
      &copy; 2025<span v-if="(new Date()).getFullYear() !== 2025">-{{ (new Date()).getFullYear() }}</span> <span class="d-none d-sm-inline-block">Kyle Robbertze</span>
      —
      <a
        class="text-decoration-none on-surface"
        href="https://github.com/paddatrapper/mariners-eye/blob/main/LICENCE.md"
        rel="noopener noreferrer"
        target="_blank"
      >
        GPL-3+ License
      </a>
      —
      Chart data &copy;
      <a
        class="text-decoration-none on-surface"
        href="https://www.openstreetmap.org/copyright"
        rel="noopener noreferrer"
        target="_blank"
      >
        OpenStreetMap contributors
      </a>
    </div>
  </v-footer>
</template>

<script setup lang="ts">
  const items = [
    {
      title: 'Mariner\'s Eye GitHub',
      icon: `mdi-github`,
      href: 'https://github.com/paddatrapper/mariners-eye',
    },
  ]
</script>

<style scoped lang="sass">
  .social-link :deep(.v-icon)
    color: rgba(var(--v-theme-on-background), var(--v-disabled-opacity))
    text-decoration: none
    transition: .2s ease-in-out

    &:hover
      color: rgba(25, 118, 210, 1)
</style>
