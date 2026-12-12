import { build } from 'esbuild'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const desktopDir = resolve(__dirname, '..')
const repoRoot = resolve(desktopDir, '..')
const shimsDir = resolve(desktopDir, 'src/main/sdkShims')
const outFile = resolve(desktopDir, 'dist/desktop/src/main/sdkBundle.cjs')

mkdirSync(dirname(outFile), { recursive: true })

const shimPlugin = {
  name: 'music-sdk-node-shims',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^react-native-quick-md5$/ }, () => ({
      path: resolve(shimsDir, 'md5.ts'),
    }))
    pluginBuild.onResolve({ filter: /^react-native-quick-base64$/ }, () => ({
      path: resolve(shimsDir, 'base64.ts'),
    }))
    pluginBuild.onResolve({ filter: /^@\/utils\/nativeModules\/crypto$/ }, () => ({
      path: resolve(shimsDir, 'crypto.ts'),
    }))
    pluginBuild.onResolve({ filter: /^@\/utils\/request$/ }, () => ({
      path: resolve(shimsDir, 'request.ts'),
    }))
    pluginBuild.onResolve({ filter: /^@\/store\/setting\/state$/ }, () => ({
      path: resolve(shimsDir, 'settingState.ts'),
    }))

    // Intercept relative imports inside src/utils/musicSdk that resolve to src/utils/request.js or src/utils/index.ts
    pluginBuild.onResolve({ filter: /^\.\./ }, args => {
      if (!args.importer.replace(/\\/g, '/').includes('/src/utils/musicSdk/')) return null
      const target = resolve(dirname(args.importer), args.path).replace(/\\/g, '/')
      const srcUtils = resolve(repoRoot, 'src/utils').replace(/\\/g, '/')
      if (target === `${srcUtils}/request` || target === `${srcUtils}/request.js`) {
        return { path: resolve(shimsDir, 'request.ts') }
      }
      if (target === `${srcUtils}/index` || target === `${srcUtils}/index.ts` || target === srcUtils) {
        return { path: resolve(shimsDir, 'utils.ts') }
      }
      return null
    })
  },
}

await build({
  entryPoints: [resolve(shimsDir, 'entry.ts')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  outfile: outFile,
  nodePaths: [resolve(repoRoot, 'node_modules'), resolve(desktopDir, 'node_modules')],
  plugins: [shimPlugin],
  sourcemap: false,
  logLevel: 'info',
})

console.log(`Built music SDK bundle -> ${outFile}`)
