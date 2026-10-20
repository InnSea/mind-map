<template>
  <div>
    <el-dialog
      title="用例生成报告"
      :visible.sync="generationReportVisible"
      width="620px"
      append-to-body
    >
      <p>{{ generationReportSummary }}</p>
      <p>未通过校验的完整用例或生成片段已过滤，请根据以下原因检查缺失内容。</p>
      <el-table :data="generationReportIssues" max-height="360" size="small">
        <el-table-column prop="location" label="生成范围" width="140" />
        <el-table-column prop="title" label="测试点" width="140" />
        <el-table-column prop="message" label="原因" />
      </el-table>
      <p v-if="generationReportTruncated">原因较多，仅展示前 100 条。</p>
      <span slot="footer"
        ><el-button size="mini" @click="generationReportVisible = false"
          >关闭</el-button
        ></span
      >
    </el-dialog>
    <el-dialog
      class="clientTipDialog"
      :title="$t('ai.connectFailedTitle')"
      :visible.sync="clientTipDialogVisible"
      width="400px"
      append-to-body
    >
      <div class="tipBox">
        <p>{{ $t('ai.connectFailedTip') }}</p>
        <p>
          {{ $t('ai.connectFailedCheckTip1')
          }}<a
            href="https://pan.baidu.com/s/1huasEbKsGNH2Af68dvWiOg?pwd=3bp3"
            >{{ $t('ai.baiduNetdisk') }}</a
          >、<a href="https://github.com/wanglin2/mind-map/releases">Github</a>
        </p>
        <p>{{ $t('ai.connectFailedCheckTip2') }}</p>
        <P>{{ $t('ai.connectFailedCheckTip3') }}</P>
        <p>
          {{ $t('ai.connectFailedCheckTip4')
          }}<el-button size="small" @click="testConnect">{{
            $t('ai.connectionDetection')
          }}</el-button>
        </p>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button
          size="mini"
          type="primary"
          @click="clientTipDialogVisible = false"
          >{{ $t('ai.close') }}</el-button
        >
      </div>
    </el-dialog>
    <!-- ai内容输入弹窗 -->
    <el-dialog
      class="createDialog"
      :class="{ isDark }"
      :title="$t('ai.createMindMapTitle')"
      :visible.sync="createDialogVisible"
      :width="platformAiContext ? '620px' : '450px'"
      append-to-body
    >
      <div class="inputBox">
        <div v-if="platformAiContext" class="documentSection">
          <div class="documentHeader">
            <div>
              <div class="documentTitle">参考文档</div>
              <div class="documentSubtitle">选择本次生成使用的导图关联文档</div>
            </div>
            <el-checkbox
              v-if="documentCount"
              :indeterminate="documentSelectionIndeterminate"
              :value="allDocumentsSelected"
              @change="toggleAllDocuments"
              >全选</el-checkbox
            >
          </div>
          <div v-if="documentNodes.length" class="documentList">
            <div
              v-for="node in documentNodes"
              :key="node.key"
              class="documentItem"
            >
              <el-checkbox
                v-model="selectedDocumentIds"
                :label="node.item.id"
                :disabled="node.item.selectable === false"
              >
                <span class="documentName">{{ node.item.title }}</span>
              </el-checkbox>
              <span class="documentMeta">
                <span class="linkedDocumentTag">已关联</span>
              </span>
            </div>
          </div>
          <div v-else class="documentEmpty">
            <i class="el-icon-document" />
            当前导图暂无关联文档
          </div>
        </div>
        <div v-if="platformAiContext" class="generationModeSection">
          <div class="generationModeLabel">生成模式</div>
          <el-radio-group
            v-model="generationMode"
            class="generationModeControl"
          >
            <el-radio-button label="fast">快速</el-radio-button>
            <el-radio-button label="quality">质量</el-radio-button>
          </el-radio-group>
        </div>
        <div
          v-if="platformAiContext"
          class="promptLabel promptLabelWithActions"
        >
          <span>补充生成要求（可选）</span>
          <span class="promptActions">
            <el-button
              class="promptFavoriteToggle"
              :class="{ 'is-active': isCurrentPromptFavorite }"
              size="mini"
              plain
              :icon="
                isCurrentPromptFavorite ? 'el-icon-star-on' : 'el-icon-star-off'
              "
              :disabled="promptFavoritesSaving || !aiInput.trim()"
              @click="togglePromptFavorite"
            >
              {{ isCurrentPromptFavorite ? '已收藏' : '收藏提示词' }}
            </el-button>
            <el-popover
              v-model="promptFavoritesVisible"
              placement="bottom-end"
              width="360"
              trigger="click"
              :popper-class="
                isDark
                  ? 'promptFavoritesPopover promptFavoritesPopover--dark'
                  : 'promptFavoritesPopover'
              "
            >
              <div class="promptFavoritesPanel">
                <div class="promptFavoritesHeader">
                  <div class="promptFavoritesTitle">
                    <i class="el-icon-collection-tag" />
                    <span>提示词库</span>
                  </div>
                  <span class="promptFavoritesCount"
                    >{{ promptFavorites.length }}/{{ maxPromptFavorites }}</span
                  >
                </div>
                <el-input
                  v-if="promptFavorites.length"
                  v-model="promptFavoriteSearch"
                  class="promptFavoritesSearch"
                  size="mini"
                  clearable
                  prefix-icon="el-icon-search"
                  placeholder="搜索提示词"
                />
                <div v-if="promptFavoritesLoading" class="promptFavoritesEmpty">
                  <i class="el-icon-loading" />
                  <span>正在加载...</span>
                </div>
                <div
                  v-else-if="!promptFavorites.length"
                  class="promptFavoritesEmpty"
                >
                  <i class="el-icon-star-off" />
                  <span>暂无收藏提示词</span>
                </div>
                <div
                  v-else-if="!filteredPromptFavorites.length"
                  class="promptFavoritesEmpty"
                >
                  <i class="el-icon-search" />
                  <span>没有匹配的提示词</span>
                </div>
                <div v-else class="promptFavoritesList">
                  <div
                    v-for="favorite in filteredPromptFavorites"
                    :key="favorite"
                    class="promptFavoriteItem"
                    :class="{ 'is-active': favorite === aiInput.trim() }"
                    role="button"
                    tabindex="0"
                    @click="fillPromptFavorite(favorite)"
                    @keydown.enter.prevent="fillPromptFavorite(favorite)"
                    @keydown.space.prevent="fillPromptFavorite(favorite)"
                  >
                    <div class="promptFavoriteItemMain">
                      <i class="promptFavoriteItemIcon el-icon-star-on" />
                      <span class="promptFavoriteText" :title="favorite">{{
                        favorite
                      }}</span>
                    </div>
                    <div class="promptFavoriteItemActions">
                      <el-button
                        class="promptFavoriteUse"
                        type="text"
                        size="mini"
                        icon="el-icon-edit-outline"
                        @click.stop="fillPromptFavorite(favorite)"
                      >
                        填入
                      </el-button>
                      <el-button
                        class="promptFavoriteDelete"
                        type="text"
                        size="mini"
                        icon="el-icon-delete"
                        title="删除收藏"
                        :disabled="promptFavoritesSaving"
                        @click.stop="removePromptFavorite(favorite)"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <el-button
                slot="reference"
                class="promptLibraryTrigger"
                size="mini"
                plain
                icon="el-icon-collection-tag"
              >
                提示词库
                <span class="promptLibraryCount">{{
                  promptFavorites.length
                }}</span>
              </el-button>
            </el-popover>
          </span>
        </div>
        <el-input
          type="textarea"
          :rows="platformAiContext ? 4 : 5"
          :placeholder="
            platformAiContext
              ? '例如：重点覆盖权限、弱网和异常状态流转'
              : $t('ai.createTip')
          "
          :maxlength="platformAiContext ? 2000 : undefined"
          :show-word-limit="Boolean(platformAiContext)"
          v-model="aiInput"
        >
        </el-input>
        <div class="tip warning">
          {{ $t('ai.importantTip') }}
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button size="mini" @click="closeAiCreateDialog">{{
          $t('ai.cancel')
        }}</el-button>
        <el-button size="mini" type="primary" @click="doAiCreate">{{
          $t('ai.confirm')
        }}</el-button>
      </div>
    </el-dialog>
    <!-- ai生成中添加一个透明层，防止期间用户进行操作 -->
    <div
      class="aiCreatingMask"
      :class="{ isDark }"
      ref="aiCreatingMaskRef"
      v-show="aiCreatingMaskVisible"
    >
      <div class="creatingStatus">
        <div class="creatingHeader">
          <div class="creatingIdentity">
            <div class="creatingHeading">
              <strong>AI 正在生成导图</strong>
              <span>{{ generationElapsedText }}</span>
            </div>
          </div>
          <el-button
            class="stopGeneratingButton"
            size="mini"
            :aria-label="$t('ai.stopGenerating')"
            @click="stopCreate"
          >
            <i class="el-icon-close" />
            <span>{{ $t('ai.stopGenerating') }}</span>
          </el-button>
        </div>
        <div
          v-if="platformAiContext"
          class="generationSteps"
          :style="generationStepsGridStyle"
        >
          <span class="stepTrack" :style="generationStepsTrackStyle">
            <span :style="generationTimelineProgressStyle" />
          </span>
          <div
            v-for="(step, index) in generationSteps"
            :key="step.key"
            class="generationStep"
            :class="{
              done: index < generationStageIndex,
              active: index === generationStageIndex
            }"
          >
            <span class="stepMarker">
              <i v-if="index < generationStageIndex" class="el-icon-check" />
            </span>
            <span class="stepLabel">{{ step.label }}</span>
          </div>
        </div>
        <div class="generationActivity">
          <span class="activityDot" />
          <span class="activityText" role="status" aria-live="polite">
            {{ generationStatus || '正在准备生成内容' }}
          </span>
          <!-- <span v-if="generatedNodeCount" class="nodeCount">
            {{ generatedNodeCount }} 个节点
          </span> -->
        </div>
      </div>
    </div>
    <!-- AI续写 -->
    <el-dialog
      class="createDialog"
      :title="$t('ai.aiCreatePart')"
      :visible.sync="createPartDialogVisible"
      width="450px"
      append-to-body
    >
      <div class="inputBox">
        <div class="promptLabel">补充续写要求（可选）</div>
        <el-input
          type="textarea"
          :rows="5"
          maxlength="2000"
          show-word-limit
          placeholder="例如：补充权限不足和重复操作场景；留空则根据当前节点自动续写"
          v-model="aiPartInput"
        >
        </el-input>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button size="mini" @click="closeAiCreatePartDialog">{{
          $t('ai.cancel')
        }}</el-button>
        <el-button size="mini" type="primary" @click="confirmAiCreatePart">{{
          $t('ai.confirm')
        }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import Ai from '@/utils/ai'
import { platformRequest } from '@/api/platformClient'
import { transformMarkdownTo } from 'simple-mind-map/src/parse/markdownTo'
import {
  createUid,
  isUndef,
  checkNodeOuter,
  getStrWithBrFromHtml
} from 'simple-mind-map/src/utils'

const AI_STREAM_RENDER_INTERVAL = 120
const aiMarkerTagMap = {
  模块: '模块',
  场景: '场景',
  测试点: '测试点',
  P0: 'P0',
  P1: 'P1',
  P2: 'P2',
  P3: 'P3',
  前置条件: '前置条件',
  操作步骤: '操作步骤',
  预期结果: '预期结果'
}
const aiTagMarkerPattern = /\[(模块|场景|测试点|P[0-3]|前置条件|操作步骤|预期结果)\]/g
const aiContinuationRoleTransitions = {
  structural: ['structural', 'module', 'scene', 'test_case'],
  module: ['scene'],
  scene: ['test_case'],
  test_case: ['precondition', 'operation'],
  precondition: ['operation'],
  operation: ['expected_result'],
  expected_result: ['operation']
}
const aiSchemaNodeRoles = [
  'module',
  'scene',
  'test_case',
  'precondition',
  'operation',
  'expected_result'
]

const AI_PROMPT_FAVORITES_KEY = 'aiPromptFavorites'
const MAX_PROMPT_FAVORITES = 20
const MAX_PROMPT_LENGTH = 2000

const getAiTagTexts = data => {
  const tags = Array.isArray(data && data.tag) ? data.tag : []
  return tags
    .map(tag =>
      typeof tag === 'string' ? tag : tag && (tag.text || tag.label || tag.name)
    )
    .filter(Boolean)
}

const getAiNodeRole = data => {
  const tagTexts = getAiTagTexts(data)
  if (tagTexts.includes('模块')) return 'module'
  if (tagTexts.includes('场景')) return 'scene'
  if (tagTexts.includes('测试点')) return 'test_case'
  if (tagTexts.includes('前置条件')) return 'precondition'
  if (tagTexts.includes('操作步骤')) return 'operation'
  if (tagTexts.includes('预期结果')) return 'expected_result'
  if (tagTexts.some(tag => /^P[0-3]$/.test(tag || ''))) return 'test_case'
  return 'structural'
}

const isAiMediaNode = node => Boolean(node?.data?.image || node?.data?.video)
const getAiContentChildren = node =>
  (Array.isArray(node?.children) ? node.children : []).filter(
    child => !isAiMediaNode(child)
  )

const normalizeAiPreconditionText = (...values) =>
  [
    ...new Set(
      values
        .flatMap(value =>
          String(value || '')
            .replace(/<br\s*\/?>/gi, '\n')
            .split(/\r?\n|[；;]+/)
        )
        .map(text => text.trim())
        .filter(Boolean)
    )
  ].join('\n')

const mergeNestedAiPreconditions = node => {
  if (!node) return node
  node.children = (Array.isArray(node.children) ? node.children : []).map(
    mergeNestedAiPreconditions
  )
  if (getAiNodeRole(node.data) !== 'precondition') return node

  node.data = {
    ...node.data,
    text: normalizeAiPreconditionText(node.data?.text)
  }

  let contentChildren = getAiContentChildren(node)
  while (
    contentChildren.length === 1 &&
    getAiNodeRole(contentChildren[0].data) === 'precondition'
  ) {
    const nested = contentChildren[0]
    node.data = {
      ...node.data,
      text: normalizeAiPreconditionText(node.data?.text, nested.data?.text)
    }
    const mediaChildren = (node.children || []).filter(isAiMediaNode)
    node.children = [...mediaChildren, ...(nested.children || [])]
    contentChildren = getAiContentChildren(node)
  }
  return node
}

const getAiContinuationAllowedRoles = node => {
  const role = getAiNodeRole({ tag: node?.getData('tag') || [] })
  if (role !== 'structural') {
    if (role === 'test_case') {
      const childRoles = (node.children || []).map(child =>
        getAiNodeRole({ tag: child?.getData('tag') || [] })
      )
      if (childRoles.includes('precondition')) return []
      if (childRoles.includes('operation')) return ['operation']
    }
    return aiContinuationRoleTransitions[role] || []
  }
  if (!node?.parent) {
    const children = node.children || []
    const hasDocumentContainers =
      children.length > 0 &&
      children.every(
        child =>
          getAiNodeRole({ tag: child?.getData('tag') || [] }) ===
            'structural' &&
          (child.children || []).some(
            grandchild =>
              getAiNodeRole({ tag: grandchild?.getData('tag') || [] }) ===
              'module'
          )
      )
    return hasDocumentContainers ? [] : ['module']
  }
  const childRoles = (node.children || []).map(child =>
    getAiNodeRole({ tag: child?.getData('tag') || [] })
  )
  if (childRoles.includes('module')) return ['module']
  if (childRoles.includes('scene')) return ['scene']
  if (childRoles.includes('test_case')) return ['test_case']
  return ['structural', 'test_case']
}

const nodeUsesAiSchemaTag = node => {
  if (!node || typeof node.getData !== 'function') return false
  return aiSchemaNodeRoles.includes(
    getAiNodeRole({ tag: node.getData('tag') || [] })
  )
}

const continuationBranchUsesSchemaTags = node => {
  let current = node
  while (current) {
    if (nodeUsesAiSchemaTag(current)) return true
    current = current.parent
  }

  const walk = currentNode => {
    if (!currentNode) return false
    if (nodeUsesAiSchemaTag(currentNode)) return true
    return (currentNode.children || []).some(child => walk(child))
  }
  return walk(node)
}

export default {
  props: {
    mindMap: {
      type: Object
    }
  },
  data() {
    return {
      aiInstance: null,
      isAiCreating: false,
      aiCreatingContent: '',
      aiCreatingImages: [],

      isLoopRendering: false,
      aiRenderTimer: null,
      aiRenderEndHandler: null,
      uidMap: {},
      latestUid: '',

      clientTipDialogVisible: false,
      createDialogVisible: false,
      aiInput: '',
      promptFavorites: [],
      promptFavoriteSearch: '',
      promptFavoritesVisible: false,
      promptFavoritesLoading: false,
      promptFavoritesSaving: false,
      promptFavoritesLoaded: false,
      aiCreatingMaskVisible: false,
      platformAiContext: null,
      generationMode: 'quality',
      selectedDocumentIds: [],
      documentNodes: [],
      documentCount: 0,
      generationStatus: '',
      generationStage: 'reading',
      generationElapsedSeconds: 0,
      generationTimer: null,
      generationFailed: false,
      generationStopped: false,

      mindMapDataCache: '',
      platformAiOriginalData: null,
      platformAiValidatedResult: null,
      platformAiRequestId: 0,
      generationReportVisible: false,
      generationReportSummary: '',
      generationReportIssues: [],
      generationReportTruncated: false,
      beingAiCreateNodeUid: '',
      beingAiCreateNodeRole: '',
      beingAiCreateAllowedChildRoles: [],
      beingAiCreateUsesSchemaTags: false,

      createPartDialogVisible: false,
      aiPartInput: '',
      beingCreatePartNode: null
    }
  },
  created() {
    this.$bus.$on('ai_create_all', this.aiCrateAll)
    this.$bus.$on('ai_create_part', this.showAiCreatePartDialog)
    this.$bus.$on('ai_chat', this.aiChat)
    this.$bus.$on('ai_chat_stop', this.aiChatStop)
  },
  mounted() {
    document.body.appendChild(this.$refs.aiCreatingMaskRef)
  },
  beforeDestroy() {
    this.$bus.$off('ai_create_all', this.aiCrateAll)
    this.$bus.$off('ai_create_part', this.showAiCreatePartDialog)
    this.$bus.$off('ai_chat', this.aiChat)
    this.$bus.$off('ai_chat_stop', this.aiChatStop)
    this.platformAiRequestId += 1
    this.aiInstance?.stop?.()
    this.stopGenerationTimer()
    this.stopAiRenderTimer()
    this.unbindAiRenderEnd()
  },
  computed: {
    isDark() {
      return this.$store.state.localConfig.isDark
    },
    allDocumentsSelected() {
      return (
        this.documentCount > 0 &&
        this.selectedDocumentIds.length === this.documentCount
      )
    },
    documentSelectionIndeterminate() {
      const count = this.selectedDocumentIds.length
      return count > 0 && count < this.documentCount
    },
    generationSteps() {
      return [
        { key: 'reading', label: '读取需求' },
        { key: 'organizing', label: '整理上下文' },
        { key: 'generating', label: '生成节点' }
      ]
    },
    generationStageIndex() {
      const index = this.generationSteps.findIndex(
        step => step.key === this.generationStage
      )
      return index === -1 ? 0 : index
    },
    maxPromptFavorites() {
      return MAX_PROMPT_FAVORITES
    },
    isCurrentPromptFavorite() {
      const prompt = this.aiInput.trim()
      return Boolean(prompt && this.promptFavorites.includes(prompt))
    },
    filteredPromptFavorites() {
      const query = this.promptFavoriteSearch.trim().toLowerCase()
      if (!query) return this.promptFavorites
      return this.promptFavorites.filter(prompt =>
        prompt.toLowerCase().includes(query)
      )
    },
    generationTimelineProgressStyle() {
      const maxIndex = Math.max(this.generationSteps.length - 1, 1)
      return {
        width: `${(this.generationStageIndex / maxIndex) * 100}%`
      }
    },
    generationStepsGridStyle() {
      return {
        gridTemplateColumns: `repeat(${this.generationSteps.length}, minmax(0, 1fr))`
      }
    },
    generationStepsTrackStyle() {
      const inset = `${100 / (2 * Math.max(this.generationSteps.length, 1))}%`
      return {
        left: inset,
        right: inset
      }
    },
    generationElapsedText() {
      const seconds = this.generationElapsedSeconds
      if (seconds < 1) return '刚刚开始'
      if (seconds < 60) return `已用时 ${seconds} 秒`
      const minutes = Math.floor(seconds / 60)
      const restSeconds = seconds % 60
      return `已用时 ${minutes} 分 ${restSeconds} 秒`
    },
    generatedNodeCount() {
      if (!this.aiCreatingContent) return 0
      return this.aiCreatingContent
        .split('\n')
        .filter(line => /^\s*(?:#\s+|-\s+)/.test(line)).length
    }
  },
  watch: {
    promptFavoritesVisible(visible) {
      if (!visible) this.promptFavoriteSearch = ''
    }
  },
  methods: {
    // 客户端连接检测
    async testConnect() {
      try {
        await platformRequest('/api/ai/test')
        this.$message.success(this.$t('ai.connectSuccessful'))
        this.clientTipDialogVisible = false
        this.createDialogVisible = true
      } catch (error) {
        console.log(error)
        this.$message.error(this.$t('ai.connectFailed'))
      }
    },

    normalizePromptFavorites(values) {
      if (!Array.isArray(values)) return []
      return [
        ...new Set(
          values
            .map(value =>
              String(value || '')
                .trim()
                .slice(0, MAX_PROMPT_LENGTH)
            )
            .filter(Boolean)
        )
      ].slice(0, MAX_PROMPT_FAVORITES)
    },

    async loadPromptFavorites() {
      if (this.promptFavoritesLoaded || this.promptFavoritesLoading) return
      this.promptFavoritesLoading = true
      try {
        const response = await platformRequest('/api/mindmap/preference')
        this.promptFavorites = this.normalizePromptFavorites(
          response?.data?.[AI_PROMPT_FAVORITES_KEY]
        )
        this.promptFavoritesLoaded = true
      } catch (error) {
        console.warn('加载提示词收藏失败:', error)
      } finally {
        this.promptFavoritesLoading = false
      }
    },

    async persistPromptFavorites(values) {
      if (this.promptFavoritesSaving) return false
      const next = this.normalizePromptFavorites(values)
      this.promptFavoritesSaving = true
      try {
        const response = await platformRequest('/api/mindmap/preference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            settings: { [AI_PROMPT_FAVORITES_KEY]: next }
          })
        })
        this.promptFavorites = this.normalizePromptFavorites(
          response?.data?.[AI_PROMPT_FAVORITES_KEY] || next
        )
        this.promptFavoritesLoaded = true
        return true
      } catch (error) {
        this.$message.error('提示词收藏保存失败')
        return false
      } finally {
        this.promptFavoritesSaving = false
      }
    },

    async togglePromptFavorite() {
      const prompt = this.aiInput.trim().slice(0, MAX_PROMPT_LENGTH)
      if (!prompt) return
      if (this.isCurrentPromptFavorite) {
        const saved = await this.persistPromptFavorites(
          this.promptFavorites.filter(item => item !== prompt)
        )
        if (saved) this.$message.success('已取消收藏')
        return
      }
      if (this.promptFavorites.length >= MAX_PROMPT_FAVORITES) {
        this.$message.warning(`最多收藏 ${MAX_PROMPT_FAVORITES} 条提示词`)
        return
      }
      const saved = await this.persistPromptFavorites([
        prompt,
        ...this.promptFavorites
      ])
      if (saved) this.$message.success('提示词已收藏')
    },

    async removePromptFavorite(prompt) {
      const saved = await this.persistPromptFavorites(
        this.promptFavorites.filter(item => item !== prompt)
      )
      if (saved) this.$message.success('已删除收藏')
    },

    fillPromptFavorite(prompt) {
      this.aiInput = String(prompt || '').slice(0, MAX_PROMPT_LENGTH)
      this.promptFavoriteSearch = ''
      this.promptFavoritesVisible = false
      this.$message.success('已回填提示词')
    },

    // 检测ai是否可用
    async aiTest() {
      let isConnect = false
      try {
        await platformRequest('/api/ai/test')
        isConnect = true
      } catch (error) {
        console.log(error)
        this.clientTipDialogVisible = true
      }
      if (!isConnect) {
        throw new Error(this.$t('ai.connectFailed'))
      }
    },

    // AI生成整体
    async aiCrateAll() {
      const getContext = window.takeOverApp && window.parent.getAiMindmapContext
      if (typeof getContext === 'function') {
        try {
          const context = await getContext()
          if (!context || !context.canGenerate) {
            this.$message.warning('当前状态下不可使用 AI 覆盖生成导图')
            return
          }
          this.platformAiContext = context
          this.generationMode = 'quality'
          const linkedDocuments = Array.isArray(context.documents)
            ? context.documents.filter(item => item.isLinked !== false)
            : []
          this.documentNodes = linkedDocuments.map(item => ({
            key: `linked-document-${item.id}`,
            type: 'item',
            item
          }))
          this.documentCount = linkedDocuments.length
          const linkedDocumentIds = linkedDocuments.map(item => item.id)
          this.selectedDocumentIds = [...new Set(linkedDocumentIds)]
          this.loadPromptFavorites()
          this.createDialogVisible = true
          return
        } catch (error) {
          console.log(error)
          this.$message.error('获取导图关联文档失败')
          return
        }
      }
      this.platformAiContext = null
      try {
        await this.aiTest()
        this.createDialogVisible = true
      } catch (error) {
        console.log(error)
      }
    },

    // 关闭ai内容输入弹窗
    closeAiCreateDialog() {
      this.createDialogVisible = false
      this.aiInput = ''
      this.promptFavoriteSearch = ''
      this.promptFavoritesVisible = false
    },

    async toggleAllDocuments(checked) {
      if (!checked) {
        this.selectedDocumentIds = []
        return
      }
      const linkedDocuments =
        (this.platformAiContext && this.platformAiContext.documents) || []
      this.selectedDocumentIds = [
        ...new Set(
          linkedDocuments
            .filter(item => item.isLinked !== false)
            .map(item => item.id)
        )
      ]
    },

    // 确认生成
    doAiCreate() {
      const aiInputText = this.aiInput.trim()
      if (!aiInputText && this.selectedDocumentIds.length === 0) {
        this.$message.warning(this.$t('ai.noInputTip'))
        return
      }
      if (this.platformAiContext) {
        this.doPlatformAiCreate(aiInputText)
        return
      }
      this.closeAiCreateDialog()
      this.startGenerationProgress('generating', '正在生成导图结构与测试节点')
      this.generationFailed = false
      this.generationStopped = false
      this.aiCreatingMaskVisible = true
      this.aiCreatingImages = []
      // 发起请求
      this.isAiCreating = true
      this.aiInstance = new Ai()
      this.beginAiRenderPreview()
      this.mindMap.renderer.setRootNodeCenter()
      this.renderAiPreviewData(this.createAiInitialTree())
      this.aiInstance.request(
        {
          messages: [
            {
              role: 'user',
              content: `${this.$t(
                'ai.aiCreateMsgPrefix'
              )}${aiInputText}${this.$t('ai.aiCreateMsgPostfix')}`
            }
          ]
        },
        content => {
          if (content) {
            const arr = content.split(/\n+/)
            this.aiCreatingContent = arr.splice(0, arr.length - 1).join('\n')
          }
          this.loopRenderOnAiCreating()
        },
        content => {
          this.aiCreatingContent = content
          this.resetOnAiCreatingStop()
          this.loopRenderOnAiCreating(true)
        },
        () => {
          this.isAiCreating = false
          this.commitCurrentAiGeneration()
          this.resetOnAiCreatingStop()
          this.resetOnRenderEnd()
          this.$message.error(this.$t('ai.generationFailed'))
        }
      )
    },

    doPlatformAiCreate(aiInputText) {
      const generate = window.parent.generateMindmapWithAi
      if (typeof generate !== 'function') {
        this.$message.error('平台 AI 生成服务不可用')
        return
      }
      const payload = {
        mindmap_id: this.platformAiContext.mindmapId,
        generation_mode: this.generationMode,
        prompt: aiInputText || null,
        document_ids: [...this.selectedDocumentIds]
      }
      this.closeAiCreateDialog()
      this.startGenerationProgress('reading', '正在读取已选择的参考文档')
      this.generationFailed = false
      this.generationStopped = false
      this.aiCreatingContent = ''
      this.aiCreatingImages = []
      this.beginAiRenderPreview()
      this.aiCreatingMaskVisible = true
      this.isAiCreating = true
      this.mindMap.renderer.setRootNodeCenter()
      this.startPlatformGeneration(generate, payload, false)
    },

    platformGenerationCallbacks(isPartGeneration) {
      const requestId = ++this.platformAiRequestId
      const active = () =>
        requestId === this.platformAiRequestId && this.isAiCreating
      return {
        onStatus: data => {
          if (active()) this.updateGenerationProgress(data)
        },
        onPreview: data => {
          if (active()) this.previewPlatformAiGeneration(data, isPartGeneration)
        },
        onError: data => {
          if (active()) this.failPlatformAiGeneration(data)
        },
        onDone: data => {
          if (active())
            this.completePlatformAiGeneration(data, isPartGeneration)
        }
      }
    },

    startPlatformGeneration(request, payload, isPartGeneration) {
      const callbacks = this.platformGenerationCallbacks(isPartGeneration)
      try {
        const stream = request(payload, callbacks)
        if (this.isAiCreating) {
          this.aiInstance = { stop: () => stream?.abort?.() }
        } else {
          stream?.abort?.()
        }
      } catch (error) {
        callbacks.onError({ message: error.message || '生成请求启动失败' })
      }
    },

    platformAiResultTree(data, isPartGeneration, complete = false) {
      if (
        !data.validation?.valid ||
        !data.root?.data ||
        !data.root.children?.length
      ) {
        throw new Error('生成服务未返回通过校验的完整用例')
      }
      const root = JSON.parse(JSON.stringify(data.root))
      this.addUid(root)
      return isPartGeneration
        ? this.addToTargetNode(root.children)
        : this.collapseCompletedModules(root, complete)
    },

    previewPlatformAiGeneration(data, isPartGeneration) {
      const result = this.platformAiResultTree(data, isPartGeneration)
      this.renderAiPreviewData(result)
      this.platformAiValidatedResult = JSON.parse(JSON.stringify(data))
      this.markGenerationOutputStarted()
      this.generationStatus = `已生成 ${data.validation.case_path_count ||
        0} 条通过校验的用例`
    },

    showPlatformGenerationReport(validation = {}, message = '') {
      const count = validation.case_path_count || 0
      this.generationReportSummary =
        message ||
        (count
          ? `已采用 ${count} 条有效用例，部分内容未完成。`
          : '没有可采用的完整用例，已保留原导图。')
      this.generationReportIssues = validation.issues || []
      this.generationReportTruncated = Boolean(validation.issues_truncated)
      this.generationReportVisible = true
    },

    finishPlatformAiGeneration() {
      this.platformAiRequestId += 1
      this.resetOnAiCreatingStop()
      this.resetAiCreatePartDialog()
      this.resetOnRenderEnd()
    },

    failPlatformAiGeneration(data = {}) {
      if (!this.isAiCreating) return
      this.generationFailed = true
      this.platformAiRequestId += 1
      this.aiInstance?.stop?.()
      const last = this.platformAiValidatedResult
      const original = this.platformAiOriginalData
      let message = data.message || '生成未完整结束'
      let validation = data.validation || last?.validation || {}
      try {
        if (last) {
          const isPartGeneration = Boolean(this.mindMapDataCache)
          this.commitAiRenderData(
            this.platformAiResultTree(last, isPartGeneration, true),
            !isPartGeneration
          )
          message += `；已保留 ${last.validation.case_path_count ||
            0} 条有效用例`
        } else {
          if (original) this.renderAiPreviewData(original)
          message += '；已保留原导图'
        }
      } catch (error) {
        if (original) this.renderAiPreviewData(original)
        message = `${error.message || '生成结果提交失败'}；已保留原导图`
        validation = { ...validation, case_path_count: 0 }
      } finally {
        this.finishPlatformAiGeneration()
      }
      this.showPlatformGenerationReport(validation, message)
    },

    completePlatformAiGeneration(data = {}, isPartGeneration = false) {
      if (!this.isAiCreating) return
      if (!data.success) {
        this.failPlatformAiGeneration({
          message: '生成未通过校验',
          validation: data.validation
        })
        return
      }
      const result = this.platformAiResultTree(data, isPartGeneration, true)
      this.stopAiRenderTimer()
      this.unbindAiRenderEnd()
      this.commitAiRenderData(result, !isPartGeneration)
      this.finishPlatformAiGeneration()
      if (data.partial || data.validation.partial)
        this.showPlatformGenerationReport(data.validation)
    },

    startGenerationProgress(stage, status) {
      this.stopGenerationTimer()
      this.generationStage = stage
      this.generationStatus = status
      this.generationElapsedSeconds = 0
      const startedAt = Date.now()
      this.generationTimer = window.setInterval(() => {
        this.generationElapsedSeconds = Math.floor(
          (Date.now() - startedAt) / 1000
        )
      }, 1000)
    },

    updateGenerationProgress(data = {}) {
      const nextStage = data.stage
      const currentStageIndex = this.generationSteps.findIndex(
        step => step.key === this.generationStage
      )
      const nextStageIndex = this.generationSteps.findIndex(
        step => step.key === nextStage
      )
      if (nextStageIndex >= 0 && nextStageIndex < currentStageIndex) return
      if (nextStageIndex >= 0) this.generationStage = nextStage
      if (data.message) this.generationStatus = data.message
    },

    markGenerationOutputStarted() {
      if (this.generationStage === 'generating') return
      this.updateGenerationProgress({
        stage: 'generating',
        message: '正在输出导图节点'
      })
    },

    stopGenerationTimer() {
      if (this.generationTimer) {
        window.clearInterval(this.generationTimer)
        this.generationTimer = null
      }
    },

    stopAiRenderTimer() {
      if (!this.aiRenderTimer) return
      window.clearTimeout(this.aiRenderTimer)
      this.aiRenderTimer = null
    },

    beginAiRenderPreview() {
      this.platformAiValidatedResult = null
      this.platformAiOriginalData = this.platformAiContext
        ? JSON.parse(JSON.stringify(this.mindMap.getData()))
        : null
      const addHistory = this.mindMap?.command?.addHistory
      if (addHistory && typeof addHistory.flush === 'function') {
        addHistory.flush()
      }
      this.mindMap?.incrementalSync?.flushLocalChanges?.()
    },

    createAiInitialTree() {
      const contextMindmapName = String(
        this.platformAiContext?.mindmapName || ''
      ).trim()
      const currentRootText = getStrWithBrFromHtml(
        this.mindMap?.getData?.()?.data?.text || ''
      ).trim()
      const mindmapName = contextMindmapName || currentRootText || '思维导图'
      return {
        data: { text: mindmapName, expand: true, uid: createUid() },
        children: []
      }
    },

    renderAiPreviewData(data) {
      if (!data || !this.mindMap?.renderer) return
      this.mindMap.renderer.setData(data)
      this.mindMap.render()
    },

    commitAiRenderData(data, replace = false) {
      this.unbindAiRenderEnd()
      if (replace) {
        // 完整生成结束时重建一次节点缓存，效果等同刷新后的干净运行时。
        this.mindMap.setData(data)
      } else {
        this.mindMap.updateData(data)
      }
      const addHistory = this.mindMap?.command?.addHistory
      if (addHistory && typeof addHistory.flush === 'function') {
        addHistory.flush()
      }
      this.mindMap?.incrementalSync?.flushLocalChanges?.()
    },

    getCurrentAiCommitData(isPartGeneration) {
      if (this.aiCreatingContent.trim()) {
        if (isPartGeneration) {
          const partData = this.parseAiCreatingTree()
          if (partData) {
            const validation = this.validateContinuationChildren(
              partData.children || []
            )
            if (validation.children.length) {
              partData.children = validation.children
              this.addUid(partData)
              return this.addToTargetNode(partData.children)
            }
          }
        } else {
          const treeData = this.parseAiCreatingTree()
          if (treeData) {
            this.collapseCompletedModules(treeData)
            this.addUid(treeData)
            return treeData
          }
        }
      }
      return this.mindMap.getData()
    },

    commitCurrentAiGeneration() {
      const isPartGeneration = Boolean(this.mindMapDataCache)
      const data = this.getCurrentAiCommitData(isPartGeneration)
      if (!data) return false
      this.commitAiRenderData(data, !isPartGeneration)
      return true
    },

    bindAiRenderEnd(handler) {
      this.unbindAiRenderEnd()
      this.aiRenderEndHandler = handler
      this.mindMap.on('node_tree_render_end', handler)
    },

    unbindAiRenderEnd() {
      if (!this.aiRenderEndHandler || !this.mindMap) return
      this.mindMap.off('node_tree_render_end', this.aiRenderEndHandler)
      this.aiRenderEndHandler = null
    },

    scheduleNextAiRender(type) {
      this.stopAiRenderTimer()
      this.aiRenderTimer = window.setTimeout(() => {
        this.aiRenderTimer = null
        this.isLoopRendering = false
        if (type === 'part') {
          this.loopRenderOnAiCreatingPart()
        } else {
          this.loopRenderOnAiCreating()
        }
      }, AI_STREAM_RENDER_INTERVAL)
    },

    // AI请求完成或出错后需要复位的数据
    resetOnAiCreatingStop() {
      this.stopGenerationTimer()
      this.aiCreatingMaskVisible = false
      this.isAiCreating = false
      this.aiInstance = null
      this.generationStatus = ''
      this.generationStage = 'reading'
      this.generationElapsedSeconds = 0
    },

    // 渲染结束后需要复位的数据
    resetOnRenderEnd() {
      this.stopAiRenderTimer()
      this.unbindAiRenderEnd()
      this.isLoopRendering = false
      this.uidMap = {}
      this.aiCreatingContent = ''
      this.aiCreatingImages = []
      this.mindMapDataCache = ''
      this.platformAiOriginalData = null
      this.platformAiValidatedResult = null
      this.beingAiCreateNodeUid = ''
      this.beingAiCreateNodeRole = ''
      this.beingAiCreateAllowedChildRoles = []
      this.beingAiCreateUsesSchemaTags = false
    },

    // 停止生成
    stopCreate() {
      if (this.platformAiContext) {
        this.generationStopped = true
        this.failPlatformAiGeneration({
          message: '已停止生成，未完成的内容未采用'
        })
        return
      }
      this.generationStopped = true
      this.generationFailed = true
      if (this.aiInstance) {
        this.aiInstance.stop()
      }
      this.isAiCreating = false
      this.commitCurrentAiGeneration()
      this.resetAiCreatePartDialog()
      this.resetOnAiCreatingStop()
      this.resetOnRenderEnd()
      this.$message.success('AI 已停止，当前生成内容已保存')
    },

    findAiImageTarget(root, image) {
      const normalize = value =>
        String(value || '')
          .replace(/\s+/g, '')
          .trim()
      const targetTitle = normalize(image.document_title)
      const headingPath = String(image.heading_path || '')
        .split('>')
        .map(item => normalize(item))
        .filter(Boolean)
      const findExact = (node, text) => {
        if (!node) return null
        if (normalize(node.data?.text) === text) return node
        for (const child of node.children || []) {
          const found = findExact(child, text)
          if (found) return found
        }
        return null
      }

      let target = targetTitle ? findExact(root, targetTitle) : root
      target = target || root
      headingPath.forEach(heading => {
        const found = findExact(target, heading)
        if (found) target = found
      })
      return target
    },

    attachAiCreatingImages(tree) {
      const images = Array.isArray(this.aiCreatingImages)
        ? this.aiCreatingImages
        : []
      if (!tree || !images.length) return tree
      images.forEach((image, index) => {
        const url = String(image?.url || '').trim()
        if (!url) return
        const target = this.findAiImageTarget(tree, image)
        if (!target) return
        if ((target.children || []).some(child => child.data?.image === url))
          return
        if (!Array.isArray(target.children)) target.children = []
        target.children.push({
          data: {
            text: image.alt || `图片 ${index + 1}`,
            image: url,
            imageTitle: image.alt || image.document_title || '',
            imageSize: {
              width: Number(image.width) > 0 ? Number(image.width) : 200,
              height: Number(image.height) > 0 ? Number(image.height) : 100,
              custom: false
            },
            expand: true
          },
          children: []
        })
      })
      return tree
    },

    getAiTaggedNodes(tree, tagText) {
      const result = []
      const walk = node => {
        if (!node || !node.data) return
        const tagTexts = (Array.isArray(node.data.tag) ? node.data.tag : [])
          .map(tag =>
            typeof tag === 'string'
              ? tag
              : tag && (tag.text || tag.label || tag.name)
          )
          .filter(Boolean)
        if (tagTexts.includes(tagText)) result.push(node)
        const children = Array.isArray(node.children) ? node.children : []
        children.forEach(walk)
      }
      walk(tree)
      return result
    },

    collapseCompletedModules(tree, includeCurrent = false) {
      const modules = this.getAiTaggedNodes(tree, '模块')
      const completedCount = includeCurrent
        ? modules.length
        : Math.max(modules.length - 1, 0)
      for (let index = 0; index < completedCount; index += 1) {
        const moduleNode = modules[index]
        if (!moduleNode || !moduleNode.data || !moduleNode.children?.length)
          continue
        moduleNode.data = {
          ...moduleNode.data,
          expand: false
        }
      }
      return tree
    },

    syncRenderedAiModuleExpandState(tree) {
      if (!this.mindMap || !this.mindMap.renderer) return
      this.getAiTaggedNodes(tree, '模块').forEach(moduleNode => {
        if (moduleNode.data?.expand !== false || !moduleNode.data.uid) return
        const renderedNode = this.mindMap.renderer.findNodeByUid(
          moduleNode.data.uid
        )
        if (renderedNode) {
          this.mindMap.renderer.setNodeData(renderedNode, { expand: false })
        }
      })
    },

    // 轮询进行渲染
    parseAiCreatingTree() {
      let content = this.aiCreatingContent
      if (this.isAiCreating && !content.endsWith('\n')) {
        content = content.slice(0, content.lastIndexOf('\n') + 1)
      }
      if (!content.trim()) return null
      try {
        const normalize = node => {
          if (!node || !node.data) return null
          const markerTags = []
          const text = String(node.data.text || '')
            .replace(aiTagMarkerPattern, (match, marker) => {
              const tag = aiMarkerTagMap[marker]
              if (tag && !markerTags.includes(tag)) markerTags.push(tag)
              return ''
            })
            .replace(/[^\S\r\n]{2,}/g, ' ')
            .trim()
          if (!text) return null
          const data = { ...node.data, text }
          if (markerTags.length) data.tag = markerTags.slice(0, 5)
          return {
            ...node,
            data,
            children: (Array.isArray(node.children) ? node.children : [])
              .map(child => normalize(child))
              .filter(Boolean)
          }
        }
        const tree = normalize(transformMarkdownTo(content))
        return this.attachAiCreatingImages(mergeNestedAiPreconditions(tree))
      } catch (error) {
        return null
      }
    },

    loopRenderOnAiCreating(showInvalidError = false) {
      if (!this.aiCreatingContent.trim() || this.isLoopRendering) return
      const treeData = this.parseAiCreatingTree()
      if (!treeData) {
        if (showInvalidError) {
          this.commitCurrentAiGeneration()
          this.resetOnRenderEnd()
          this.$message.warning('AI 返回内容未完整结束，已保留当前生成结果')
        }
        return
      }
      this.collapseCompletedModules(treeData, !this.isAiCreating)
      this.isLoopRendering = true
      this.addUid(treeData)
      this.syncRenderedAiModuleExpandState(treeData)
      const lastTreeData = JSON.stringify(treeData)

      // 在当前渲染完成时再进行下一次渲染
      const onRenderEnd = () => {
        // 处理超出画布的节点
        this.checkNodeOuter()

        // 如果生成结束数据渲染完毕，那么解绑事件
        if (!this.isAiCreating && !this.aiCreatingContent) {
          this.unbindAiRenderEnd()
          this.latestUid = ''
          return
        }

        const treeData = this.parseAiCreatingTree()
        if (!treeData) {
          this.unbindAiRenderEnd()
          this.isLoopRendering = false
          if (!this.isAiCreating) {
            this.commitCurrentAiGeneration()
            this.resetOnRenderEnd()
            this.$message.warning('AI 返回内容未完整结束，已保留当前生成结果')
          }
          return
        }
        this.collapseCompletedModules(treeData, !this.isAiCreating)
        this.addUid(treeData)
        this.syncRenderedAiModuleExpandState(treeData)
        // 正在生成中
        if (this.isAiCreating) {
          // 如果和上次数据一样则不触发重新渲染
          const curTreeData = JSON.stringify(treeData)
          if (curTreeData === lastTreeData) {
            this.unbindAiRenderEnd()
            this.isLoopRendering = false
            return
          }
          this.unbindAiRenderEnd()
          this.scheduleNextAiRender('full')
          return
        } else {
          // 流式阶段仅做预览，完成后一次性写入撤销历史和协同增量。
          this.commitAiRenderData(treeData, true)
          this.resetOnRenderEnd()
          this.$message.success(this.$t('ai.aiGenerationSuccess'))
        }
      }
      this.bindAiRenderEnd(onRenderEnd)
      this.renderAiPreviewData(treeData)
    },

    // 处理超出画布的节点
    checkNodeOuter() {
      if (this.latestUid) {
        const latestNode = this.mindMap.renderer.findNodeByUid(this.latestUid)
        if (latestNode) {
          const { isOuter, offsetLeft, offsetTop } = checkNodeOuter(
            this.mindMap,
            latestNode,
            100,
            100
          )
          if (isOuter) {
            this.mindMap.view.translateXY(offsetLeft, offsetTop)
          }
        }
      }
    },

    // 给AI生成的数据添加uid
    addUid(data) {
      if (!data) return
      const checkRepeatUidMap = {}
      const walk = (node, pUid = '') => {
        if (!node) return
        if (!node.data) {
          node.data = {}
        }
        if (isUndef(node.data.uid)) {
          // 根据pUid+文本内容来复用上一次生成数据的uid
          const key = pUid + '-' + node.data.text
          node.data.uid = this.uidMap[key] || createUid()
          // 当前uid和之前的重复，那么重新生成一个。这种情况很少，但是以防万一
          if (checkRepeatUidMap[node.data.uid]) {
            node.data.uid = createUid()
          }
          this.latestUid = this.uidMap[key] = node.data.uid
          checkRepeatUidMap[node.data.uid] = true
        }
        if (node.children && node.children.length > 0) {
          node.children.forEach(child => {
            walk(child, node.data.uid)
          })
        }
      }
      walk(data)
    },

    // 获取从当前节点到根节点的路径链
    getNodePathToRoot(node) {
      const path = []
      let currentNode = node
      while (currentNode) {
        path.unshift({
          text: getStrWithBrFromHtml(currentNode.getData('text')),
          note: currentNode.getData('note') || '',
          tag: currentNode.getData('tag') || []
        })
        currentNode = currentNode.parent
      }
      return path
    },

    // 将路径链格式化为可读字符串
    formatNodePath(path) {
      return path
        .map((item, index) => {
          let nodeInfo = `${'  '.repeat(index)}${index === 0 ? '' : '└─ '}${
            item.text
          }`
          if (item.note) {
            nodeInfo += ` (备注: ${item.note})`
          }
          if (item.tag && item.tag.length > 0) {
            const tags = Array.isArray(item.tag)
              ? item.tag
                  .map(t => (typeof t === 'string' ? t : t.text))
                  .join(', ')
              : item.tag
            nodeInfo += ` [标签: ${tags}]`
          }
          return nodeInfo
        })
        .join('\n')
    },

    // 显示AI续写弹窗
    async showAiCreatePartDialog(node) {
      this.beingCreatePartNode = node
      this.aiPartInput = ''
      if (
        getAiNodeRole({ tag: node?.getData('tag') || [] }) === 'expected_result'
      ) {
        this.$message.warning(
          '预期结果是叶子节点，请选择所属操作补充结果，或选择所属用例补充后续操作'
        )
        this.resetAiCreatePartDialog()
        return
      }
      const getContext = window.takeOverApp && window.parent.getAiMindmapContext
      if (typeof getContext === 'function') {
        try {
          const context = await getContext()
          if (!context || !context.canGenerate) {
            this.$message.warning('当前状态下不可使用 AI 续写导图')
            this.resetAiCreatePartDialog()
            return
          }
          this.platformAiContext = context
        } catch (error) {
          console.log(error)
          this.$message.error('获取导图上下文失败')
          this.resetAiCreatePartDialog()
          return
        }
      } else {
        this.platformAiContext = null
      }
      this.createPartDialogVisible = true
    },

    // 关闭AI续写弹窗
    closeAiCreatePartDialog() {
      this.createPartDialogVisible = false
    },

    // 复位AI续写弹窗数据
    resetAiCreatePartDialog() {
      this.beingCreatePartNode = null
      this.aiPartInput = ''
    },

    // 确认AI续写
    confirmAiCreatePart() {
      this.closeAiCreatePartDialog()
      this.aiCreatePart()
    },

    // AI生成部分
    async aiCreatePart() {
      try {
        if (!this.beingCreatePartNode) {
          return
        }
        if (this.platformAiContext) {
          this.doPlatformAiContinue()
          return
        }
        await this.aiTest()
        this.beingAiCreateNodeUid = this.beingCreatePartNode.getData('uid')
        this.beingAiCreateNodeRole = getAiNodeRole({
          tag: this.beingCreatePartNode.getData('tag') || []
        })
        this.beingAiCreateAllowedChildRoles = getAiContinuationAllowedRoles(
          this.beingCreatePartNode
        )
        this.beingAiCreateUsesSchemaTags = continuationBranchUsesSchemaTags(
          this.beingCreatePartNode
        )
        this.beginAiRenderPreview()
        const currentMindMapData = this.mindMap.getData()
        this.mindMapDataCache = JSON.stringify(currentMindMapData)
        this.generationFailed = false
        this.generationStopped = false
        this.aiCreatingMaskVisible = true
        // 发起请求
        this.isAiCreating = true
        this.aiInstance = new Ai()
        this.aiInstance.request(
          {
            messages: [
              {
                role: 'user',
                content: `${this.$t(
                  'ai.aiCreatePartMsgPrefix'
                )}${this.formatNodePath(
                  this.getNodePathToRoot(this.beingCreatePartNode)
                )}${this.$t('ai.aiCreatePartMsgCenter')}${getStrWithBrFromHtml(
                  this.beingCreatePartNode.getData('text')
                )}${this.$t(
                  'ai.aiCreatePartMsgPostfix'
                )}。用户补充要求：${this.aiPartInput.trim() || '无'}${this.$t(
                  'ai.aiCreatePartMsgHelp'
                )}`
              }
            ]
          },
          content => {
            if (content) {
              const arr = content.split(/\n+/)
              this.aiCreatingContent = arr.splice(0, arr.length - 1).join('\n')
            }

            this.loopRenderOnAiCreatingPart()
          },
          content => {
            this.aiCreatingContent = content
            this.resetOnAiCreatingStop()
            this.resetAiCreatePartDialog()
            this.loopRenderOnAiCreatingPart()
          },
          () => {
            this.isAiCreating = false
            this.commitCurrentAiGeneration()
            this.resetOnAiCreatingStop()
            this.resetAiCreatePartDialog()
            this.resetOnRenderEnd()
            this.$message.error(this.$t('ai.generationFailed'))
          }
        )
      } catch (error) {
        console.log(error)
      }
    },

    doPlatformAiContinue() {
      const continueMindmap = window.parent.continueMindmapWithAi
      if (typeof continueMindmap !== 'function') {
        this.$message.error('平台 AI 续写服务不可用')
        this.resetAiCreatePartDialog()
        return
      }

      this.beingAiCreateNodeUid = this.beingCreatePartNode.getData('uid')
      this.beingAiCreateNodeRole = getAiNodeRole({
        tag: this.beingCreatePartNode.getData('tag') || []
      })
      this.beingAiCreateAllowedChildRoles = getAiContinuationAllowedRoles(
        this.beingCreatePartNode
      )
      this.beingAiCreateUsesSchemaTags = continuationBranchUsesSchemaTags(
        this.beingCreatePartNode
      )
      this.beginAiRenderPreview()
      const currentMindMapData = this.mindMap.getData()
      this.mindMapDataCache = JSON.stringify(currentMindMapData)
      const payload = {
        mindmap_id: this.platformAiContext.mindmapId,
        content: this.mindMapDataCache,
        target_uid: this.beingAiCreateNodeUid,
        prompt: this.aiPartInput.trim() || null
      }

      this.startGenerationProgress('reading', '正在读取节点上下文与关联需求')
      this.generationFailed = false
      this.generationStopped = false
      this.aiCreatingContent = ''
      this.aiCreatingImages = []
      this.aiCreatingMaskVisible = true
      this.isAiCreating = true

      this.startPlatformGeneration(continueMindmap, payload, true)
    },

    validateContinuationChildren(children) {
      if (
        !this.platformAiContext ||
        (!this.beingAiCreateUsesSchemaTags &&
          !this.beingAiCreateAllowedChildRoles.some(role =>
            ['module', 'scene'].includes(role)
          ))
      ) {
        return {
          children: Array.isArray(children) ? children : [],
          invalidCount: 0
        }
      }
      let invalidCount = 0
      const validate = (node, parentRole, isDirectChild = false) => {
        const role = getAiNodeRole(node && node.data)
        const allowedRoles = isDirectChild
          ? this.beingAiCreateAllowedChildRoles
          : aiContinuationRoleTransitions[parentRole] || []
        if (!allowedRoles.includes(role)) {
          invalidCount += 1
          return null
        }
        return {
          ...node,
          children: (Array.isArray(node.children) ? node.children : [])
            .map(child => validate(child, role))
            .filter(Boolean)
        }
      }
      const validChildren = (Array.isArray(children) ? children : [])
        .map(child => validate(child, this.beingAiCreateNodeRole, true))
        .filter(Boolean)
      return { children: validChildren, invalidCount }
    },

    // 将生成的数据添加到指定节点上
    addToTargetNode(newChildren = []) {
      const initData = JSON.parse(this.mindMapDataCache)
      let found = false
      const walk = node => {
        if (node.data.uid === this.beingAiCreateNodeUid) {
          found = true
          if (!node.children) {
            node.children = []
          }
          node.children.push(...newChildren)
          return
        }
        if (node.children && node.children.length > 0) {
          node.children.forEach(child => {
            walk(child)
          })
        }
      }
      walk(initData)
      if (!found) throw new Error('续写目标节点已不存在')
      return initData
    },

    // 轮询进行部分渲染
    loopRenderOnAiCreatingPart() {
      if (!this.aiCreatingContent.trim() || this.isLoopRendering) return
      const partData = this.parseAiCreatingTree()
      if (!partData) return
      const validation = this.validateContinuationChildren(
        partData.children || []
      )
      if (!validation.children.length && validation.invalidCount > 0) {
        if (!this.isAiCreating) {
          this.commitCurrentAiGeneration()
          this.resetOnRenderEnd()
          this.$message.warning('AI 续写未形成可追加节点，已保留当前导图结果')
        }
        return
      }
      partData.children = validation.children
      this.isLoopRendering = true
      this.addUid(partData)
      const lastPartData = JSON.stringify(partData)
      const treeData = this.addToTargetNode(partData.children || [])

      // 在当前渲染完成时再进行下一次渲染
      const onRenderEnd = () => {
        // 处理超出画布的节点
        this.checkNodeOuter()

        // 如果生成结束数据渲染完毕，那么解绑事件
        if (!this.isAiCreating && !this.aiCreatingContent) {
          this.unbindAiRenderEnd()
          this.latestUid = ''
          return
        }

        const partData = this.parseAiCreatingTree()
        if (!partData) {
          this.unbindAiRenderEnd()
          this.isLoopRendering = false
          if (!this.isAiCreating) {
            this.commitCurrentAiGeneration()
            this.resetOnRenderEnd()
            this.$message.warning('AI 续写内容未完整结束，已保留当前生成结果')
          }
          return
        }
        const validation = this.validateContinuationChildren(
          partData.children || []
        )
        if (!validation.children.length && validation.invalidCount > 0) {
          if (this.isAiCreating) {
            this.unbindAiRenderEnd()
            this.isLoopRendering = false
          } else {
            this.unbindAiRenderEnd()
            this.commitCurrentAiGeneration()
            this.resetOnRenderEnd()
            this.$message.warning('AI 续写未形成可追加节点，已保留当前导图结果')
          }
          return
        }
        partData.children = validation.children
        this.addUid(partData)
        const treeData = this.addToTargetNode(partData.children || [])

        if (this.isAiCreating) {
          // 如果和上次数据一样则不触发重新渲染
          const curPartData = JSON.stringify(partData)
          if (curPartData === lastPartData) {
            this.unbindAiRenderEnd()
            this.isLoopRendering = false
            return
          }
          this.unbindAiRenderEnd()
          this.scheduleNextAiRender('part')
          return
        } else {
          this.commitAiRenderData(treeData)
          this.resetOnRenderEnd()
          this.$message.success(this.$t('ai.aiGenerationSuccess'))
        }
      }
      this.bindAiRenderEnd(onRenderEnd)
      this.renderAiPreviewData(treeData)
    },

    // AI对话
    async aiChat(
      messageList = [],
      progress = () => {},
      end = () => {},
      err = () => {}
    ) {
      try {
        await this.aiTest()
        // 发起请求
        this.isAiCreating = true
        this.aiInstance = new Ai()
        this.aiInstance.request(
          {
            messages: messageList.map(msg => {
              return {
                role: 'user',
                content: msg
              }
            })
          },
          content => {
            progress(content)
          },
          content => {
            end(content)
          },
          error => {
            err(error)
          }
        )
      } catch (error) {
        console.log(error)
      }
    },

    // AI对话停止
    aiChatStop() {
      if (this.aiInstance) {
        this.aiInstance.stop()
        this.isAiCreating = false
        this.aiInstance = null
      }
    }
  }
}
</script>

