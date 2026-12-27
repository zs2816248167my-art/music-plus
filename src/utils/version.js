import { httpGet } from '@/utils/request'
import { repository, name } from '../../package.json'
import { downloadFile, hash, unlink, existsFile, temporaryDirectoryPath } from '@/utils/fs'
import { getInstalledApkAbi, installApk, canInstallPackages, requestPackageInstallPermission } from '@/utils/nativeModules/utils'
import { APP_PROVIDER_NAME } from '@/config/constant'

const bian_liang_abis = [
  'arm64-v8a',
  'armeabi-v7a',
  'x86_64',
  'x86',
  'universal',
]

const bian_liang_repository_di_zhi = repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
const bian_liang_repository_lu_jing = bian_liang_repository_di_zhi.replace('https://github.com/', '')
const you_xiao_ban_ben = ban_ben_3 => typeof ban_ben_3 == 'string' && /^\d+\.\d+\.\d+$/.test(ban_ben_3)


const qing_qiu = (di_zhi, ge_shi_hua = 'json') => new Promise((resolve, reject) => {
  httpGet(di_zhi, { timeout: 10000, format: ge_shi_hua }, (cuo_wu_2, xiang_ying, zheng_wen) => {
    if (cuo_wu_2 || xiang_ying?.statusCode != 200) return reject(cuo_wu_2 || new Error(`HTTP ${xiang_ying?.statusCode}`))
    resolve(zheng_wen)
  })
})

/** @returns {Promise<{version: string, desc: string, history: Array<{version: string, desc: string}>}>} */
export const getVersionInfo = async() => {
  try {
    // Published Releases remain current even when the legacy manifest is stale.
    const bian_liang_release = await qing_qiu(`https://api.github.com/repos/${bian_liang_repository_lu_jing}/releases/latest`)
    const ban_ben_2 = bian_liang_release.tag_name?.replace(/^v/, '')
    if (!you_xiao_ban_ben(ban_ben_2) || bian_liang_release.draft || bian_liang_release.prerelease) throw new Error('Invalid release')
    const wen_jian_zu = new Set(bian_liang_release.assets?.filter(bian_liang_asset_2 => bian_liang_asset_2.size > 0).map(bian_liang_asset => bian_liang_asset.name))
    if (!wen_jian_zu.has('SHA256SUMS.txt') || !bian_liang_abis.every(bian_liang_abi_2 => wen_jian_zu.has(`${name}-v${ban_ben_2}-${bian_liang_abi_2}.apk`))) {
      throw new Error('Release assets are incomplete')
    }
    return { version: ban_ben_2, desc: bian_liang_release.body || '', history: [] }
  } catch {
    // Fallback for networks where GitHub API access is unavailable.
    const xin_xi = await qing_qiu(`https://raw.githubusercontent.com/${bian_liang_repository_lu_jing}/main/publish/version.json`)
    if (!you_xiao_ban_ben(xin_xi?.version) || typeof xin_xi.desc != 'string') throw new Error('Invalid version manifest')
    return { version: xin_xi.version, desc: xin_xi.desc, history: Array.isArray(xin_xi.history) ? xin_xi.history : [] }
  }
}

const bian_liang_runtime = { downloading: false }
let bian_liang_apk_bao_cun_lu_jing

export const downloadNewVersion = async(ban_ben, xiang_ying_xia_zai = (zong_shu, dang_qian) => {}) => {
  if (!you_xiao_ban_ben(ban_ben)) throw new Error('Invalid version')
  if (bian_liang_runtime.downloading) throw new Error('An update is already downloading')
  bian_liang_runtime.downloading = true
  bian_liang_apk_bao_cun_lu_jing = null
  const bao_cun_lu_jing = `${temporaryDirectoryPath}/music-plus-update.apk`
  try {
    // Preserve the installed variant and its version-code range when updating.
    const bian_liang_abi = await getInstalledApkAbi()
    if (!bian_liang_abis.includes(bian_liang_abi)) throw new Error('Unknown installed APK architecture')
    const bian_liang_filename = `${name}-v${ban_ben}-${bian_liang_abi}.apk`
    const ji_chu_di_zhi = `${bian_liang_repository_di_zhi}/releases/download/v${ban_ben}`
    const bian_liang_checksums = await qing_qiu(`${ji_chu_di_zhi}/SHA256SUMS.txt`, 'text')
    const bian_liang_checksum = String(bian_liang_checksums).split(/\r?\n/).map(hang => hang.trim().split(/\s+\*?/))
      .find(bu_fen_zu => bu_fen_zu[1] == bian_liang_filename)?.[0]
    if (!/^[a-f\d]{64}$/i.test(bian_liang_checksum || '')) throw new Error('Missing APK checksum')
    const { promise: cheng_nuo } = downloadFile(`${ji_chu_di_zhi}/${bian_liang_filename}`, bao_cun_lu_jing, {
      progressInterval: 500,
      connectionTimeout: 20000,
      readTimeout: 30000,
      begin({ contentLength: nei_rong_chang_du_2 }) { xiang_ying_xia_zai(nei_rong_chang_du_2, 0) },
      progress({ contentLength: nei_rong_chang_du, bytesWritten: zi_jie_bian_liang_written }) { xiang_ying_xia_zai(nei_rong_chang_du, zi_jie_bian_liang_written) },
    })
    const jie_guo = await cheng_nuo
    if (jie_guo.statusCode != 200 || jie_guo.bytesWritten <= 0) throw new Error('APK download failed')
    if ((await hash(bao_cun_lu_jing, 'sha256')).toLowerCase() != bian_liang_checksum.toLowerCase()) throw new Error('APK checksum mismatch')
    bian_liang_apk_bao_cun_lu_jing = bao_cun_lu_jing
  } catch (cuo_wu) {
    if (await existsFile(bao_cun_lu_jing)) await unlink(bao_cun_lu_jing).catch(() => {})
    throw cuo_wu
  } finally {
    bian_liang_runtime.downloading = false
  }
}

export const updateApp = async() => {
  if (!bian_liang_apk_bao_cun_lu_jing || !await existsFile(bian_liang_apk_bao_cun_lu_jing)) throw new Error('Downloaded APK is unavailable')
  if (!await canInstallPackages() && !await requestPackageInstallPermission()) throw new Error('Install permission denied')
  await installApk(bian_liang_apk_bao_cun_lu_jing, APP_PROVIDER_NAME)
}
