<script setup lang="ts">
// Renders the cross-links every page declares in its frontmatter:
//   prerequisites: pages to read first ("Before you begin")
//   related:       pages that continue the topic ("See also")
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { sidebar } from '../../sidebar'

const props = defineProps<{ position: 'before' | 'after' }>()
const { frontmatter } = useData()

type Item = { text?: string, link?: string, items?: Item[] }
const titles = new Map<string, string>()
function collect(items: Item[]) {
  for (const item of items) {
    if (item.link && item.text) titles.set(item.link, item.text)
    if (item.items) collect(item.items)
  }
}
collect(sidebar as Item[])

function toLinks(value: unknown) {
  const list = Array.isArray(value) ? value : []
  return list.map((link: string) => ({ link, text: titles.get(link.split('#')[0]) ?? link }))
}

const links = computed(() =>
  toLinks(props.position === 'before' ? frontmatter.value.prerequisites : frontmatter.value.related),
)
const heading = computed(() => (props.position === 'before' ? 'Before you begin' : 'See also'))
</script>

<template>
  <aside v-if="links.length" class="page-meta" :class="`page-meta--${position}`">
    <p class="page-meta__title">{{ heading }}</p>
    <ul>
      <li v-for="item in links" :key="item.link">
        <a :href="withBase(item.link)">{{ item.text }}</a>
      </li>
    </ul>
  </aside>
</template>