<style lang="less" scoped>
.clientTipDialog,
.createDialog {
  /deep/ .el-dialog {
    max-width: calc(100vw - 32px);
  }

  /deep/ .el-dialog__body {
    padding: 12px 20px;
  }
}

.tipBox {
  p {
    margin-bottom: 12px;

    a {
      color: #409eff;
    }
  }
}

.inputBox {
  .documentSection {
    margin-bottom: 18px;
  }

  .documentHeader {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .documentTitle,
  .promptLabel {
    color: #303133;
    font-size: 14px;
    font-weight: 600;
  }

  .documentSubtitle {
    margin-top: 3px;
    color: #909399;
    font-size: 12px;
  }

  .promptLabel {
    margin-bottom: 8px;
  }

  .promptLabelWithActions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .promptActions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;

    .el-button + .el-button,
    .el-popover + .el-button {
      margin-left: 0;
    }
  }

  .promptFavoriteToggle,
  .promptLibraryTrigger {
    height: 24px;
    padding: 0 7px;
    border-radius: 4px;
    font-size: 11px;
    transition: border-color 0.2s, background-color 0.2s, color 0.2s;
  }

  .promptFavoriteToggle {
    color: #b7791f;
    border-color: #edc98b;
    background: #fffaf0;

    &:hover,
    &:focus {
      color: #976313;
      border-color: #dcae5f;
      background: #fff4dd;
    }

    &.is-active {
      color: #a15c00;
      border-color: #e3a83b;
      background: #fff1d1;
    }

    &.is-active:hover,
    &.is-active:focus {
      color: #874b00;
      border-color: #cc8d20;
      background: #ffe8b0;
    }

    &.is-disabled,
    &.is-disabled:hover,
    &.is-disabled:focus {
      color: #c0c4cc;
      border-color: #e4e7ed;
      background: #f5f7fa;
    }
  }

  .promptLibraryTrigger {
    color: #4c6fff;
    border-color: #c8d4ff;
    background: #f7f9ff;

    &:hover,
    &:focus {
      color: #3656d4;
      border-color: #9fb2ff;
      background: #eef2ff;
    }
  }

  .promptLibraryCount {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 15px;
    height: 15px;
    margin-left: 3px;
    padding: 0 4px;
    border-radius: 8px;
    color: #4c6fff;
    background: #e6ecff;
    font-size: 10px;
    line-height: 15px;
  }

  .generationModeSection {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
  }

  .generationModeLabel {
    color: #303133;
    font-size: 14px;
    font-weight: 600;
  }

  .generationModeControl {
    display: flex;
    width: 168px;
    padding: 2px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    background: #f5f7fa;
    box-sizing: border-box;
  }

  .generationModeControl /deep/ .el-radio-button {
    min-width: 0;
    flex: 1;
  }

  .generationModeControl /deep/ .el-radio-button__inner {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 25px;
    padding: 0 12px;
    border: 0 !important;
    border-radius: 3px !important;
    background: transparent;
    color: #606266;
    font-size: 13px;
    font-weight: 400;
    line-height: 25px;
    box-shadow: none !important;
    box-sizing: border-box;
    transition: color 160ms ease, background-color 160ms ease;

    &:hover {
      color: #409eff;
    }
  }

  .generationModeControl
    /deep/
    .el-radio-button__orig-radio:checked
    + .el-radio-button__inner {
    background: #d9ecff;
    color: #1682e8;
    font-weight: 500;
    box-shadow: inset 0 0 0 1px #b3d8ff !important;
  }

  .documentList {
    max-height: 260px;
    overflow-y: auto;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
  }

  .documentEmpty {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 64px;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    color: #909399;
    font-size: 13px;

    i {
      margin-right: 6px;
    }
  }

  .documentItem {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 12px;
    border-bottom: 1px solid #ebeef5;
    cursor: pointer;
    box-sizing: border-box;

    &:last-child {
      border-bottom: 0;
    }

    &:hover {
      background: #f5f7fa;
    }
  }

  .documentItem /deep/ .el-checkbox {
    min-width: 0;
    flex: 1;
  }

  .documentItem /deep/ .el-checkbox__label {
    display: inline-block;
    max-width: calc(100% - 28px);
    vertical-align: middle;
  }

  .documentName {
    display: inline-block;
    max-width: 330px;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: middle;
    white-space: nowrap;
  }

  .documentMeta {
    flex: 0 0 auto;
    margin-left: 12px;
    color: #909399;
    font-size: 12px;
  }

  .linkedDocumentTag {
    display: inline-flex;
    align-items: center;
    height: 20px;
    margin-right: 8px;
    padding: 0 6px;
    border-radius: 3px;
    background: #ecf5ff;
    color: #409eff;
    font-size: 11px;
    line-height: 20px;
  }

  .tip {
    margin-top: 12px;

    &.warning {
      color: #f56c6c;
    }
  }
}

