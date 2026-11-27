import { getPlatformContext, platformRequest } from '@/api/platformClient'

function adjustColor(color, amount) {
  const hex = color.replace('#', '')
  const r = Math.max(
    0,
    Math.min(255, parseInt(hex.substring(0, 2), 16) + amount)
  )
  const g = Math.max(
    0,
    Math.min(255, parseInt(hex.substring(2, 4), 16) + amount)
  )
  const b = Math.max(
    0,
    Math.min(255, parseInt(hex.substring(4, 6), 16) + amount)
  )
  return `#${r.toString(16).padStart(2, '0')}${g
    .toString(16)
    .padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
}

function generateAvatarSvg(name, color) {
  const displayName = name.length >= 2 ? name.slice(-2) : name
  const gradientId = `grad_${name.replace(/[^a-zA-Z0-9]/g, '_')}_${Math.random()
    .toString(36)
    .slice(2, 11)}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
            <stop offset="100%" style="stop-color:${adjustColor(
              color,
              -30
            )};stop-opacity:1" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#${gradientId})" stroke="#fff" stroke-width="2"/>
        <text x="50" y="50" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="#fff" text-anchor="middle" dominant-baseline="central">${displayName}</text>
      </svg>`
}

function stringToColor(str) {
  const colors = [
    '#4CAF50',
    '#2196F3',
    '#9C27B0',
    '#FF9800',
    '#E91E63',
    '#00BCD4',
    '#FF5722',
    '#3F51B5',
    '#8BC34A',
    '#FFC107',
    '#009688',
    '#673AB7',
    '#795548',
    '#607D8B',
    '#F44336'
  ]
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

async function loadIconUsers() {
  if (window.caseMindmapHost) {
    const { data } = await platformRequest('/api/mindmap/user-icons')
    return data
  }

  const [userResult, groupResult] = await Promise.all([
    platformRequest('/api/auth/user/list?page=1&size=1000'),
    platformRequest('/api/auth/group/all')
  ])
  if (userResult.code !== 0 || !Array.isArray(userResult.data)) return []
  const groups =
    groupResult.code === 0 && Array.isArray(groupResult.data)
      ? groupResult.data
      : []
  const groupNames = new Map(groups.map(group => [group.id, group.name]))
  return userResult.data
    .filter(user => user.name && user.is_valid && user.is_del === 0)
    .map(user => ({
      user_id: user.id,
      name: user.name,
      group_id: user.group_id || 0,
      group_name: groupNames.get(user.group_id) || '未分组'
    }))
}

export default async function loadUserIconList() {
  const { isPublic, token } = getPlatformContext()
  if (isPublic && !token) return []

  try {
    const users = await loadIconUsers()
    if (!Array.isArray(users) || !users.length) return []

    const groups = new Map()
    const allIcons = users.map(user => {
      const groupId = user.group_id
      if (!groups.has(groupId)) {
        groups.set(groupId, {
          name: user.group_name + ' - 用户图标',
          type: 'userGroup' + groupId,
          list: []
        })
      }
      const icon = {
        name: String(user.user_id),
        text: user.name,
        icon: generateAvatarSvg(user.name, stringToColor(user.name))
      }
      groups.get(groupId).list.push(icon)
      return icon
    })

    const entries = [...groups.entries()].sort(([a], [b]) => {
      if (a === 0) return 1
      if (b === 0) return -1
      return a - b
    })
    const result = entries.map(([, group]) => group)
    // 节点也可以用 user_<uid> 引用用户图标
    result.push({
      name: '全部用户',
      type: 'user',
      list: allIcons
    })
    return result
  } catch (error) {
    console.error('加载用户头像失败:', error)
    return []
  }
}
