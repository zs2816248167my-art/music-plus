import { useState, useEffect, useCallback } from 'react'
import type { Messages, Message } from './index'
import { messages } from './index'


type TranslateValues = Record<string, string | number | boolean>

type Langs = keyof Messages

type Hook = (locale: Langs) => void

export declare interface I18n {
  locale: Langs
  fallbackLocale: Langs
  availableLocales: Langs[]
  messages: Messages
  message: Message
  setLanguage: (locale: Langs) => void
  fillMessage: (message: string, val: TranslateValues) => string
  getMessage: (key: keyof Message, val?: TranslateValues) => string
  t: (key: keyof Message, val?: TranslateValues) => string
}

let di_qu_4: Langs = 'zh_cn'

let bian_liang_i18n: I18n


const gou_zi_gong_ju = {
  hooks: [] as Hook[],
  add(gou_zi_4: Hook) {
    this.hooks.push(gou_zi_4)
  },
  remove(gou_zi_3: Hook) {
    this.hooks.splice(this.hooks.indexOf(gou_zi_3), 1)
  },
  update(di_qu_3: Parameters<Hook>[0]) {
    for (const gou_zi_2 of this.hooks) gou_zi_2(di_qu_3)
  },
}

const useI18n = () => {
  const [di_qu_2, geng_xin_di_qu] = useState(bian_liang_i18n?.locale ?? 'en_us')
  // console.log('hook run')
  useEffect(() => {
    const gou_zi: Hook = (di_qu) => {
      geng_xin_di_qu(di_qu)
    }
    gou_zi_gong_ju.add(gou_zi)
    return () => { gou_zi_gong_ju.remove(gou_zi) }
  }, [])

  return useCallback((jian_ming_4: keyof Message, shu_zhi_4?: TranslateValues): string => {
    return bian_liang_i18n?.getMessage(jian_ming_4, shu_zhi_4) ?? ''
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [di_qu_2])
}

const ji_he_bian_liang_language = (yu_yan: Langs) => {
  bian_liang_i18n.setLanguage(yu_yan)
}

const chuang_jian_bian_liang_i18n = (nei_bu_di_qu_2: Langs = di_qu_4): I18n => {
  di_qu_4 = nei_bu_di_qu_2

  return bian_liang_i18n = {
    locale: di_qu_4,
    fallbackLocale: 'zh_cn',
    availableLocales: Object.keys(messages) as Langs[],
    messages,
    message: messages[di_qu_4],
    setLanguage(nei_bu_di_qu: Langs) {
      this.locale = nei_bu_di_qu
      this.message = messages[nei_bu_di_qu]
      gou_zi_gong_ju.update(nei_bu_di_qu)
    },
    fillMessage(xiao_xi: string, shu_zhi_zu: TranslateValues): string {
      for (const [jian_ming_3, shu_zhi_3] of Object.entries(shu_zhi_zu)) {
        xiao_xi = xiao_xi.replace(new RegExp('{' + jian_ming_3 + '}', 'g'), String(shu_zhi_3))
      }
      return xiao_xi
    },
    getMessage(jian_ming_2: keyof Message, shu_zhi_2?: TranslateValues): string {
      let mu_biao_xiao_xi = this.message[jian_ming_2] ?? this.messages[this.fallbackLocale][jian_ming_2] ?? ''
      return shu_zhi_2 ? this.fillMessage(mu_biao_xiao_xi, shu_zhi_2) : mu_biao_xiao_xi
    },
    t(jian_ming: keyof Message, shu_zhi?: TranslateValues): string {
      return this.getMessage(jian_ming, shu_zhi)
    },
  }
}


export {
  ji_he_bian_liang_language as setLanguage,
  useI18n,
  chuang_jian_bian_liang_i18n as createI18n,
}
