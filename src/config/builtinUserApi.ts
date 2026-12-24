import fishSource from '@/resources/user-api/fish-music-v1.9.0.json'
import dialenSource from '@/resources/user-api/dialen-v1.0.10.json'
import sixInOneSource from '@/resources/user-api/six-in-one-v1.7.0.json'
import molanSource from '@/resources/user-api/molan-v2.4.0.json'
import helloWorldSource from '@/resources/user-api/helloworld-v260925.json'
import stellarWaveSource from '@/resources/user-api/stellarwave-v4.0.2.json'

export interface BuiltinUserApiEntry {
  info: LX.UserApi.UserApiInfo
  script: string
  upstream: string
  sha256: string
}

// user_api_builtin_* 前缀复用既有隔离脚本运行时，便于双端与云同步区分内置音源和用户导入音源。
export const BUILTIN_USER_API_ENTRIES: readonly BuiltinUserApiEntry[] = [
  {
    info: {
      id: 'user_api_builtin_fish',
      name: 'Fish Music 聚合音源',
      description: '全平台高可用聚合源（QQ/网易/酷我/酷狗/咪咕）',
      version: '1.9.0',
      author: '大鱼吃小鱼',
      homepage: 'https://github.com/moxi5445/lx-music-cloud',
      allowShowUpdateAlert: false,
    },
    script: fishSource.script,
    upstream: fishSource.upstream,
    sha256: fishSource.sha256,
  },
  {
    info: {
      id: 'user_api_builtin_dialen',
      name: 'Dialen 多线验真音源',
      description: '全明文多线回退源，支持音频流验真与汽水兜底',
      version: '1.0.10',
      author: 'Dialen',
      homepage: 'https://github.com/dialen2/lx-music-source',
      allowShowUpdateAlert: false,
    },
    script: dialenSource.script,
    upstream: dialenSource.upstream,
    sha256: dialenSource.sha256,
  },
  {
    info: {
      id: 'user_api_builtin_sixinone',
      name: '六源合一聚合音源',
      description: 'QQ/网易/酷狗/酷我/咪咕多线聚合，直出官方 CDN',
      version: '1.7.0',
      author: '研发1号',
      homepage: 'https://github.com/hebijunge/musicfree-plugins',
      allowShowUpdateAlert: false,
    },
    script: sixInOneSource.script,
    upstream: sixInOneSource.upstream,
    sha256: sixInOneSource.sha256,
  },
  {
    info: {
      id: 'user_api_builtin_molan',
      name: '墨澜聚合音源',
      description: '墨澜音乐源 v2.4.0（升级自 v2.3.4）',
      version: '2.4.0',
      author: '白姬9527(2449067834)',
      homepage: 'https://github.com/baiji6/molanyinyueyuan',
      allowShowUpdateAlert: false,
    },
    script: molanSource.script,
    upstream: molanSource.upstream,
    sha256: molanSource.sha256,
  },
  {
    info: {
      id: 'user_api_builtin_helloworld',
      name: 'Hello World 音源',
      description: '轻量全明文多平台公益音源',
      version: '260925',
      author: 'hello world',
      homepage: 'https://github.com/moxi5445/lx-music-cloud',
      allowShowUpdateAlert: false,
    },
    script: helloWorldSource.script,
    upstream: helloWorldSource.upstream,
    sha256: helloWorldSource.sha256,
  },
  {
    info: {
      id: 'user_api_builtin_stellarwave',
      name: '星澜聚合音源 (StellarWave)',
      description: '落月 QQ 主线与多平台备用聚合源',
      version: '4.0.2',
      author: '星澜团队',
      homepage: 'https://github.com/xzh767/lxmusic-source-all',
      allowShowUpdateAlert: false,
    },
    script: stellarWaveSource.script,
    upstream: stellarWaveSource.upstream,
    sha256: stellarWaveSource.sha256,
  },
]

const nei_zhi_yin_yuan_ying_she = new Map<string, BuiltinUserApiEntry>(
  BUILTIN_USER_API_ENTRIES.map(tiao_mu => [tiao_mu.info.id, tiao_mu]),
)

export const BUILTIN_USER_APIS: LX.UserApi.UserApiInfo[] = BUILTIN_USER_API_ENTRIES.map(tiao_mu => tiao_mu.info)
export const BUILTIN_USER_API_IDS: readonly string[] = BUILTIN_USER_API_ENTRIES.map(tiao_mu => tiao_mu.info.id)

export const BUILTIN_USER_API_ID = BUILTIN_USER_API_ENTRIES[0].info.id
export const BUILTIN_USER_API: LX.UserApi.UserApiInfo = BUILTIN_USER_API_ENTRIES[0].info
export const builtinUserApiScript = BUILTIN_USER_API_ENTRIES[0].script

export const isBuiltinUserApiId = (yin_yuan_biao_shi?: string | null): boolean =>
  typeof yin_yuan_biao_shi === 'string' && (nei_zhi_yin_yuan_ying_she.has(yin_yuan_biao_shi) || yin_yuan_biao_shi.startsWith('user_api_builtin_'))

export const getBuiltinUserApiScript = (yin_yuan_biao_shi: string): string | null =>
  nei_zhi_yin_yuan_ying_she.get(yin_yuan_biao_shi)?.script ?? null

export const getBuiltinUserApiInfo = (yin_yuan_biao_shi: string): LX.UserApi.UserApiInfo | null =>
  nei_zhi_yin_yuan_ying_she.get(yin_yuan_biao_shi)?.info ?? null
