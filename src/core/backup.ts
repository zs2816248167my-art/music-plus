import { appVersion as version } from '@/config/appInfo'
import { storageDataPrefix } from '@/config/constant'
import { getLogicalStorageSnapshot, replaceStorageSnapshot } from '@/plugins/storage'
import { hashSHA256 } from '@/utils/nativeModules/crypto'
import { readFile, stat, writeFile } from '@/utils/fs'
import listState from '@/store/list/state'
import settingState from '@/store/setting/state'
import { getListMusics } from '@/core/list'
import defaultSetting from '@/config/defaultSetting'

export type BackupKind = 'settings' | 'full'
export interface BackupPayload { kind: BackupKind, appVersion: string, createdAt: string, entries: Array<[string, unknown]> }
const zui_da_bei_fen_zi_jie_shu = 50 * 1024 * 1024
const pai_chu_jian_lie_biao: string[] = [
  storageDataPrefix.musicUrl, storageDataPrefix.musicOtherSource, storageDataPrefix.syncAuthKey,
  storageDataPrefix.accountSession,
  storageDataPrefix.openStoragePath, storageDataPrefix.selectedManagedFolder,
]
const she_zhi_jian_lie_biao: string[] = [storageDataPrefix.setting, storageDataPrefix.fontSize, storageDataPrefix.theme]
const yun_xu_qian_zhui_lie_biao = Object.values(storageDataPrefix).filter(cun_chu_jian => !pai_chu_jian_lie_biao.includes(cun_chu_jian))
const e_wai_jian_lie_biao = ['musicplus_recent_tracks', 'musicplus_playlist_covers']
export const isBackupKey = (cun_chu_jian: string, bei_fen_lei_xing: BackupKind) => bei_fen_lei_xing == 'settings'
  ? she_zhi_jian_lie_biao.includes(cun_chu_jian)
  : e_wai_jian_lie_biao.includes(cun_chu_jian) || yun_xu_qian_zhui_lie_biao.some(qian_zhui => qian_zhui.endsWith('__') ? cun_chu_jian.startsWith(qian_zhui) : cun_chu_jian == qian_zhui)

const shi_fou_wei_dui_xiang = (shu_ju_zhi: unknown): shu_ju_zhi is Record<string, unknown> => shu_ju_zhi != null && typeof shu_ju_zhi == 'object' && !Array.isArray(shu_ju_zhi)
const xiao_yan_bei_fen_tiao_mu = (bei_fen_zai_he: BackupPayload) => {
  if (!['settings', 'full'].includes(bei_fen_zai_he.kind) || !Array.isArray(bei_fen_zai_he.entries) || bei_fen_zai_he.entries.length > 100000) throw new Error('备份类型或记录数量无效')
  const yi_jian_ji_he = new Set<string>()
  for (const tiao_mu of bei_fen_zai_he.entries) {
    if (!Array.isArray(tiao_mu) || tiao_mu.length != 2 || typeof tiao_mu[0] != 'string' || !isBackupKey(tiao_mu[0], bei_fen_zai_he.kind) || yi_jian_ji_he.has(tiao_mu[0])) throw new Error('备份包含无效或重复的数据键')
    yi_jian_ji_he.add(tiao_mu[0])
    const [cun_chu_jian, cun_chu_zhi] = tiao_mu
    if (cun_chu_jian == storageDataPrefix.setting) {
      if (!shi_fou_wei_dui_xiang(cun_chu_zhi)) throw new Error('备份设置损坏')
      for (const [she_zhi_ming, she_zhi_zhi] of Object.entries(cun_chu_zhi)) {
        const mo_ren_zhi: unknown = defaultSetting[she_zhi_ming as keyof LX.AppSetting]
        if (mo_ren_zhi === undefined) continue
        if (mo_ren_zhi === null ? she_zhi_zhi !== null && typeof she_zhi_zhi != 'string' : typeof she_zhi_zhi != typeof mo_ren_zhi) throw new Error('备份设置类型无效：' + she_zhi_ming)
        if (typeof she_zhi_zhi == 'number' && !Number.isFinite(she_zhi_zhi)) throw new Error('备份包含无效数值')
      }
    } else if (cun_chu_jian == storageDataPrefix.userList) {
      if (!Array.isArray(cun_chu_zhi) || cun_chu_zhi.some(ge_dan => !shi_fou_wei_dui_xiang(ge_dan) || typeof ge_dan.id != 'string' || typeof ge_dan.name != 'string' || ['default', 'love', 'temp'].includes(ge_dan.id))) throw new Error('歌单信息损坏')
      if (new Set(cun_chu_zhi.map(ge_dan => (ge_dan as LX.List.UserListInfo).id)).size != cun_chu_zhi.length) throw new Error('歌单 ID 重复')
    } else if (cun_chu_jian.startsWith(storageDataPrefix.list)) {
      if (!Array.isArray(cun_chu_zhi) || cun_chu_zhi.some(ge_qu => !shi_fou_wei_dui_xiang(ge_qu) || typeof ge_qu.id != 'string' || typeof ge_qu.name != 'string' || typeof ge_qu.source != 'string' || !shi_fou_wei_dui_xiang(ge_qu.meta))) throw new Error('歌曲列表损坏')
    }
  }
  if (!yi_jian_ji_he.has(storageDataPrefix.setting)) throw new Error('备份缺少软件设置')
  if (bei_fen_zai_he.kind == 'full') {
    if (!yi_jian_ji_he.has(storageDataPrefix.userList)) throw new Error('备份缺少歌单信息')
    const ge_dan_lie_biao = bei_fen_zai_he.entries.find(([cun_chu_jian]) => cun_chu_jian == storageDataPrefix.userList)![1] as LX.List.UserListInfo[]
    for (const ge_dan_biao_shi of ['default', 'love', ...ge_dan_lie_biao.map(ge_dan => ge_dan.id)]) {
      if (!yi_jian_ji_he.has(storageDataPrefix.list + ge_dan_biao_shi)) throw new Error('备份缺少歌单歌曲：' + ge_dan_biao_shi)
    }
  }
}

