<template>
  <div class="countContainer" :class="{ isDark: isDark }">
    <div class="item">
      <span class="name">{{ $t('count.words') }}</span>
      <span class="value">{{ words }}</span>
    </div>
    <div class="item">
      <span class="name">{{ $t('count.nodes') }}</span>
      <span class="value">{{ num }}</span>
    </div>
  </div>
</template>

<script>
import { mapState } from 'vuex'

// 字数及节点数量统计
const countEl = document.createElement('template')
export default {
  props: {
    mindMap: {
      type: Object
    }
  },
  data() {
    return {
      words: 0,
      num: 0,
      countRafId: null
    }
  },
  computed: {
    ...mapState({
      isDark: state => state.localConfig.isDark
    })
  },
  watch: {
    mindMap: {
      immediate: true,
      handler(value, previous) {
        this.unbindMindMap(previous)
        this.cancelCountUpdate()
        if (value) {
          value.on('data_change', this.scheduleCountUpdate)
          value.on('node_tree_render_end', this.scheduleCountUpdate)
        }
        this.updateCount()
      }
    }
  },
  beforeDestroy() {
    this.unbindMindMap(this.mindMap)
    this.cancelCountUpdate()
  },
  methods: {
    unbindMindMap(mindMap) {
      if (!mindMap) return
      mindMap.off('data_change', this.scheduleCountUpdate)
      mindMap.off('node_tree_render_end', this.scheduleCountUpdate)
    },

    scheduleCountUpdate() {
      if (this.countRafId !== null) return
      this.countRafId = window.requestAnimationFrame(() => {
        this.countRafId = null
        this.updateCount()
      })
    },

    cancelCountUpdate() {
      if (this.countRafId === null) return
      window.cancelAnimationFrame(this.countRafId)
      this.countRafId = null
    },

    updateCount() {
      const root = this.mindMap?.renderer?.renderTree
      const stack = root ? [root] : []
      let num = 0
      let words = 0
      while (stack.length) {
        const node = stack.pop()
        const data = node.data || {}
        let text = data.text == null ? '' : String(data.text)
        if (data.richText === true) {
          countEl.innerHTML = text
          text = countEl.content.textContent || ''
        }
        num++
        words += text.length
        if (Array.isArray(node.children)) stack.push(...node.children)
      }
      countEl.innerHTML = ''
      this.num = num
      this.words = words
    }
  }
}
</script>

<style lang="less" scoped>
.countContainer {
  padding: 0 12px;
  position: fixed;
  left: 20px;
  bottom: 20px;
  background: hsla(0, 0%, 100%, 0.8);
  border-radius: 2px;
  opacity: 0.8;
  height: 22px;
  line-height: 22px;
  font-size: 12px;
  display: flex;

  &.isDark {
    background: #262a2e;

    .item {
      color: hsla(0, 0%, 100%, 0.6);
    }
  }

  .item {
    color: #555;
    margin-right: 15px;

    &:last-of-type {
      margin-right: 0;
    }

    .name {
      margin-right: 5px;
    }
  }
}

@media screen and (max-width: 900px) {
  .countContainer {
    display: none;
  }
}
</style>
