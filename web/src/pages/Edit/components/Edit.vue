<template>
  <div
    class="editContainer"
    @dragenter.stop.prevent="onDragenter"
    @dragleave.stop.prevent
    @dragover.stop.prevent
    @drop.stop.prevent
  >
    <div
      class="mindMapContainer"
      id="mindMapContainer"
      ref="mindMapContainer"
    ></div>
    <div class="shareCooperateTip" :class="{ isDark: isDark }" v-if="showShareTip && externalEnvironment.isPublic">
      {{ $t('edit.shareNoCooperateTip') }}
      <span class="shareCooperateTipClose" @click="closeShareTip">×</span>
    </div>
    <Count :mindMap="mindMap" v-if="!isZenMode"></Count>
    <Navigator v-if="mindMap" :mindMap="mindMap"></Navigator>
    <NavigatorToolbar :mindMap="mindMap" v-if="!isZenMode"></NavigatorToolbar>
    <OutlineSidebar :mindMap="mindMap"></OutlineSidebar>
    <Style v-if="mindMap && !isZenMode" :mindMap="mindMap"></Style>
    <BaseStyle
      :data="mindMapData"
      :configData="mindMapConfig"
      :mindMap="mindMap"
    ></BaseStyle>
    <AssociativeLineStyle
      v-if="mindMap"
      :mindMap="mindMap"
    ></AssociativeLineStyle>
    <Theme v-if="mindMap" :data="mindMapData" :mindMap="mindMap"></Theme>
    <Structure :mindMap="mindMap"></Structure>
    <ShortcutKey></ShortcutKey>
    <Contextmenu v-if="mindMap" :mindMap="mindMap"></Contextmenu>
    <RichTextToolbar v-if="mindMap" :mindMap="mindMap"></RichTextToolbar>
    <NodeNoteContentShow
      v-if="mindMap"
      :mindMap="mindMap"
    ></NodeNoteContentShow>
    <NodeAttachment v-if="mindMap" :mindMap="mindMap"></NodeAttachment>
    <NodeImgPreview v-if="mindMap" :mindMap="mindMap"></NodeImgPreview>
    <SidebarTrigger v-if="!isZenMode"></SidebarTrigger>
    <Search v-if="mindMap" :mindMap="mindMap"></Search>
    <NodeIconSidebar v-if="mindMap" :mindMap="mindMap"></NodeIconSidebar>
    <NodeIconToolbar v-if="mindMap" :mindMap="mindMap"></NodeIconToolbar>
    <OutlineEdit v-if="mindMap" :mindMap="mindMap"></OutlineEdit>
    <Scrollbar v-if="isShowScrollbar && mindMap" :mindMap="mindMap"></Scrollbar>
    <FormulaSidebar v-if="mindMap" :mindMap="mindMap"></FormulaSidebar>
    <SourceCodeEdit v-if="mindMap" :mindMap="mindMap"></SourceCodeEdit>
    <NodeOuterFrame v-if="mindMap" :mindMap="mindMap"></NodeOuterFrame>
    <NodeTagStyle v-if="mindMap" :mindMap="mindMap"></NodeTagStyle>
    <NodeVideoStyle v-if="mindMap" :mindMap="mindMap"></NodeVideoStyle>
    <Setting :configData="mindMapConfig" :mindMap="mindMap"></Setting>
    <NodeImgPlacementToolbar
      v-if="mindMap"
      :mindMap="mindMap"
    ></NodeImgPlacementToolbar>
    <NodeNoteSidebar v-if="mindMap" :mindMap="mindMap"></NodeNoteSidebar>
    <AiCreate v-if="mindMap && enableAi" :mindMap="mindMap"></AiCreate>
    <AiChat v-if="enableAi"></AiChat>
    <LinkNodeSelect
      v-if="mindMap && supportNodeLink"
      :mindMap="mindMap"
    ></LinkNodeSelect>
    <div
      class="dragMask"
      v-if="showDragMask"
      @dragleave.stop.prevent="onDragleave"
      @dragover.stop.prevent
      @drop.stop.prevent="onDrop"
    >
      <div class="dragTip">{{ $t('edit.dragTip') }}</div>
    </div>
  </div>
</template>