.createDialog.isDark {
  .inputBox {
    .documentTitle,
    .promptLabel,
    .generationModeLabel {
      color: #e5e7eb;
    }

    .documentSubtitle,
    .documentMeta,
    .documentEmpty {
      color: #a7abb2;
    }

    .documentList {
      border-color: #4c5159;
      background: #30343a;
    }

    .documentEmpty {
      border-color: #555b64;
      background: #30343a;
    }

    .generationModeControl {
      border-color: #4c5159;
      background: #30343a;
    }

    .generationModeControl /deep/ .el-radio-button__inner {
      background: transparent;
      color: #a7abb2;

      &:hover {
        color: #79bbff;
      }
    }

    .generationModeControl
      /deep/
      .el-radio-button__orig-radio:checked
      + .el-radio-button__inner {
      background: rgba(64, 158, 255, 0.28);
      color: #9ac9ff;
      box-shadow: inset 0 0 0 1px rgba(121, 187, 255, 0.42) !important;
    }

    .documentItem {
      border-color: #454a52;

      &:hover {
        background: #3a3f46;
      }
    }

    .linkedDocumentTag {
      background: rgba(64, 158, 255, 0.16);
      color: #79bbff;
    }

    .promptFavoriteToggle {
      color: #f2c46d;
      border-color: #8b6b32;
      background: rgba(139, 107, 50, 0.16);

      &:hover,
      &:focus {
        color: #ffd98a;
        border-color: #b58b43;
        background: rgba(181, 139, 67, 0.22);
      }

      &.is-active {
        color: #ffd98a;
        border-color: #b58b43;
        background: rgba(181, 139, 67, 0.28);
      }

      &.is-disabled,
      &.is-disabled:hover,
      &.is-disabled:focus {
        color: #737982;
        border-color: #4c5159;
        background: #30343a;
      }
    }

    .promptLibraryTrigger {
      color: #9abaff;
      border-color: #536b9f;
      background: rgba(76, 111, 255, 0.14);

      &:hover,
      &:focus {
        color: #b7ccff;
        border-color: #718bd0;
        background: rgba(76, 111, 255, 0.22);
      }
    }

    .promptLibraryCount {
      color: #b7ccff;
      background: rgba(76, 111, 255, 0.26);
    }
  }

  /deep/ .el-checkbox__label {
    color: #d8dbe0;
  }

  /deep/ .el-textarea__inner {
    border-color: #555b64;
    background: #343940;
    color: #e5e7eb;

    &::placeholder {
      color: #989da5;
    }
  }

  /deep/ .el-input__count {
    background: transparent;
    color: #a7abb2;
  }
}

