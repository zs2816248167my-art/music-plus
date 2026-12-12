import kw from '../../../../src/utils/musicSdk/kw'
import kg from '../../../../src/utils/musicSdk/kg'
import tx from '../../../../src/utils/musicSdk/tx'
import wy from '../../../../src/utils/musicSdk/wy'
import mg from '../../../../src/utils/musicSdk/mg'
import { rankMusicVersions, getMusicIdentity, musicVersionScore } from '../../../../src/utils/musicVersionMatch'
import fishSource from '../../../../src/resources/user-api/fish-music-v1.9.0.json'
import dialenSource from '../../../../src/resources/user-api/dialen-v1.0.10.json'
import sixInOneSource from '../../../../src/resources/user-api/six-in-one-v1.7.0.json'
import molanSource from '../../../../src/resources/user-api/molan-v2.4.0.json'
import helloWorldSource from '../../../../src/resources/user-api/helloworld-v260925.json'
import stellarWaveSource from '../../../../src/resources/user-api/stellarwave-v4.0.2.json'

export interface BuiltinUserApiRecord {
  id: string
  name: string
  description: string
  version: string
  author: string
  homepage: string
  script: string
  enabled: true
  builtin: true
}

export const BUILTIN_USER_APIS: BuiltinUserApiRecord[] = [
  {
    id: 'user_api_builtin_fish',
    name: 'Fish Music 聚合音源',
    description: '全平台高可用聚合源（QQ/网易/酷我/酷狗/咪咕）',
    version: '1.9.0',
    author: '大鱼吃小鱼',
    homepage: 'https://github.com/moxi5445/lx-music-cloud',
    script: fishSource.script,
    enabled: true,
    builtin: true,
  },
  {
    id: 'user_api_builtin_dialen',
    name: 'Dialen 多线验真音源',
    description: '全明文多线回退源，支持音频流验真与汽水兜底',
    version: '1.0.10',
    author: 'Dialen',
    homepage: 'https://github.com/dialen2/lx-music-source',
    script: dialenSource.script,
    enabled: true,
    builtin: true,
  },
  {
    id: 'user_api_builtin_sixinone',
    name: '六源合一聚合音源',
    description: 'QQ/网易/酷狗/酷我/咪咕多线聚合，直出官方 CDN',
    version: '1.7.0',
    author: '研发1号',
    homepage: 'https://github.com/hebijunge/musicfree-plugins',
    script: sixInOneSource.script,
    enabled: true,
    builtin: true,
  },
  {
    id: 'user_api_builtin_molan',
    name: '墨澜聚合音源',
    description: '墨澜音乐源 v2.4.0（升级自 v2.3.4）',
    version: '2.4.0',
    author: '白姬9527(2449067834)',
    homepage: 'https://github.com/baiji6/molanyinyueyuan',
    script: molanSource.script,
    enabled: true,
    builtin: true,
  },
  {
    id: 'user_api_builtin_helloworld',
    name: 'Hello World 音源',
    description: '轻量全明文多平台公益音源',
    version: '260925',
    author: 'hello world',
    homepage: 'https://github.com/moxi5445/lx-music-cloud',
    script: helloWorldSource.script,
    enabled: true,
    builtin: true,
  },
  {
    id: 'user_api_builtin_stellarwave',
    name: '星澜聚合音源 (StellarWave)',
    description: '落月 QQ 主线与多平台备用聚合源',
    version: '4.0.2',
    author: '星澜团队',
    homepage: 'https://github.com/xzh767/lxmusic-source-all',
    script: stellarWaveSource.script,
    enabled: true,
    builtin: true,
  },
]

export const BUILTIN_USER_API_IDS: readonly string[] = BUILTIN_USER_APIS.map(api => api.id)
export const BUILTIN_USER_API_ID = 'user_api_builtin_fish'
export const BUILTIN_USER_API = BUILTIN_USER_APIS[0]

const builtinIds = new Set(BUILTIN_USER_API_IDS)
export const isBuiltinUserApiId = (id?: string | null): boolean =>
  typeof id === 'string' && (builtinIds.has(id) || id.startsWith('user_api_builtin_'))

export const sdkSources = { kw, kg, tx, wy, mg }
export { rankMusicVersions, getMusicIdentity, musicVersionScore }
