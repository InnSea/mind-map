import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document = {
  documentElement: {}
}

const [{ default: Command }, { default: Render }, { default: IncrementalSync }] =
  await Promise.all([
    import('../src/core/command/Command.js'),
    import('../src/core/render/Render.js'),
    import('../src/plugins/IncrementalSync.js')
  ])

test('SET_NODE_EXPAND does not create document history', () => {
  const calls = []
  const context = {
    commands: {
      SET_NODE_EXPAND: [() => calls.push('command')],
      SET_NODE_TEXT: [() => calls.push('text')]
    },
    mindMap: {
      emit() {}
    },
    addHistory() {
      calls.push('history')
    }
  }

  Command.prototype.exec.call(context, 'SET_NODE_EXPAND')
  assert.deepEqual(calls, ['command'])

  Command.prototype.exec.call(context, 'SET_NODE_TEXT')
  assert.deepEqual(calls, ['command', 'text', 'history'])
})

test('node expansion mutates expand directly and emits a lightweight event', () => {
  const node = {
    nodeData: {
      data: {
        uid: 'node-1',
        expand: true
      }
    }
  }
  const events = []
  let renderCount = 0
  const context = {
    mindMap: {
      incrementalSync: {},
      emit(...args) {
        events.push(args)
      },
      execCommand() {
        assert.fail('SET_NODE_EXPAND must not execute SET_NODE_DATA')
      },
      render() {
        renderCount++
      }
    }
  }

  Render.prototype.setNodeExpand.call(context, node, false)

  assert.equal(node.nodeData.data.expand, false)
  assert.deepEqual(events, [['node_expand_change', node, false]])
  assert.equal(renderCount, 1)

  Render.prototype.setNodeExpand.call(context, node, false)
  assert.deepEqual(events, [['node_expand_change', node, false]])
  assert.equal(renderCount, 2)
})

test('legacy Cooperate path keeps SET_NODE_DATA synchronization', () => {
  const node = { nodeData: { data: { uid: 'node-1', expand: true } } }
  const commands = []
  const context = {
    mindMap: {
      execCommand(...args) {
        commands.push(args)
      }
    }
  }

  Render.prototype.setNodeExpand.call(context, node, false)

  assert.deepEqual(commands, [['SET_NODE_DATA', node, { expand: false }]])
})

test('SET_NODE_DATA writes to the current render tree when the node instance is stale', () => {
  const renderTree = {
    data: { uid: 'node-1', text: 'remote baseline' },
    children: []
  }
  const staleNode = {
    nodeData: { data: { uid: 'node-1', text: 'old instance' } },
    getData(key) {
      return this.nodeData.data[key]
    }
  }

  Render.prototype.setNodeData.call({
    renderTree,
    renderDataByUid: { 'node-1': renderTree.data }
  }, staleNode, {
    text: 'local draft'
  })

  assert.equal(renderTree.data.text, 'local draft')
  assert.equal(staleNode.nodeData.data.text, 'local draft')
})

test('local history is allowed while a remote render is waiting for RAF', () => {
  const context = { _waitingRenderEnd: true, _remoteApplyDepth: 0 }
  assert.equal(IncrementalSync.prototype.isHistorySuppressed.call(context), false)
  context._remoteApplyDepth = 1
  assert.equal(IncrementalSync.prototype.isHistorySuppressed.call(context), true)
})

test('incremental sync emits one expand operation and rebases local snapshots', () => {
  const emitted = []
  const currentData = {
    'node-1': { data: { uid: 'node-1', expand: true }, children: [] }
  }
  const lastEmittedData = {
    'node-1': { data: { uid: 'node-1', expand: true }, children: [] }
  }
  const context = {
    currentData,
    _lastEmittedData: lastEmittedData,
    _remoteApplyDepth: 0,
    mindMap: {
      emit(...args) {
        emitted.push(args)
      }
    }
  }
  const node = {
    nodeData: {
      data: { uid: 'node-1', expand: false }
    }
  }

  IncrementalSync.prototype.onNodeExpandChange.call(context, node, false)

  assert.equal(currentData['node-1'].data.expand, false)
  assert.equal(lastEmittedData['node-1'].data.expand, false)
  assert.deepEqual(emitted, [
    [
      'incremental_sync_ops',
      [
        {
          action: 'update',
          uid: 'node-1',
          flatNode: { data: { expand: false } },
          changes: {
            dataSet: { expand: false },
            dataUnset: [],
            childrenAdded: [],
            childrenRemoved: [],
            childrenOrder: null
          },
          isExpandChange: true
        }
      ]
    ]
  ])

  context._remoteApplyDepth = 1
  IncrementalSync.prototype.onNodeExpandChange.call(context, node, true)
  assert.equal(currentData['node-1'].data.expand, true)
  assert.equal(lastEmittedData['node-1'].data.expand, true)
  assert.equal(emitted.length, 1)
})

test('remote expand operation updates the view baseline without echoing or history', () => {
  const root = {
    isRoot: true,
    data: { uid: 'root', expand: true },
    children: ['node-1']
  }
  const node = {
    isRoot: false,
    data: { uid: 'node-1', expand: true },
    children: []
  }
  const currentData = { root, 'node-1': node }
  const history = [JSON.stringify({ data: root.data, children: [node] })]
  const events = []
  let renderData = null
  const context = {
    _opsQueue: [
      {
        action: 'update',
        uid: 'node-1',
        flatNode: { data: { expand: false } },
        isExpandChange: true
      }
    ],
    _applyTimer: null,
    _emitTimer: null,
    _remoteApplyDepth: 0,
    _waitingRenderEnd: false,
    _remoteRenderVersion: 0,
    _renderReleaseTimer: null,
    currentData,
    _lastEmittedData: currentData,
    flushLocalChanges() {},
    _captureLocalChangesBeforeRemote:
      IncrementalSync.prototype._captureLocalChangesBeforeRemote,
    _deduplicateOps: IncrementalSync.prototype._deduplicateOps,
    _applyOpsToFlatData: IncrementalSync.prototype._applyOpsToFlatData,
    _rebaseCommandHistory: IncrementalSync.prototype._rebaseCommandHistory,
    _resetCommandHistory: IncrementalSync.prototype._resetCommandHistory,
    mindMap: {
      command: {
        history,
        activeHistoryIndex: 0,
        addHistory: { flush() {} }
      },
      emit(...args) {
        events.push(args)
      },
      renderer: {
        setData(data) {
          renderData = data
        }
      },
      render() {}
    }
  }

  const result = IncrementalSync.prototype._flushOps.call(context)

  assert.deepEqual(result, { applied: 1, total: 1 })
  assert.equal(renderData.children[0].data.expand, false)
  assert.equal(context.currentData['node-1'].data.expand, false)
  assert.deepEqual(history, [JSON.stringify({ data: root.data, children: [node] })])
  assert.equal(events.some(([name]) => name === 'incremental_sync_ops'), false)
})
