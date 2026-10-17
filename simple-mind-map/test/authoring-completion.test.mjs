import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const component = readFileSync(new URL('../../web/src/pages/Edit/components/AiCreate.vue', import.meta.url), 'utf8')
const methodsText = component.slice(
  component.indexOf('    failPlatformAiGeneration('),
  component.indexOf('    startGenerationProgress(')
)
const methods = vm.runInNewContext(`({${methodsText}})`)
const apiSource = readFileSync(new URL('../../../tester-web/src/api/aiMindmapAnalysis.js', import.meta.url), 'utf8')
const apiText = apiSource.slice(
  apiSource.indexOf('const requestMindmapGenerationStream ='),
  apiSource.indexOf('export const generateMindmapStream')
)

function editor() {
  const commits = []
  const previews = []
  const original = { data: { text: '原导图' }, children: [{ data: { text: '已有用例' } }] }
  const instance = {
    ...methods,
    platformAiOriginalData: original,
    generationFailed: false,
    generationStopped: false,
    $message: { error() {} },
    aiInstance: { stop() {} },
    stopAiRenderTimer() {},
    unbindAiRenderEnd() {},
    resetOnAiCreatingStop() {},
    resetAiCreatePartDialog() {},
    resetOnRenderEnd() { this.platformAiOriginalData = null },
    renderAiPreviewData(tree) { previews.push(tree) },
    addUid() {},
    collapseCompletedModules(tree) { return tree },
    addToTargetNode(children) { return { ...original, children: [...original.children, ...children] } },
    commitAiRenderData(tree, replace) { commits.push({ tree, replace }) }
  }
  return { instance, commits, previews, original }
}

test('full generation commits the authoritative tree without reparsing title markers or metadata', () => {
  const { instance, commits } = editor()
  const root = { data: { text: '【新增】退款 [P1]', case_sources: [{ block_id: 'rule' }] }, children: [] }
  instance.completePlatformAiGeneration({ success: true, validation: { valid: true }, root })
  assert.equal(commits.length, 1)
  assert.equal(commits[0].tree, root)
  assert.equal(commits[0].replace, true)
  assert.equal(commits[0].tree.data.text, '【新增】退款 [P1]')
})

test('continuation appends only the validated suffix and preserves existing children', () => {
  const { instance, commits, original } = editor()
  const next = { data: { text: '退款成功', tag: ['预期结果'] } }
  instance.completePlatformAiGeneration({ success: true, validation: { valid: true }, root: { data: {}, children: [next] } }, true)
  assert.equal(commits.length, 1)
  assert.equal(commits[0].replace, false)
  assert.equal(commits[0].tree.children[0], original.children[0])
  assert.equal(commits[0].tree.children[1], next)
})

test('failed validation restores preview without publishing generated content', () => {
  const { instance, commits, previews, original } = editor()
  instance.completePlatformAiGeneration({ success: false, validation: { valid: false } })
  assert.equal(commits.length, 0)
  assert.equal(previews[0], original)
  assert.equal(instance.generationFailed, true)
})

test('an error followed by done cannot publish a failed result', () => {
  const { instance, commits, previews } = editor()
  instance.failPlatformAiGeneration({ message: '来源服务异常' })
  instance.completePlatformAiGeneration({ success: true, validation: { valid: true }, root: { data: {} } })
  assert.equal(commits.length, 0)
  assert.equal(previews.length, 1)
})

async function runStream(events) {
  const bytes = new TextEncoder().encode(events.map(event => `data: ${JSON.stringify(event)}\n\n`).join(''))
  let offset = 0
  const received = []
  const context = {
    store: { getters: {} }, localStorage: { getItem: () => null }, BASE_URL: '',
    AbortController, TextDecoder, console,
    fetch: async () => ({
      ok: true, headers: { get: () => 'text/event-stream' },
      body: { getReader: () => ({ read: async () => {
        if (offset >= bytes.length) return { done: true }
        const chunk = bytes.slice(offset, offset += 7)
        return { done: false, value: chunk }
      } }) }
    })
  }
  vm.createContext(context)
  vm.runInContext(`${apiText};globalThis.request = requestMindmapGenerationStream`, context)
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('stream did not terminate')), 1000)
    context.request('/generate', {}, {
      onDone(data) { received.push({ type: 'done', data }); clearTimeout(timeout); resolve() },
      onError(data) { received.push({ type: 'error', data }); clearTimeout(timeout); resolve() }
    })
  })
  await new Promise(resolve => setImmediate(resolve))
  return received
}

test('SSE forwards the validation and native result with done', async () => {
  const result = await runStream([{ type: 'done', data: { success: true, validation: { valid: true }, root: { data: { text: '退款' } } } }])
  assert.equal(result[0].type, 'done')
  assert.equal(result[0].data.root.data.text, '退款')
  assert.equal(result[0].data.validation.valid, true)
})

test('SSE EOF without terminal event reports failure instead of completing a preview', async () => {
  const result = await runStream([{ type: 'delta', data: { content: '# 半成品' } }])
  assert.equal(result.length, 1)
  assert.equal(result[0].type, 'error')
})
