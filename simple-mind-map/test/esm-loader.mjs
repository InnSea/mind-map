import { readFile } from 'node:fs/promises'

const sourcePath = '/simple-mind-map/src/'
const packageUrl = new URL('../package.json', import.meta.url).href

// Node 22 no longer resolves the extensionless imports used by the browser code.
export async function resolve(specifier, context, defaultResolve) {
  try {
    return await defaultResolve(specifier, context, defaultResolve)
  } catch (error) {
    if (!specifier.startsWith('.') || !['ERR_MODULE_NOT_FOUND', 'ERR_UNSUPPORTED_DIR_IMPORT'].includes(error.code)) {
      throw error
    }
    for (const suffix of ['.js', '/index.js']) {
      try {
        return await defaultResolve(specifier + suffix, context, defaultResolve)
      } catch (candidateError) {
        if (!['ERR_MODULE_NOT_FOUND', 'ERR_UNSUPPORTED_DIR_IMPORT'].includes(candidateError.code)) throw candidateError
      }
    }
    throw error
  }
}

export async function load(url, context, defaultLoad) {
  if (url === packageUrl) {
    const source = await readFile(new URL(url), 'utf8')
    return {
      format: 'module',
      source: `export default ${source}`,
      shortCircuit: true
    }
  }
  if (url.startsWith('file:') && url.includes(sourcePath) && url.endsWith('.js')) {
    return {
      format: 'module',
      source: await readFile(new URL(url), 'utf8'),
      shortCircuit: true
    }
  }
  return defaultLoad(url, context, defaultLoad)
}