.aiCreatingMask {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 99999;
  background-color: transparent;

  .creatingStatus {
    position: absolute;
    left: 50%;
    top: 116px;
    transform: translateX(-50%);
    width: 480px;
    max-width: calc(100vw - 32px);
    padding: 17px 18px 10px;
    overflow: hidden;
    border: 1px solid #dce4ed;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.98);
    color: #303133;
    box-shadow: 0 16px 34px rgba(31, 45, 61, 0.13),
      0 3px 8px rgba(31, 45, 61, 0.06);
    box-sizing: border-box;
  }

  .creatingHeader,
  .creatingIdentity,
  .generationActivity {
    display: flex;
    align-items: center;
  }

  .creatingHeader {
    justify-content: space-between;
    gap: 16px;
  }

  .creatingIdentity {
    min-width: 0;
    padding-left: 2px;
  }

  .creatingHeading {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 3px;

    strong {
      overflow: hidden;
      color: #1f2937;
      font-size: 16px;
      font-weight: 600;
      line-height: 20px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    span {
      color: #8a919e;
      font-size: 12px;
      line-height: 16px;
    }
  }

  .stopGeneratingButton {
    flex: 0 0 auto;
    height: 26px;
    padding: 0 10px;
    border-color: #d6dde6;
    border-radius: 5px;
    background: transparent;
    color: #606975;

    i {
      margin-right: 4px;
    }

    &:hover,
    &:focus {
      border-color: #e07171;
      background: #fff5f5;
      color: #c84f4f;
    }
  }

  .generationSteps {
    position: relative;
    display: grid;
    margin: 20px 2px 16px;
  }

  .stepTrack {
    position: absolute;
    top: 8px;
    height: 2px;
    overflow: hidden;
    border-radius: 2px;
    background: #e3e8ef;

    span {
      display: block;
      width: 0;
      height: 100%;
      border-radius: inherit;
      background: #78a9db;
      transition: width 280ms ease;
    }
  }

  .generationStep {
    position: relative;
    display: flex;
    z-index: 1;
    align-items: center;
    justify-content: flex-start;
    min-width: 0;
    flex-direction: column;
    gap: 8px;
    color: #a1a8b2;
    font-size: 12px;

    &.done,
    &.active {
      color: #2d6fb5;
    }

    &.active .stepMarker {
      border-color: #2d6fb5;
      background: #fff;

      &::before {
        position: absolute;
        inset: -5px;
        border: 2px solid rgba(45, 111, 181, 0.2);
        border-radius: 50%;
        content: '';
        pointer-events: none;
        animation: activeStepPulse 1.6s ease-in-out infinite;
        will-change: opacity, transform;
      }

      &::after {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #2d6fb5;
        content: '';
        animation: activeStepDot 1.6s ease-in-out infinite;
        will-change: opacity, transform;
      }
    }

    &.done .stepMarker {
      border-color: #78a9db;
      background: #78a9db;
      color: #fff;
    }
  }

  .stepMarker {
    position: relative;
    z-index: 1;
    display: inline-flex;
    flex: 0 0 18px;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border: 1px solid #cbd1d9;
    border-radius: 50%;
    background: #fff;
    box-sizing: border-box;
    font-size: 10px;
  }

  .stepLabel {
    display: block;
    width: 100%;
    overflow: hidden;
    line-height: 18px;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .generationActivity {
    min-height: 22px;
    padding-top: 13px;
    border-top: 1px solid #edf0f4;
    color: #68717d;
    font-size: 13px;
    line-height: 20px;
  }

  .activityDot {
    flex: 0 0 6px;
    width: 6px;
    height: 6px;
    margin: 0 9px 0 3px;
    border-radius: 50%;
    background: #2d6fb5;
    box-shadow: 0 0 0 3px rgba(45, 111, 181, 0.12);
  }

  .activityText {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nodeCount {
    flex: 0 0 auto;
    margin-left: 12px;
    color: #8a919e;
    font-size: 12px;
  }

  &.isDark {
    .creatingStatus {
      border-color: #464d56;
      background: rgba(38, 42, 47, 0.97);
      color: #e5e7eb;
      box-shadow: 0 12px 34px rgba(0, 0, 0, 0.34);
    }

    .creatingHeading strong {
      color: #f0f2f5;
    }

    .creatingHeading span,
    .nodeCount {
      color: #9299a3;
    }

    .stopGeneratingButton {
      border-color: #555c65;
      color: #c7cbd1;

      &:hover,
      &:focus {
        border-color: #b86565;
        background: #432f32;
        color: #eeaaaa;
      }
    }

    .stepTrack {
      background: #4a515a;

      span {
        background: #638fb9;
      }
    }

    .stepMarker {
      border-color: #606771;
      background: #262a2f;
    }

    .generationStep.done .stepMarker {
      border-color: #638fb9;
      background: #638fb9;
      color: #fff;
    }

    .generationStep.active .stepMarker {
      background: #262a2f;

      &::after {
        background: #70a9df;
      }
    }

    .generationActivity {
      border-color: #454b53;
      color: #c2c7ce;
    }
  }

  @media (max-width: 520px) {
    .creatingStatus {
      top: 96px;
      padding: 13px 14px 16px;
    }

    .generationSteps {
      margin-top: 15px;
    }

    .stepLabel {
      font-size: 11px;
    }

    .stopGeneratingButton span {
      display: none;
    }

    .stopGeneratingButton i {
      margin-right: 0;
    }
  }
}

@media (max-width: 520px) {
  .inputBox {
    .promptLabelWithActions {
      align-items: flex-start;
      flex-direction: column;
    }

    .promptActions {
      width: 100%;

      .promptFavoriteToggle,
      .promptLibraryTrigger {
        flex: 1;
      }
    }
  }
}

@keyframes activeStepPulse {
  0%,
  100% {
    opacity: 0.45;
    transform: scale(0.82);
  }
  50% {
    opacity: 1;
    transform: scale(1.12);
  }
}

@keyframes activeStepDot {
  0%,
  100% {
    opacity: 0.65;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .aiCreatingMask {
    .generationStep.active .stepMarker::before,
    .generationStep.active .stepMarker::after {
      animation: none;
    }
  }
}
</style>

<style lang="less">
.promptFavoritesPopover {
  max-width: calc(100vw - 24px);
  padding: 12px;
  border-radius: 6px;
  box-shadow: 0 10px 28px rgba(31, 45, 61, 0.14),
    0 2px 7px rgba(31, 45, 61, 0.08);
  box-sizing: border-box;

  .promptFavoritesPanel {
    display: flex;
    max-height: 340px;
    flex-direction: column;
  }

  .promptFavoritesHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 24px;
    margin-bottom: 9px;
    color: #303133;
    font-size: 13px;
    font-weight: 600;
  }

  .promptFavoritesTitle {
    display: inline-flex;
    align-items: center;
    gap: 6px;

    i {
      color: #4c6fff;
      font-size: 14px;
    }
  }

  .promptFavoritesCount {
    min-width: 34px;
    padding: 2px 7px;
    border-radius: 9px;
    background: #f2f4f7;
    color: #7d8490;
    font-size: 11px;
    font-weight: 400;
    line-height: 14px;
    text-align: center;
    box-sizing: border-box;
  }

  .promptFavoritesSearch {
    margin-bottom: 9px;

    .el-input__inner {
      height: 30px;
      border-color: #dfe3ea;
      border-radius: 5px;
      font-size: 12px;
      line-height: 30px;
    }

    .el-input__icon {
      line-height: 30px;
    }
  }

  .promptFavoritesEmpty {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 68px;
    padding: 10px 4px;
    color: #909399;
    font-size: 12px;
    text-align: center;

    i {
      color: #c0c4cc;
      font-size: 14px;
    }
  }

  .promptFavoritesList {
    max-height: 246px;
    padding-right: 2px;
    overflow-y: auto;
  }

  .promptFavoriteItem {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    padding: 4px 7px 6px 8px;
    border: 1px solid #ebeef5;
    border-radius: 6px;
    background: #fff;
    cursor: pointer;
    outline: none;
    box-sizing: border-box;
    transition: border-color 0.16s, background-color 0.16s, box-shadow 0.16s;

    &:last-child {
      margin-bottom: 0;
    }

    &:hover,
    &:focus-visible {
      border-color: #b8c5ff;
      background: #f8faff;
      box-shadow: 0 2px 8px rgba(76, 111, 255, 0.1);
    }

    &.is-active {
      border-color: #e3a83b;
      background: #fffaf0;
    }
  }

  .promptFavoriteItemMain {
    display: flex;
    min-width: 0;
    align-items: flex-start;
    gap: 7px;
  }

  .promptFavoriteItemIcon {
    flex-shrink: 0;
    margin-top: 2px;
    color: #e3a83b;
    font-size: 13px;
  }

  .promptFavoriteText {
    display: -webkit-box;
    min-width: 0;
    overflow: hidden;
    color: #606266;
    font-size: 12px;
    line-height: 18px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    word-break: break-all;
  }

  .promptFavoriteItemActions {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    gap: 2px;
  }

  .promptFavoriteItem .el-button {
    height: 20px;
    margin: 0;
    padding: 0 3px;
    border-radius: 3px;
    font-size: 10px;
    line-height: 20px;
  }

  .promptFavoriteUse {
    min-width: 40px;
    color: #4c6fff;

    [class*='el-icon-'] {
      margin-right: 2px;
    }

    &:hover,
    &:focus {
      color: #3656d4;
      background: #eef2ff;
    }
  }

  .promptFavoriteDelete {
    width: 20px;
    padding: 0;
    flex-shrink: 0;
    color: #909399;

    &:hover,
    &:focus {
      color: #f56c6c;
      background: #fef0f0;
    }
  }
}

.promptFavoritesPopover--dark {
  border-color: #4c5159;
  background: #2b2f35;
  color: #e5e7eb;

  .popper__arrow::after {
    border-bottom-color: #2b2f35 !important;
    border-left-color: #2b2f35 !important;
    border-right-color: #2b2f35 !important;
    border-top-color: #2b2f35 !important;
  }

  .promptFavoritesHeader {
    color: #e5e7eb;
  }

  .promptFavoritesCount {
    background: #3a3f46;
    color: #a7abb2;
  }

  .promptFavoritesTitle i,
  .promptFavoriteItemIcon {
    color: #f2c46d;
  }

  .promptFavoritesSearch .el-input__inner {
    border-color: #555b64;
    background: #343940;
    color: #e5e7eb;
  }

  .promptFavoriteItem {
    border-color: #454a52;
    background: #343940;

    &:hover,
    &:focus-visible {
      border-color: #718bd0;
      background: #3a4050;
    }

    &.is-active {
      border-color: #8b6b32;
      background: rgba(139, 107, 50, 0.16);
    }
  }

  .promptFavoriteText {
    color: #a7abb2;
  }

  .promptFavoriteUse {
    color: #9abaff;

    &:hover,
    &:focus {
      color: #b7ccff;
      background: rgba(76, 111, 255, 0.2);
    }
  }

  .promptFavoriteDelete {
    color: #8e959f;

    &:hover,
    &:focus {
      color: #ff8c8c;
      background: rgba(245, 108, 108, 0.16);
    }
  }
}
</style>