<script>
import MindMap from 'simple-mind-map'
import MiniMap from 'simple-mind-map/src/plugins/MiniMap.js'
import Watermark from 'simple-mind-map/src/plugins/Watermark.js'
import KeyboardNavigation from 'simple-mind-map/src/plugins/KeyboardNavigation.js'
import ExportPDF from 'simple-mind-map/src/plugins/ExportPDF.js'
import ExportXMind from 'simple-mind-map/src/plugins/ExportXMind.js'
import Export from 'simple-mind-map/src/plugins/Export.js'
import Drag from 'simple-mind-map/src/plugins/Drag.js'
import Select from 'simple-mind-map/src/plugins/Select.js'
import RichText from 'simple-mind-map/src/plugins/RichText.js'
import AssociativeLine from 'simple-mind-map/src/plugins/AssociativeLine.js'
import TouchEvent from 'simple-mind-map/src/plugins/TouchEvent.js'
import NodeImgAdjust from 'simple-mind-map/src/plugins/NodeImgAdjust.js'
import SearchPlugin from 'simple-mind-map/src/plugins/Search.js'
import Painter from 'simple-mind-map/src/plugins/Painter.js'
import ScrollbarPlugin from 'simple-mind-map/src/plugins/Scrollbar.js'
import Formula from 'simple-mind-map/src/plugins/Formula.js'
import RainbowLines from 'simple-mind-map/src/plugins/RainbowLines.js'
import Demonstrate from 'simple-mind-map/src/plugins/Demonstrate.js'
import OuterFrame from 'simple-mind-map/src/plugins/OuterFrame.js'
import MindMapLayoutPro from 'simple-mind-map/src/plugins/MindMapLayoutPro.js'
import NodeBase64ImageStorage from 'simple-mind-map/src/plugins/NodeBase64ImageStorage.js'
import Themes from 'simple-mind-map-plugin-themes'
// import Cooperate from 'simple-mind-map/src/plugins/Cooperate.js'
// 协同编辑插件
import IncrementalSync from 'simple-mind-map/src/plugins/IncrementalSync.js'
import Notation from 'simple-mind-map/src/plugins/notation/dist/notation.esm.min.js'
// npm link simple-mind-map simple-mind-map-plugin-excel simple-mind-map-plugin-freemind simple-mind-map-plugin-numbers simple-mind-map-plugin-notation simple-mind-map-plugin-handdrawnlikestyle simple-mind-map-plugin-checkbox simple-mind-map-plugin-lineflow simple-mind-map-plugin-momentum simple-mind-map-plugin-right-fishbone simple-mind-map-plugin-node-link
// simple-mind-map-plugin-themes
// simple-mind-map-plugin-more-themes simple-mind-map-plugin-more-shapes
import OutlineSidebar from './OutlineSidebar.vue'
import Style from './Style.vue'
import BaseStyle from './BaseStyle.vue'
import Theme from './Theme.vue'
import Structure from './Structure.vue'
import Count from './Count.vue'
import NavigatorToolbar from './NavigatorToolbar.vue'
import ShortcutKey from './ShortcutKey.vue'
import Contextmenu from './Contextmenu.vue'
import RichTextToolbar from './RichTextToolbar.vue'
import NodeNoteContentShow from './NodeNoteContentShow.vue'
import { getData, getConfig, storeData } from '@/api'
import Navigator from './Navigator.vue'
import NodeImgPreview from './NodeImgPreview.vue'
import SidebarTrigger from './SidebarTrigger.vue'
import { mapState } from 'vuex'
import icon from '@/config/icon'
import { nodeTagColorMap } from '@/config/nodeTag'
import { buildUserStatusIconGroup } from '@/config/userStatusOverlay'
import CustomNodeContent from './CustomNodeContent.vue'
import Color from './Color.vue'
import Vue, { markRaw } from 'vue'
import router from '../../../router'
import store from '../../../store'
import i18n from '../../../i18n'
import Search from './Search.vue'
import NodeIconSidebar from './NodeIconSidebar.vue'
import NodeIconToolbar from './NodeIconToolbar.vue'
import OutlineEdit from './OutlineEdit.vue'
import { showLoading, hideLoading } from '@/utils/loading'
import handleClipboardText from '@/utils/handleClipboardText'
import { getParentWithClass } from '@/utils'
import Scrollbar from './Scrollbar.vue'
import exampleData from 'simple-mind-map/example/exampleData'
import FormulaSidebar from './FormulaSidebar.vue'
import SourceCodeEdit from './SourceCodeEdit.vue'
import NodeAttachment from './NodeAttachment.vue'
import NodeOuterFrame from './NodeOuterFrame.vue'
import NodeTagStyle from './NodeTagStyle.vue'
import NodeVideoStyle from './NodeVideoStyle.vue'
import Setting from './Setting.vue'
import AssociativeLineStyle from './AssociativeLineStyle.vue'
import NodeImgPlacementToolbar from './NodeImgPlacementToolbar.vue'
import NodeNoteSidebar from './NodeNoteSidebar.vue'
import AiCreate from './AiCreate.vue'
import AiChat from './AiChat.vue'
import LinkNodeSelect from './LinkNodeSelect.vue'
import loadUserIconList from '@/config/userIcon'
import { uploadImage } from '@/api/upload'

