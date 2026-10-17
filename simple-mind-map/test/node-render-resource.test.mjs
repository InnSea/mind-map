import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document = {
  body: {
    style: {
      cursor: ''
    }
  },
  documentElement: {}
}

const [
  { default: nodeModifyWidthMethods },
  { default: nodeCooperateMethods },
  { default: nodeExpandBtnMethods }
] = await Promise.all([
  import('../src/core/render/node/nodeModifyWidth.js'),
  import('../src/core/render/node/nodeCooperate.js'),
  import('../src/core/render/node/nodeExpandBtn.js')
])

test('drag width resources only exist for an active drag', () => {
  const windowEvents = new Map()
  globalThis.window = {
    addEventListener(name, handler) {
      windowEvents.set(name, handler)
    },
    removeEventListener(name, handler) {
      if (windowEvents.get(name) === handler) windowEvents.delete(name)
    }
  }

  const mindMapEvents = new Map()
  let active = false
  let createCount = 0
  let addCount = 0
  let removeCount = 0
  const context = {
    ...nodeModifyWidthMethods,
    checkEnableDragModifyNodeWidth: () => true,
    getData: key => (key === 'isActive' ? active : undefined),
    group: {
      add() {
        addCount++
      }
    },
    mindMap: {
      on(name, handler) {
        mindMapEvents.set(name, handler)
      },
      off(name, handler) {
        if (mindMapEvents.get(name) === handler) mindMapEvents.delete(name)
      }
    }
  }
  context.createDragHandleNode = () => {
    createCount++
    return [0, 1].map(() => ({
      height() {},
      x() {},
      remove() {
        removeCount++
      }
    }))
  }

  context.initDragHandle()
  assert.equal(windowEvents.size, 0)
  assert.equal(mindMapEvents.size, 0)

  context.updateDragHandle()
  assert.equal(createCount, 0)

  active = true
  context.updateDragHandle()
  assert.equal(createCount, 1)
  assert.equal(addCount, 2)

  context.bindDragHandleGlobalEvent()
  context.bindDragHandleGlobalEvent()
  assert.deepEqual([...windowEvents.keys()].sort(), ['mousemove', 'mouseup'])
  assert.deepEqual([...mindMapEvents.keys()], ['node_mouseup'])

  active = false
  context.updateDragHandle()
  assert.equal(removeCount, 2)
  assert.equal(context._dragHandleNodes, null)

  context.destroyDragHandle()
  assert.equal(windowEvents.size, 0)
  assert.equal(mindMapEvents.size, 0)
})

test('empty collaboration state does not keep an SVG group', () => {
  let groupRemoveCount = 0
  let borderRemoveCount = 0
  const context = {
    ...nodeCooperateMethods,
    mindMap: {
      cooperate: null,
      incrementalSync: {},
      opt: {
        cooperateStyle: {
          avatarSize: 24
        }
      }
    },
    group: {
      has() {
        return false
      },
      add() {}
    },
    userList: [],
    _userListGroup: null,
    _cooperateBorderNode: null
  }

  context.createUserListNode()
  assert.equal(context._userListGroup, null)

  context._userListGroup = {
    clear() {},
    remove() {
      groupRemoveCount++
    }
  }
  context._cooperateBorderNode = {
    remove() {
      borderRemoveCount++
    }
  }
  context.updateUserListNode()

  assert.equal(groupRemoveCount, 1)
  assert.equal(borderRemoveCount, 1)
  assert.equal(context._userListGroup, null)
  assert.equal(context._cooperateBorderNode, null)
})

test('expand button timers are deduplicated and cancelled by opposite state', async () => {
  let renderCount = 0
  let removeCount = 0
  const context = {
    ...nodeExpandBtnMethods,
    mindMap: {
      opt: {
        alwaysShowExpandBtn: false,
        notShowExpandBtn: false
      }
    },
    group: {},
    _isMouseenter: false,
    _expandBtn: null,
    _showExpandBtn: false,
    _showExpandBtnTimer: null,
    _hideExpandBtnTimer: null,
    getData: () => ({ isActive: false, expand: true }),
    renderExpandBtn() {
      renderCount++
    },
    removeExpandBtn() {
      removeCount++
      this._showExpandBtn = false
    }
  }

  context.hideExpandBtn()
  assert.equal(context._hideExpandBtnTimer, null)

  context.showExpandBtn()
  const showTimer = context._showExpandBtnTimer
  context.showExpandBtn()
  assert.equal(context._showExpandBtnTimer, showTimer)
  context.hideExpandBtn()
  assert.equal(context._showExpandBtnTimer, null)

  await new Promise(resolve => setTimeout(resolve, 5))
  assert.equal(renderCount, 0)

  context._expandBtn = {}
  context._showExpandBtn = true
  context.hideExpandBtn()
  const hideTimer = context._hideExpandBtnTimer
  context.hideExpandBtn()
  assert.equal(context._hideExpandBtnTimer, hideTimer)

  await new Promise(resolve => setTimeout(resolve, 5))
  assert.equal(removeCount, 1)
})