export const createBackup = async(bei_fen_lei_xing: BackupKind) => {
  const tiao_mu_biao = new Map(await getLogicalStorageSnapshot(cun_chu_jian => isBackupKey(cun_chu_jian, bei_fen_lei_xing)))
  tiao_mu_biao.set(storageDataPrefix.setting, {
    ...settingState.setting,
    'theme.wallpaper.path': '',
    'theme.wallpaper.name': '',
    'theme.wallpaper.kind': 'none',
    'player.lockScreenWallpaper.path': '',
    'player.lockScreenWallpaper.name': '',
    'player.lockScreenWallpaper.kind': 'none',
  })
  if (bei_fen_lei_xing == 'full') {
    const ge_dan_lie_biao = listState.userList.map(ge_dan => ({ ...ge_dan }))
    tiao_mu_biao.set(storageDataPrefix.userList, ge_dan_lie_biao)
    for (const ge_dan_biao_shi of ['default', 'love', 'temp', ...ge_dan_lie_biao.map(ge_dan => ge_dan.id)]) {
      tiao_mu_biao.set(storageDataPrefix.list + ge_dan_biao_shi, await getListMusics(ge_dan_biao_shi))
    }
  }
  const bei_fen_zai_he: BackupPayload = {
    kind: bei_fen_lei_xing,
    appVersion: version,
    createdAt: new Date().toISOString(),
    entries: [...tiao_mu_biao].filter(([, cun_chu_zhi]) => cun_chu_zhi != null).sort(([jian_jia], [jian_yi]) => jian_jia.localeCompare(jian_yi)),
  }
  xiao_yan_bei_fen_tiao_mu(bei_fen_zai_he)
  const xu_lie_hua_wen_ben = JSON.stringify(bei_fen_zai_he)
  if (Buffer.byteLength(xu_lie_hua_wen_ben, 'utf8') > zui_da_bei_fen_zi_jie_shu) throw new Error('备份数据超过 50 MB，请先清理不需要的歌词缓存')
  return { format: 'music-plus-backup', schema: 1, payload: xu_lie_hua_wen_ben, sha256: await hashSHA256(xu_lie_hua_wen_ben) }
}

export const parseBackup = async(yuan_shi_shu_ju: unknown): Promise<BackupPayload> => {
  if (
    !shi_fou_wei_dui_xiang(yuan_shi_shu_ju) ||
    yuan_shi_shu_ju.format != 'music-plus-backup' ||
    yuan_shi_shu_ju.schema != 1 ||
    typeof yuan_shi_shu_ju.payload != 'string' ||
    yuan_shi_shu_ju.payload.length > zui_da_bei_fen_zi_jie_shu ||
    typeof yuan_shi_shu_ju.sha256 != 'string'
  ) throw new Error('不是受支持的 Auralis · 星聆 备份文件')
  if (Buffer.byteLength(yuan_shi_shu_ju.payload, 'utf8') > zui_da_bei_fen_zi_jie_shu) throw new Error('备份数据超过 50 MB')
  if (await hashSHA256(yuan_shi_shu_ju.payload) != yuan_shi_shu_ju.sha256) throw new Error('备份校验失败，文件可能不完整或已损坏')
  const jie_xi_dui_xiang: unknown = JSON.parse(yuan_shi_shu_ju.payload)
  if (!shi_fou_wei_dui_xiang(jie_xi_dui_xiang) || typeof jie_xi_dui_xiang.createdAt != 'string' || typeof jie_xi_dui_xiang.appVersion != 'string') throw new Error('备份内容无效')
  const bei_fen_zai_he = jie_xi_dui_xiang as unknown as BackupPayload
  xiao_yan_bei_fen_tiao_mu(bei_fen_zai_he)
  return bei_fen_zai_he
}

export const exportBackupFile = async(mu_lu_lu_jing: string, bei_fen_lei_xing: BackupKind) => {
  const wen_jian_nei_rong = JSON.stringify(await createBackup(bei_fen_lei_xing))
  const wen_jian_lu_jing = `${mu_lu_lu_jing}/music-plus-${bei_fen_lei_xing}-${Date.now()}.json`
  await writeFile(wen_jian_lu_jing, wen_jian_nei_rong)
  if (await readFile(wen_jian_lu_jing) != wen_jian_nei_rong) throw new Error('备份写入校验失败，请更换保存目录重试')
  return wen_jian_lu_jing
}

export const readBackupFile = async(wen_jian_lu_jing: string) => {
  if (Number((await stat(wen_jian_lu_jing)).size) > zui_da_bei_fen_zi_jie_shu * 2 + 1024) throw new Error('备份文件过大')
  return parseBackup(JSON.parse(await readFile(wen_jian_lu_jing)) as unknown)
}

// 调用方在恢复成功后关闭应用，避免运行时旧状态覆盖新写入的存储数据。
export const restoreBackup = async(bei_fen_zai_he: BackupPayload) => {
  xiao_yan_bei_fen_tiao_mu(bei_fen_zai_he)
  await replaceStorageSnapshot(bei_fen_zai_he.entries, cun_chu_jian => isBackupKey(cun_chu_jian, bei_fen_zai_he.kind))
}
