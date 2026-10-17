import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document = { documentElement: {} }
const { default: LogicalStructure } = await import('../src/layouts/LogicalStructure.js')

function makeTree(seed, size, special) {
  let state = seed >>> 0
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  const nodes = []
  for (let i = 0; i < size; i++) {
    const parent = i ? nodes[Math.floor(random() * i)] : null
    const node = {
      uid: String(i), parent, children: [], layerIndex: parent ? parent.layerIndex + 1 : 0,
      height: 10 + random() * 100, top: random() * 100 - 50,
      expanded: random() > 0.2,
      getData() { return this.expanded },
      hasCustomPosition() { return special === 'position' && i === size - 1 },
      checkHasGeneralization() { return special === 'generalization' && i === size - 1 }
    }
    if (parent) parent.children.push(node)
    nodes.push(node)
  }
  for (const node of nodes) {
    node.childrenAreaHeight2 = node.children.reduce((h, child) => h + child.height, 0) + node.children.length * 12.75
  }
  return nodes
}
function layout(nodes) {
  const instance = Object.create(LogicalStructure.prototype)
  instance.root = nodes[0]
  instance.getMarginY = layer => (layer === 1 ? 25.5 : 12.75)
  return instance
}

test('linear logical layout preserves all coordinates against the original traversal', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const count = 20 + seed * 2
    const expected = makeTree(seed, count)
    const actual = makeTree(seed, count)
    layout(expected).adjustTopValueByTraversal()
    layout(actual).adjustTopValue()
    actual.forEach((node, i) => {
      assert.ok(Math.abs(node.top - expected[i].top) < 1e-7, `seed ${seed}, node ${i}`)
      assert.equal(node.expanded, expected[i].expanded)
      assert.equal(node.height, expected[i].height)
      assert.equal(node.parent?.uid, expected[i].parent?.uid)
    })
  }
})

for (const special of ['position', 'generalization']) {
  test(`the whole tree falls back before writing any coordinates for ${special}`, () => {
    const nodes = makeTree(91, 300, special)
    const original = nodes.map(node => node.top)
    const actual = layout(nodes)
    let fallbackCalls = 0
    actual.adjustTopValueByTraversal = () => {
      fallbackCalls++
      assert.deepEqual(nodes.map(node => node.top), original)
      LogicalStructure.prototype.adjustTopValueByTraversal.call(actual)
    }
    actual.adjustTopValue()
    const expected = makeTree(91, 300, special)
    layout(expected).adjustTopValueByTraversal()
    assert.equal(fallbackCalls, 1)
    assert.deepEqual(nodes.map(node => node.top), expected.map(node => node.top))
  })
}

test('linear adjustment handles an empty layout and a 20000-node deep tree without recursive overflow', () => {
  layout([]).adjustTopValue()
  const nodes = []
  for (let i = 0; i < 20000; i++) {
    const parent = nodes[i - 1] || null
    const node = { uid: String(i), parent, children: [], layerIndex: i, height: 20, top: 0,
      childrenAreaHeight2: 40, getData: () => true, hasCustomPosition: () => false, checkHasGeneralization: () => false }
    if (parent) parent.children.push(node)
    nodes.push(node)
  }
  layout(nodes).adjustTopValue()
  assert.ok(nodes.every(node => node.top === 0))
})
