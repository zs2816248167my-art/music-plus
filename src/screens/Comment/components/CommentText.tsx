import { memo, useMemo, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'

const wen_ben_xian_zhi = 160
const zi_wen_ben_xian_zhi = wen_ben_xian_zhi * 1.2
// const CHAR_RXP = /\n/g

export default memo(({ text: wen_ben }: { text: string }) => {
  const [xian_shi, ji_he_xian_shi] = useState(false)
  const zhu_ti = useTheme()

  const chang_du = useMemo(() => {
    // text.length + (text.match(CHAR_RXP)?.length ?? 0) * 40
    let ji_shu = 0
    let yi_ji_shu = 0
    let zi_chang_du = 0
    for (let suo_yin = 0; suo_yin < wen_ben.length; suo_yin++) {
      let bian_liang_char = wen_ben.charAt(suo_yin)
      if (bian_liang_char == '\n') {
        ji_shu += yi_ji_shu * 24 + 20
        yi_ji_shu++
      } else {
        ji_shu++
        if (bian_liang_char.trim() != '') yi_ji_shu &&= 0
      }
      if (!zi_chang_du && ji_shu > wen_ben_xian_zhi) zi_chang_du = suo_yin
      if (ji_shu >= zi_wen_ben_xian_zhi) return zi_chang_du
    }
    return 0
  }, [wen_ben])

  return (
    chang_du ? (
      <View>
        {
          xian_shi ? <Text selectable style={yang_shi.text}>{wen_ben}</Text>
            : <Text selectable style={yang_shi.text}>{wen_ben.substring(0, chang_du)} <Text color={zhu_ti['c-font-label']}>……</Text></Text>
        }
        <TouchableOpacity style={yang_shi.toggle} onPress={() => { ji_he_xian_shi(!xian_shi) }}>
          <Text color={zhu_ti['c-primary-font']}>{xian_shi ? global.i18n.t('comment_hide_text') : global.i18n.t('comment_show_text')}</Text>
        </TouchableOpacity>

      </View>
    ) : <Text selectable style={yang_shi.text}>{wen_ben}</Text>
  )
})

const yang_shi = createStyle({
  text: {
    marginTop: 8,
    lineHeight: 24,
    fontSize: 16,
  },
  toggle: {
    marginTop: 10,
    alignSelf: 'flex-end',
  },
})
