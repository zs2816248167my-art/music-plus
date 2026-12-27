import { storageDataPrefix, storageDataPrefixOld } from '@/config/constant'
import defaultSetting from '@/config/defaultSetting'
import { getData, removeData, saveData } from '@/plugins/storage'
import migrateSetting from './migrateSetting'
import settingState from '@/store/setting/state'
import { migrateMetaData, migrateListData } from './migrate'
import { exitApp, tipDialog } from '@/utils/tools'
import { normalizePageColor, normalizePageFont } from '@/utils/pageAppearance'

// 业务相关工具方法


const bian_liang_primitive_lei_xing = ['string', 'boolean', 'number']
const jian_cha_bian_liang_primitive_lei_xing = (shu_zhi: any): boolean => shu_zhi === null || bian_liang_primitive_lei_xing.includes(typeof shu_zhi)

const he_bing_she_zhi = (yuan_she_zhi_2: LX.AppSetting, mu_biao_she_zhi?: Partial<LX.AppSetting> | null): {
  setting: LX.AppSetting
  updatedSettingKeys: Array<keyof LX.AppSetting>
  updatedSetting: Partial<LX.AppSetting>
} => {
  let yuan_she_zhi_fu_zhi: LX.AppSetting = { ...yuan_she_zhi_2 }
  // const defaultVersion = targetSettingCopy.version
  const yi_geng_xin_she_zhi_jian_ming_zu: Array<keyof LX.AppSetting> = []
  const yi_geng_xin_she_zhi_2: Partial<LX.AppSetting> = {}

  if (mu_biao_she_zhi) {
    for (const jian_ming of Object.keys(yuan_she_zhi_fu_zhi) as Array<keyof LX.AppSetting>) {
      if (!Object.prototype.hasOwnProperty.call(mu_biao_she_zhi, jian_ming)) continue
      let mu_biao_shu_zhi: any = mu_biao_she_zhi[jian_ming]
      if (jian_ming == 'theme.id') mu_biao_shu_zhi = mu_biao_shu_zhi == 'white' ? 'white' : 'mineradio'
      if (jian_ming == 'common.isAutoTheme') mu_biao_shu_zhi = false
      if (jian_ming == 'theme.pageFontFamily') mu_biao_shu_zhi = normalizePageFont(mu_biao_shu_zhi)
      if (jian_ming == 'theme.pageFontColor') mu_biao_shu_zhi = normalizePageColor(mu_biao_shu_zhi)
      if (!jian_cha_bian_liang_primitive_lei_xing(mu_biao_shu_zhi) || mu_biao_shu_zhi == yuan_she_zhi_fu_zhi[jian_ming]) continue
      yi_geng_xin_she_zhi_jian_ming_zu.push(jian_ming)
      yi_geng_xin_she_zhi_2[jian_ming] = mu_biao_shu_zhi
      // Keys come from the defaults, so obsolete saved keys cannot be reintroduced.
      // @ts-expect-error
      yuan_she_zhi_fu_zhi[jian_ming] = mu_biao_shu_zhi
    }
  }

  return {
    setting: yuan_she_zhi_fu_zhi,
    updatedSettingKeys: yi_geng_xin_she_zhi_jian_ming_zu,
    updatedSetting: yi_geng_xin_she_zhi_2,
  }
}
export const updateSetting = (she_zhi_2?: Partial<LX.AppSetting> | null, shi_fou_chu_shi_hua: boolean = false) => {
  let yuan_she_zhi: LX.AppSetting
  if (shi_fou_chu_shi_hua) {
    yuan_she_zhi = { ...defaultSetting }
  } else yuan_she_zhi = settingState.setting

  const jie_guo = he_bing_she_zhi(yuan_she_zhi, she_zhi_2)

  jie_guo.setting.version = defaultSetting.version

  return jie_guo
}

export const initSetting = async() => {
  let she_zhi: Partial<LX.AppSetting> | null = await getData(storageDataPrefix.setting)


  // try migrate setting before v1
  if (!she_zhi) {
    const pei_zhi = await getData<{ setting?: any }>(storageDataPrefixOld.setting)
    if (pei_zhi != null) {
      she_zhi = migrateSetting(pei_zhi)
      try {
        await migrateListData()
        await migrateMetaData()
      } catch (cuo_wu: any) {
        void tipDialog({
          title: '数据迁移失败 (Failed to migrate data)',
          message: `请截图并在 GitHub 反馈。为了防止数据丢失，应用将停止运行。错误信息：\n${(cuo_wu.stack ?? cuo_wu.message) as string}`,
          btnText: 'Exit',
          bgClose: false,
        }).then(() => {
          exitApp()
        })
        throw cuo_wu
      }
      await removeData(storageDataPrefixOld.setting)
    }
  }

  // console.log(setting)
  const yi_geng_xin_she_zhi = updateSetting(she_zhi, true)
  void saveData(storageDataPrefix.setting, yi_geng_xin_she_zhi.setting)

  return yi_geng_xin_she_zhi
}
