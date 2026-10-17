import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document = { documentElement: {} }
const { default: Scrollbar } = await import('../src/plugins/Scrollbar.js')
const { throttle } = await import('../src/utils/index.js')

for (const lifecycle of ['beforePluginRemove', 'beforePluginDestroy']) {
  test(`scrollbar cancels pending SVG reads on ${lifecycle}`, async () => {
    const listeners = new Map()
    let reads = 0
    const map = {
      on(name, fn) { listeners.set(name, fn) },
      off(name, fn) { if (listeners.get(name) === fn) listeners.delete(name) },
      draw: { rbox() { reads++; throw new Error('Detached SVG must not be read') } }
    }
    const plugin = new Scrollbar({ mindMap: map })
    listeners.get('node_tree_render_end')()
    plugin[lifecycle]()
    await new Promise(resolve => setTimeout(resolve, 30))
    assert.equal(reads, 0)
    assert.equal(listeners.size, 0)
  })
}

test('cancelled throttle can be reused and retains its original first-call/flush behavior', async () => {
  const values = []
  const fn = throttle(value => values.push(value), 10)
  fn('discarded')
  fn.cancel()
  fn.cancel()
  assert.equal(fn.flush(), false)
  fn('first')
  fn('second')
  assert.equal(fn.flush(), true)
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.deepEqual(values, ['first'])
})
