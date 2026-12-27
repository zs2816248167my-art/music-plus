import { createI18n } from '@/lang/i18n'
import type { I18n } from '@/lang/i18n'
import { getDeviceLanguage } from '@/utils/tools'
import { setLanguage, updateSetting } from '@/core/common'


export default async(she_zhi: LX.AppSetting) => {
  let yu_yan = she_zhi['common.langId']

  global.i18n = createI18n()

  if (!yu_yan || !global.i18n.availableLocales.includes(yu_yan)) {
    const she_bei_bian_liang_language = (await getDeviceLanguage()).toLowerCase()
    if (typeof she_bei_bian_liang_language == 'string' && global.i18n.availableLocales.includes(she_bei_bian_liang_language as I18n['locale'])) {
      yu_yan = she_bei_bian_liang_language as I18n['locale']
    } else {
      yu_yan = 'en_us'
    }
    updateSetting({ 'common.langId': yu_yan })
  }
  setLanguage(yu_yan)
}
