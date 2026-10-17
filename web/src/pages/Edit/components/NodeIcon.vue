<template>
  <el-dialog
    class="nodeIconDialog"
    :title="$t('nodeIcon.title')"
    :visible.sync="dialogVisible"
    width="500"
  >
    <div
      class="item"
      :class="{ executionIconGroup: item.type === caseExecutionIconType }"
      v-for="item in nodeIconList"
      :key="item.name"
    >
      <div class="title">{{ item.name }}</div>
      <div class="list">
        <div
          class="icon"
          v-for="icon in item.list"
          :key="icon.name"
          v-html="getHtml(icon.icon)"
          :class="{
            selected: iconList.includes(item.type + '_' + icon.name)
          }"
          :title="icon.title || item.name"
          @click="setIcon(item.type, icon.name)"
        ></div>
      </div>
    </div>
  </el-dialog>
</template>

<script>
import { nodeIconList as _nodeIconList } from 'simple-mind-map/src/svg/icons'
import {
  CASE_EXECUTION_ICON_TYPE,
  findSameExecutionEnvironmentIconIndex,
  getOrderedNodeIconList
} from '@/config/icon'
import { mapState } from 'vuex'

// 节点图标内容设置
export default {
  data() {
    return {
      dialogVisible: false,
      caseExecutionIconType: CASE_EXECUTION_ICON_TYPE,
      iconList: [],
      activeNodes: [],
    }
  },
  computed: {
    ...mapState({
      dynamicIconList: state => state.dynamicIconList
    }),
    nodeIconList() {
      return getOrderedNodeIconList(_nodeIconList, this.dynamicIconList)
    }
  },
  created() {
    this.$bus.$on('node_active', this.handleNodeActive)
    this.$bus.$on('node_tree_render_end', this.handleRenderEnd)
    this.$bus.$on('showNodeIcon', this.handleShowNodeIcon)
  },
  beforeDestroy() {
    this.$bus.$off('node_active', this.handleNodeActive)
    this.$bus.$off('node_tree_render_end', this.handleRenderEnd)
    this.$bus.$off('showNodeIcon', this.handleShowNodeIcon)
  },
  methods: {
    handleNodeActive(...args) {
      this.activeNodes = [...args[1]]
      if (this.activeNodes.length > 0) {
        let firstNode = this.activeNodes[0]
        this.iconList = firstNode.getData('icon') || []
      } else {
        this.iconList = []
      }
    },

    handleRenderEnd(mindMap) {
      const nodes = mindMap && mindMap.renderer && mindMap.renderer.activeNodeList
      if (!Array.isArray(nodes)) return
      this.activeNodes = [...nodes]
      this.iconList = nodes.length > 0 ? (nodes[0].getData('icon') || []).slice() : []
    },

    handleShowNodeIcon() {
      this.dialogVisible = true
    },

    getHtml(icon) {
      return /^<svg/.test(icon) ? icon : `<img src="${icon}" />`
    },

    setIcon(type, name) {
      let key = type + '_' + name
      let index = this.iconList.findIndex(item => {
        return item === key
      })
      // 删除icon
      if (index !== -1) {
        this.iconList.splice(index, 1)
      } else {
        const executionIndex = findSameExecutionEnvironmentIconIndex(this.iconList, type, name)
        const isBuiltInType = _nodeIconList.some(item => item.type === type)
        if (executionIndex !== -1) {
          this.iconList.splice(executionIndex, 1, key)
        } else if (isBuiltInType) {
          let typeIndex = this.iconList.findIndex(item => {
            return item.split('_')[0] === type
          })
          if (typeIndex !== -1) {
            this.iconList.splice(typeIndex, 1, key)
          } else {
            this.iconList.push(key)
          }
        } else {
          this.iconList.push(key)
        }
      }
      this.activeNodes.forEach(node => {
        node.setIcon([...this.iconList])
      })
    }
  }
}
</script>

<style lang="less" scoped>
.nodeIconDialog {
  /deep/ .el-dialog__body {
    padding: 0 20px;
  }

  .deleteBtn {
    margin-bottom: 20px;
  }

  .item {
    margin-bottom: 20px;
    font-weight: bold;

    .title {
      margin-bottom: 10px;
    }

    .list {
      display: flex;
      flex-wrap: wrap;

      .icon {
        width: 24px;
        height: 24px;
        margin-right: 10px;
        margin-bottom: 10px;
        cursor: pointer;
        position: relative;

        /deep/ img {
          width: 100%;
          height: 100%;
        }

        /deep/ svg {
          width: 100%;
          height: 100%;
        }

        &.selected {
          &::after {
            content: '';
            position: absolute;
            left: -4px;
            top: -4px;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            border: 2px solid #409eff;
          }
        }
      }

    }

    &.executionIconGroup {
      .list .icon {
        width: 45px;
        height: 26px;

        &.selected::after {
          left: -4px;
          top: -4px;
          width: 49px;
          height: 30px;
          border-radius: 6px;
        }
      }
    }
  }
}
</style>
