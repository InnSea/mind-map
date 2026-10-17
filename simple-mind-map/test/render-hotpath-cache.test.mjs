import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document = {
  documentElement: {}
}

const [{ default: contents }] = await Promise.all([
  import('../src/core/render/node/nodeCreateContents.js')
])

test('rich-text size cache reuses exact style and width signatures', () => {
  const base = {
    text: '<p>same</p>',
    textAutoWrapWidth: 500,
    hasCustomWidth: false,
    customTextWidth: undefined,
    emptyTextMeasureHeightText: '空节点',
    nodeTextStyleList: [['fontSize', '14px']]
  }
  const key = contents.createRichTextNodeSizeCacheKey(base)
  const sameKey = contents.createRichTextNodeSizeCacheKey({ ...base })
  const differentKey = contents.createRichTextNodeSizeCacheKey({
    ...base,
    nodeTextStyleList: [['fontSize', '16px']]
  })
  assert.equal(key, sameKey)
  assert.notEqual(key, differentKey)

  const cache = new Map()
  let measureCount = 0
  const measure = () => {
    measureCount++
    return { width: 20, height: 18 }
  }
  assert.deepEqual(contents.getRichTextNodeSize(cache, key, measure), {
    width: 20,
    height: 18
  })
  assert.deepEqual(contents.getRichTextNodeSize(cache, key, measure), {
    width: 20,
    height: 18
  })
  assert.equal(measureCount, 1)
})