// 注册插件
MindMap.usePlugin(MiniMap)
  .usePlugin(Watermark)
  .usePlugin(Drag)
  .usePlugin(KeyboardNavigation)
  .usePlugin(ExportPDF)
  .usePlugin(ExportXMind)
  .usePlugin(Export)
  .usePlugin(Select)
  .usePlugin(AssociativeLine)
  .usePlugin(NodeImgAdjust)
  .usePlugin(TouchEvent)
  .usePlugin(SearchPlugin)
  .usePlugin(Painter)
  .usePlugin(Formula)
  .usePlugin(RainbowLines)
  .usePlugin(Demonstrate)
  .usePlugin(OuterFrame)
  .usePlugin(MindMapLayoutPro)
  .usePlugin(NodeBase64ImageStorage)
  .usePlugin(Notation)
  .usePlugin(IncrementalSync) // 增量同步插件
  // .usePlugin(Cooperate) // 协同插件

// 注册主题
Themes.init(MindMap)
// 扩展主题列表
if (typeof MoreThemes !== 'undefined') {
  MoreThemes.init(MindMap)
}

export default {
  components: {
    OutlineSidebar,
    Style,
    BaseStyle,
    Theme,
    Structure,
    Count,
    NavigatorToolbar,
    ShortcutKey,
    Contextmenu,
    RichTextToolbar,
    NodeNoteContentShow,
    Navigator,
    NodeImgPreview,
    SidebarTrigger,
    Search,
    NodeIconSidebar,
    NodeIconToolbar,
    OutlineEdit,
    Scrollbar,
    FormulaSidebar,
    SourceCodeEdit,
    NodeAttachment,
    NodeOuterFrame,
    NodeTagStyle,
    NodeVideoStyle,
    Setting,
    AssociativeLineStyle,
    NodeImgPlacementToolbar,
    NodeNoteSidebar,
    AiCreate,
    AiChat,
    LinkNodeSelect
  },
  data() {
    return {
      enableShowLoading: true,
      mindMap: null,
      mindMapData: null,
      mindMapConfig: {},
      preloadedUserIcons: [],
      mindMapInitFrame: null,
      prevImg: '',
      storeConfigTimer: null,
      showDragMask: false,
      showShareTip: !localStorage.getItem('SHARE_COOPERATE_TIP_CLOSED')
    }
  },
  computed: {
    ...mapState({
      isZenMode: state => state.localConfig.isZenMode,
      openNodeRichText: state => state.localConfig.openNodeRichText,
      isShowScrollbar: state => state.localConfig.isShowScrollbar,
      enableDragImport: state => state.localConfig.enableDragImport,
      useLeftKeySelectionRightKeyDrag: state =>
        state.localConfig.useLeftKeySelectionRightKeyDrag,
      isUseHandDrawnLikeStyle: state =>
        state.localConfig.isUseHandDrawnLikeStyle,
      isUseMomentum: state => state.localConfig.isUseMomentum,
      extraTextOnExport: state => state.extraTextOnExport,
      isDragOutlineTreeNode: state => state.isDragOutlineTreeNode,
      enableAi: state => state.localConfig.enableAi,
      supportNodeLink: state => state.supportNodeLink,
      isDark: state => state.localConfig.isDark
    })
  },
  watch: {
    openNodeRichText() {
      if (this.openNodeRichText) {
        this.addRichTextPlugin()
      } else {
        this.removeRichTextPlugin()
      }
    },
    isShowScrollbar() {
      if (this.isShowScrollbar) {
        this.addScrollbarPlugin()
      } else {
        this.removeScrollbarPlugin()
      }
    },
    isUseHandDrawnLikeStyle() {
      if (this.isUseHandDrawnLikeStyle) {
        this.addHandDrawnLikeStylePlugin()
      } else {
        this.removeHandDrawnLikeStylePlugin()
      }
    },
    isUseMomentum() {
      if (this.isUseMomentum) {
        this.addMomentumPlugin()
      } else {
        this.removeMomentumPlugin()
      }
    }
  },
  async mounted() {
    showLoading()
    // this.showNewFeatureInfo()
    this.getData()
    // 用户头像接口只在宿主接管的 iframe 中使用，独立导图无需等待平台请求。
    if (window.takeOverApp) {
      await this.preloadUserIcons()
    }
    this.init()
    this.$bus.$on('execCommand', this.execCommand)
    this.$bus.$on('paddingChange', this.onPaddingChange)
    this.$bus.$on('export', this.export)
    this.$bus.$on('setData', this.setData)
    this.$bus.$on('startTextEdit', this.handleStartTextEdit)
    this.$bus.$on('endTextEdit', this.handleEndTextEdit)
    this.$bus.$on('createAssociativeLine', this.handleCreateLineFromActiveNode)
    this.$bus.$on('startPainter', this.handleStartPainter)
    this.$bus.$on('node_tree_render_end', this.handleHideLoading)
    this.$bus.$on('showLoading', this.handleShowLoading)
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    if (this.mindMapInitFrame !== null) {
      cancelAnimationFrame(this.mindMapInitFrame)
      this.mindMapInitFrame = null
    }
    this.$bus.$off('execCommand', this.execCommand)
    this.$bus.$off('paddingChange', this.onPaddingChange)
    this.$bus.$off('export', this.export)
    this.$bus.$off('setData', this.setData)
    this.$bus.$off('startTextEdit', this.handleStartTextEdit)
    this.$bus.$off('endTextEdit', this.handleEndTextEdit)
    this.$bus.$off('createAssociativeLine', this.handleCreateLineFromActiveNode)
    this.$bus.$off('startPainter', this.handleStartPainter)
    this.$bus.$off('node_tree_render_end', this.handleHideLoading)
    this.$bus.$off('showLoading', this.handleShowLoading)
    window.removeEventListener('resize', this.handleResize)
    this.closeVideoActionMenu()
    if (this.mindMap) {
      this.mindMap.off('before_set_data', this.syncUserStatusIcons)
      this.mindMap.off('incremental_sync_before_render', this.syncUserStatusIcons)
      this.mindMap.destroy()
      this.mindMap = null
    }
  },
  methods: {
    handleStartTextEdit() {
      this.mindMap.renderer.startTextEdit()
    },

    handleEndTextEdit() {
      this.mindMap.renderer.endTextEdit()
    },

    handleCreateLineFromActiveNode() {
      this.mindMap.associativeLine.createLineFromActiveNode()
    },

    handleStartPainter() {
      this.mindMap.painter.startPainter()
    },

    handleResize() {
      if (!this.mindMap) return
      const el = this.$refs.mindMapContainer
      if (!el) return
      const { width, height } = el.getBoundingClientRect()
      if (width <= 0 || height <= 0) return
      this.mindMap.resize()
    },

    // 显示loading
    handleShowLoading() {
      this.enableShowLoading = true
      showLoading()
    },

    // 渲染结束后关闭loading
    handleHideLoading() {
      if (this.enableShowLoading) {
        this.enableShowLoading = false
        hideLoading()
      }
    },

    // 获取思维导图数据，实际应该调接口获取
    getData() {
      this.mindMapData = getData()
      this.mindMapConfig = getConfig() || {}
    },

    // 存储数据当数据有变时
    bindSaveEvent() {
      this.$bus.$on('data_change', data => {
        storeData({ root: data })
      })
      this.$bus.$on('view_data_change', data => {
        clearTimeout(this.storeConfigTimer)
        this.storeConfigTimer = setTimeout(() => {
          storeData({
            view: data
          })
        }, 300)
      })
    },

    // 手动保存
    manualSave() {
      storeData(this.mindMap.getData(true))
    },

    // 预加载用户图标
    async preloadUserIcons() {
      try {
        const groupedIcons = await loadUserIconList()
        this.preloadedUserIcons = groupedIcons
        this.$store.commit('setDynamicIconList', this.preloadedUserIcons)
      } catch (e) {
        this.preloadedUserIcons = []
      }
    },

    // 初始化
    init() {
      if (this.mindMap) return true
      const el = this.$refs.mindMapContainer
      if (!el) return false
      const { width, height } = el.getBoundingClientRect()
      if (width <= 0 || height <= 0) {
        if (this.mindMapInitFrame === null) {
          this.mindMapInitFrame = requestAnimationFrame(() => {
            this.mindMapInitFrame = null
            if (!this._isBeingDestroyed && !this._isDestroyed) this.init()
          })
        }
        return false
      }
      let hasFileURL = this.hasFileURL()
      let { root, layout, theme, view } = this.mindMapData
      const config = this.mindMapConfig
      this.mindMap = markRaw(new MindMap({
        el: this.$refs.mindMapContainer,
        data: root,
        fit: false,
        layout: layout,
        theme: theme.template,
        themeConfig: theme.config,
        viewData: view,
        nodeTextEditZIndex: 1000,
        nodeNoteTooltipZIndex: 1000,
        customNoteContentShow: {
          show: (content, left, top, node) => {
            this.$bus.$emit('showNoteContent', content, left, top, node)
          },
          hide: () => {
            // this.$bus.$emit('hideNoteContent')
          }
        },
        openRealtimeRenderOnNodeTextEdit: true,
        enableAutoEnterTextEditWhenKeydown: true,
        demonstrateConfig: {
          openBlankMode: true
        },
        ...(config || {}),
        tagsColorMap: {
          ...nodeTagColorMap,
          ...((config && config.tagsColorMap) || {})
        },
        iconList: (() => {
          const list = [...this.preloadedUserIcons, ...icon]
          const statusGroup = buildUserStatusIconGroup(root, this.preloadedUserIcons)
          if (statusGroup) list.push(statusGroup)
          return list
        })(),
        useLeftKeySelectionRightKeyDrag: this.useLeftKeySelectionRightKeyDrag,
        customInnerElsAppendTo: null,
        customHandleClipboardText: handleClipboardText,
        defaultNodeImage: require('../../../assets/img/图片加载失败.svg'),
        initRootNodePosition: ['center', 'center'],
        handleIsSplitByWrapOnPasteCreateNewNode: () => {
          return this.$confirm(
            this.$t('edit.splitByWrap'),
            this.$t('edit.tip'),
            {
              confirmButtonText: this.$t('edit.yes'),
              cancelButtonText: this.$t('edit.no'),
              type: 'warning'
            }
          )
        },
        errorHandler: (code, err) => {
          console.error(err)
          switch (code) {
            case 'export_error':
            case 'export_load_image_error':
              this.$message.error(this.$t('edit.exportError'))
              break
            default:
              break
          }
        },
        addContentToFooter: () => {
          const text = this.extraTextOnExport.trim()
          if (!text) return null
          const el = document.createElement('div')
          el.className = 'footer'
          el.innerHTML = text
          const cssText = `
            .footer {
              width: 100%;
              height: 30px;
              display: flex;
              justify-content: center;
              align-items: center;
              font-size: 12px;
              color: #979797;
            }
          `
          return {
            el,
            cssText,
            height: 30
          }
        },
        expandBtnNumHandler: num => {
          return num >= 100 ? '…' : num
        },
        beforeDeleteNodeImg: node => {
          return new Promise(resolve => {
            this.$confirm(
              this.$t('edit.deleteNodeImgTip'),
              this.$t('edit.tip'),
              {
                confirmButtonText: this.$t('edit.yes'),
                cancelButtonText: this.$t('edit.no'),
                type: 'warning'
              }
            )
              .then(() => {
                resolve(false)
              })
              .catch(() => {
                resolve(true)
              })
          })
        },
        handleNodePasteImg: async file => {
          try {
            const url = await uploadImage(file)
            const size = await new Promise(resolve => {
              const img = new Image()
              img.onload = () => {
                resolve({ width: img.width, height: img.height })
              }
              img.onerror = () => {
                resolve({ width: 100, height: 100 })
              }
              img.src = url
            })

            return { url, size }
          } catch (error) {
            console.error('粘贴图片上传失败:', error)
            throw error
          }
        },
        videoIcon: {
          icon: '',
          style: {
            color: '#409eff',
            size: 20
          }
        }
      }))
      this.mindMap.on('node_create', markRaw)
      this.mindMap.on('before_set_data', this.syncUserStatusIcons)
      this.mindMap.on('incremental_sync_before_render', this.syncUserStatusIcons)
      this.loadPlugins()
      this.mindMap.keyCommand.addShortcut('Control+s', () => {
        this.$bus.$emit('handle_save')
        // this.manualSave()
      })
      // 转发事件
      ;[
        'node_active',
        'data_change',
        'view_data_change',
        'back_forward',
        'data_change_detail',
        'node_contextmenu',
        'node_click',
        'draw_click',
        'expand_btn_click',
        'svg_mousedown',
        'mouseup',
        'mode_change',
        'node_tree_render_end',
        'rich_text_selection_change',
        'transforming-dom-to-images',
        'generalization_node_contextmenu',
        'painter_start',
        'painter_end',
        'scrollbar_change',
        'scale',
        'translate',
        'node_attachmentClick',
        'node_attachmentContextmenu',
        'demonstrate_jump',
        'exit_demonstrate',
        'node_note_dblclick',
        'node_mousedown'
      ].forEach(event => {
        this.mindMap.on(event, (...args) => {
          // 渲染结束事件本身不带参数，附带实例供工具栏等 Vue 组件同步最新活动节点。
          if (event === 'node_tree_render_end') {
            this.$bus.$emit(event, this.mindMap, ...args)
          } else {
            this.$bus.$emit(event, ...args)
          }
        })
      })
      this.bindSaveEvent()
      // 如果应用被接管，那么抛出事件传递思维导图实例
      if (window.takeOverApp) {
        this.$bus.$emit('app_inited', this.mindMap)
      }
      // 解析url中的文件
      if (hasFileURL) {
        this.$bus.$emit('handle_file_url')
      }
      // api/index.js文件使用
      // 当正在编辑本地文件时通过该方法获取最新数据
      Vue.prototype.getCurrentData = () => {
        const fullData = this.mindMap.getData(true)
        return { ...fullData }
      }
      // 协同编辑
      // this.cooperateEdit()
      return true
    },

    // 加载相关插件
    loadPlugins() {
      if (this.openNodeRichText) this.addRichTextPlugin()
      if (this.isShowScrollbar) this.addScrollbarPlugin()
      if (typeof HandDrawnLikeStyle !== 'undefined') {
        this.$store.commit('setSupportHandDrawnLikeStyle', true)
        if (this.isUseHandDrawnLikeStyle) this.addHandDrawnLikeStylePlugin()
      }
      if (typeof Momentum !== 'undefined') {
        this.$store.commit('setSupportMomentum', true)
        if (this.isUseMomentum) this.addMomentumPlugin()
      }
      if (typeof Notation !== 'undefined') {
        this.mindMap.addPlugin(Notation)
        this.$store.commit('setSupportMark', true)
      }
      if (typeof Numbers !== 'undefined') {
        this.mindMap.addPlugin(Numbers)
        this.$store.commit('setSupportNumbers', true)
      }
      if (typeof Freemind !== 'undefined') {
        this.mindMap.addPlugin(Freemind)
        this.$store.commit('setSupportFreemind', true)
        Vue.prototype.Freemind = Freemind
      }
      if (typeof Excel !== 'undefined') {
        this.mindMap.addPlugin(Excel)
        this.$store.commit('setSupportExcel', true)
        Vue.prototype.Excel = Excel
      }
      if (typeof Checkbox !== 'undefined') {
        this.mindMap.addPlugin(Checkbox)
        this.$store.commit('setSupportCheckbox', true)
      }
      if (typeof LineFlow !== 'undefined') {
        this.mindMap.addPlugin(LineFlow)
        this.$store.commit('setSupportLineFlow', true)
      }
      if (typeof RightFishbone !== 'undefined') {
        this.mindMap.addPlugin(RightFishbone)
        this.$store.commit('setSupportRightFishbone', true)
      }
      if (typeof NodeLink !== 'undefined') {
        this.mindMap.addPlugin(NodeLink)
        this.$store.commit('setSupportNodeLink', true)
      }
      if (typeof MoreShapes !== 'undefined') {
        this.mindMap.addPlugin(MoreShapes)
        this.$store.commit('setSupportMoreShapes', true)
      }
      // 扩展侧边主题列表
      if (typeof MoreThemes !== 'undefined') {
        const extendThemeGroupList = [
          {
            name: this.$t('edit.withBg'), // 主题组名称
            // 主题列表
            list: [...MoreThemes.lightList, ...MoreThemes.darkList].map(
              item => {
                return {
                  ...item,
                  img: MoreThemes.themeImgMap[item.value]
                }
              }
            )
          }
        ]
        this.$store.commit('setExtendThemeGroupList', extendThemeGroupList)
        this.$store.commit('setBgList', MoreThemes.bgList)
      }
    },

    // url中是否存在要打开的文件
    hasFileURL() {
      const fileURL = this.$route.query.fileURL
      if (!fileURL) return false
      return /\.(smm|json|xmind|md|xlsx)$/.test(fileURL)
    },

    // 动态设置思维导图数据
    setData(data) {
      this.handleShowLoading()
      let rootNodeData = null
      if (data.root) {
        this.mindMap.setFullData(data)
        rootNodeData = data.root
      } else {
        this.mindMap.setData(data)
        rootNodeData = data
      }
      this.mindMap.view.reset()
      // this.manualSave()
      // 如果导入的是富文本内容，那么自动开启富文本模式
      if (rootNodeData.data.richText && !this.openNodeRichText) {
        this.$bus.$emit('toggleOpenNodeRichText', true)
        this.$notify.info({
          title: this.$t('edit.tip'),
          message: this.$t('edit.autoOpenNodeRichTextTip')
        })
      }
    },

    // 同步用户状态覆盖图标到 mindMap.opt.iconList
    syncUserStatusIcons(rootData) {
      if (!this.mindMap || !Array.isArray(this.preloadedUserIcons)) return
      const list = this.mindMap.opt.iconList
      const existIdx = list.findIndex(item => item.type === 'userStatus')
      if (existIdx !== -1) list.splice(existIdx, 1)
      const statusGroup = buildUserStatusIconGroup(rootData, this.preloadedUserIcons)
      if (statusGroup) list.push(statusGroup)
    },

    // 重新渲染
    reRender() {
      this.mindMap.reRender()
    },

    // 执行命令
    execCommand(...args) {
      this.mindMap.execCommand(...args)
    },

    // 导出
    async export(...args) {
      try {
        showLoading()
        await this.mindMap.export(...args)
        hideLoading()
      } catch (error) {
        console.error(error)
        hideLoading()
        this.$message.error(this.$t('edit.exportError'))
      }
    },

    // 修改导出内边距
    onPaddingChange(data) {
      this.mindMap.updateConfig(data)
    },

    // 显示新特性提示
    showNewFeatureInfo() {
      let showed = localStorage.getItem('SIMPLE_MIND_MAP_NEW_FEATURE_TIP_1')
      if (!showed) {
        this.$notify.info({
          title: this.$t('edit.newFeatureNoticeTitle'),
          message: this.$t('edit.newFeatureNoticeMessage'),
          duration: 0,
          onClose: () => {
            localStorage.setItem('SIMPLE_MIND_MAP_NEW_FEATURE_TIP_1', true)
          }
        })
      }
    },

    // 加载节点富文本编辑插件
    addRichTextPlugin() {
      if (!this.mindMap) return
      this.mindMap.addPlugin(RichText)
    },

    // 移除节点富文本编辑插件
    removeRichTextPlugin() {
      this.mindMap.removePlugin(RichText)
    },

    // 加载滚动条插件
    addScrollbarPlugin() {
      if (!this.mindMap) return
      this.mindMap.addPlugin(ScrollbarPlugin)
    },

    // 移除滚动条插件
    removeScrollbarPlugin() {
      this.mindMap.removePlugin(ScrollbarPlugin)
    },

    // 加载手绘风格插件
    addHandDrawnLikeStylePlugin() {
      try {
        if (!this.mindMap) return
        this.mindMap.addPlugin(HandDrawnLikeStyle)
        this.mindMap.reRender()
      } catch (error) {
        console.log('手绘风格插件不存在')
      }
    },

    // 移除手绘风格插件
    removeHandDrawnLikeStylePlugin() {
      try {
        this.mindMap.removePlugin(HandDrawnLikeStyle)
        this.mindMap.reRender()
      } catch (error) {
        console.log('手绘风格插件不存在')
      }
    },

    // 加载动量效果插件
    addMomentumPlugin() {
      try {
        if (!this.mindMap) return
        this.mindMap.addPlugin(Momentum)
      } catch (error) {
        console.log('动量效果插件不存在')
      }
    },

    // 移除动量效果插件
    removeMomentumPlugin() {
      try {
        this.mindMap.removePlugin(Momentum)
      } catch (error) {
        console.log('动量效果插件不存在')
      }
    },

    // 协同测试
    cooperateEdit() {
      if (this.mindMap.cooperate && this.$route.query.userName) {
        this.mindMap.cooperate.setProvider(null, {
          roomName: 'demo-room',
          signalingList: ['ws://localhost:4444']
        })
        this.mindMap.cooperate.setUserInfo({
          id: Math.random(),
          name: this.$route.query.userName,
          color: ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399'][
            Math.floor(Math.random() * 5)
          ],
          avatar:
            Math.random() > 0.5
              ? 'https://img0.baidu.com/it/u=4270674549,2416627993&fm=253&app=138&size=w931&n=0&f=JPEG&fmt=auto?sec=1696006800&t=4d32871d14a7224a4591d0c3c7a97311'
              : ''
        })
      }
    },

    // 关闭分享提示
    closeShareTip() {
      this.showShareTip = false
      localStorage.setItem('SHARE_COOPERATE_TIP_CLOSED', '1')
    },

    openNodeVideo(url) {
      if (!url) return
      window.open(url, '_blank')
    },

    removeNodeVideo(node) {
      if (!node) return
      node.setData({
        video: '',
        videoTitle: ''
      })
      if (typeof node.reRender === 'function') {
        node.reRender()
      }
      if (node.mindMap && typeof node.mindMap.render === 'function') {
        node.mindMap.render()
      }
    },

    showVideoActionMenu(e, node, videoUrl) {
      this.closeVideoActionMenu()
      const menu = document.createElement('div')
      menu.style.cssText = `
        position: fixed;
        left: ${e.clientX}px;
        top: ${e.clientY + 10}px;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 8px;
        background: #fff;
        border: 1px solid #e4e7ed;
        border-radius: 16px;
        padding: 6px 10px;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.16);
        white-space: nowrap;
        z-index: 100000;
      `
      const createActionBtn = (text, color) => {
        const btn = document.createElement('span')
        btn.innerText = text
        btn.style.cssText = `
          font-size: 12px;
          line-height: 18px;
          color: ${color};
          cursor: pointer;
          user-select: none;
        `
        return btn
      }
      const playBtn = createActionBtn('播放', '#409eff')
      const delBtn = createActionBtn('删除', '#f56c6c')
      playBtn.addEventListener('click', evt => {
        evt.stopPropagation()
        this.openNodeVideo(videoUrl)
        this.closeVideoActionMenu()
      })
      delBtn.addEventListener('click', evt => {
        evt.stopPropagation()
        this.closeVideoActionMenu()
        this.$confirm('是否删除该节点视频？', this.$t('edit.tip'), {
          confirmButtonText: this.$t('edit.yes'),
          cancelButtonText: this.$t('edit.no'),
          type: 'warning'
        })
          .then(() => {
            this.removeNodeVideo(node)
          })
          .catch(() => {})
      })
      menu.appendChild(playBtn)
      menu.appendChild(delBtn)
      document.body.appendChild(menu)
      const onDocMouseDown = evt => {
        if (menu && !menu.contains(evt.target)) {
          this.closeVideoActionMenu()
        }
      }
      document.addEventListener('mousedown', onDocMouseDown, true)
      this.videoActionMenuEl = menu
      this.videoActionMenuDocHandler = onDocMouseDown
    },

    closeVideoActionMenu() {
      if (this.videoActionMenuDocHandler) {
        document.removeEventListener('mousedown', this.videoActionMenuDocHandler, true)
        this.videoActionMenuDocHandler = null
      }
      if (this.videoActionMenuEl && this.videoActionMenuEl.parentNode) {
        this.videoActionMenuEl.parentNode.removeChild(this.videoActionMenuEl)
      }
      this.videoActionMenuEl = null
    },

    // 拖拽文件到页面导入
    onDragenter() {
      if (!this.enableDragImport || this.isDragOutlineTreeNode) return
      this.showDragMask = true
    },
    onDragleave() {
      this.showDragMask = false
    },
    onDrop(e) {
      if (!this.enableDragImport) return
      this.showDragMask = false
      const dt = e.dataTransfer
      const file = dt.files && dt.files[0]
      if (!file) return
      this.$bus.$emit('importFile', file)
    }
  }
}
</script>

<style lang="less" scoped>
.editContainer {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;

  .dragMask {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(255, 255, 255, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 3999;

    .dragTip {
      pointer-events: none;
      font-weight: bold;
    }
  }

  .shareCooperateTip {
    position: absolute;
    top: 10px;
    left: 10px;
    color: #666;
    font-size: 12px;
    z-index: 100;
    user-select: none;
    background: rgba(0, 0, 0, 0.06);
    padding: 4px 10px;
    border-radius: 10px;
    animation: tipFadeIn 0.6s ease;
    display: flex;
    align-items: center;
    gap: 6px;

    &.isDark {
      color: rgba(255, 255, 255, 0.6);
      background: rgba(255, 255, 255, 0.1);
    }

    .shareCooperateTipClose {
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
      opacity: 0.5;
      transition: opacity 0.2s;

      &:hover {
        opacity: 1;
      }
    }
  }

  @keyframes tipFadeIn {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .mindMapContainer {
    position: absolute;
    left: 0px;
    top: 0px;
    width: 100%;
    height: 100%;

    // left: 100px;
    // top: 100px;
    // right: 100px;
    // bottom: 100px;
  }
}
</style>
