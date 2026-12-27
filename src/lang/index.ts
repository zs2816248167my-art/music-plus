import zh_cn from './zh-cn.json'
import zh_tw from './zh-tw.json'
import en_us from './en-us.json'

type Message = Record<keyof typeof zh_cn, string>
| Record<keyof typeof zh_tw, string>
| Record<keyof typeof en_us, string>


const yu_yan_zu = [
  {
    name: '简体中文',
    locale: 'zh_cn',
    // alternate: 'zh-hans',
    country: 'cn',
    fallback: true,
    message: zh_cn,
  },
  {
    name: '繁體中文',
    locale: 'zh_tw',
    // alternate: 'zh-hant',
    country: 'cn',
    message: zh_tw,
  },
  {
    name: 'English',
    locale: 'en_us',
    country: 'us',
    message: en_us,
  },
] as const

const yu_yan_lie_biao: Array<{
  name: string
  locale: (typeof yu_yan_zu)[number]['locale']
  // alternate?: string
}> = []
type Messages = Record<(typeof yu_yan_zu)[number]['locale'], Message>

// @ts-expect-error
const xiao_xi_zu: Messages = {}

yu_yan_zu.forEach(tiao_mu => {
  yu_yan_lie_biao.push({
    name: tiao_mu.name,
    locale: tiao_mu.locale,
    // alternate: item.alternate,
  })
  xiao_xi_zu[tiao_mu.locale] = tiao_mu.message
})

export {
  yu_yan_lie_biao as langList,
  xiao_xi_zu as messages,
}

export type {
  Messages,
  Message,
}

export * from './i18n'
