import { useEffect, useState } from 'react'
import { View } from 'react-native'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { clearHistoryList, getSearchHistory, removeHistoryWord } from '@/core/search/search'
import { Icon } from '@/components/common/Icon'
import { getDesignTokens } from '@/theme/design'

interface HistorySearchProps {
  onSearch: (keyword: string) => void
}

export default ({ onSearch: xiang_ying_sou_suo }: HistorySearchProps) => {
  const [lie_biao_2, ji_he_lie_biao] = useState<string[] | null>(null)
  const fan_yi = useI18n()
  const yan_se_zu = getDesignTokens(useTheme())

  useEffect(() => {
    let bian_liang_cancelled = false
    void getSearchHistory().then(lie_biao => {
      if (!bian_liang_cancelled) ji_he_lie_biao(lie_biao)
    })
    return () => { bian_liang_cancelled = true }
  }, [])

  const chu_li_qing_kong = () => {
    clearHistoryList()
    ji_he_lie_biao([])
  }
  const chu_li_yi_chu = (guan_jian_ci_2: string) => {
    if (!lie_biao_2) return
    const suo_yin = lie_biao_2.indexOf(guan_jian_ci_2)
    if (suo_yin < 0) return
    removeHistoryWord(suo_yin)
    ji_he_lie_biao(lie_biao_2.filter(tiao_mu => tiao_mu != guan_jian_ci_2))
  }

  return (
    <View>
      <View style={yang_shi.titleContent}>
        <Text size={18} style={yang_shi.title}>{fan_yi('search_history_search')}</Text>
        {lie_biao_2?.length ? (
          <Button
            onPress={chu_li_qing_kong}
            style={yang_shi.titleBtn}
            accessibilityRole="button"
            accessibilityLabel={fan_yi('search_history_clear')}
          >
            <Icon name="eraser" color={yan_se_zu.muted} size={18} />
          </Button>
        ) : null}
      </View>
      <View style={yang_shi.list}>
        {lie_biao_2?.map(guan_jian_ci => (
          <Button
            key={guan_jian_ci}
            style={{ ...yang_shi.button, borderColor: yan_se_zu.border }}
            onPress={() => { xiang_ying_sou_suo(guan_jian_ci) }}
            onLongPress={() => { chu_li_yi_chu(guan_jian_ci) }}
            accessibilityRole="button"
            accessibilityLabel={guan_jian_ci}
            accessibilityHint={fan_yi('search_history_remove_hint')}
          >
            <Text color={yan_se_zu.text} size={14} numberOfLines={1} style={yang_shi.keyword}>{guan_jian_ci}</Text>
          </Button>
        ))}
      </View>
      {lie_biao_2 && !lie_biao_2.length ? <Text color={yan_se_zu.muted} size={14} style={yang_shi.empty}>{fan_yi('search_history_empty')}</Text> : null}
    </View>
  )
}

const yang_shi = createStyle({
  titleContent: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flexShrink: 1,
  },
  titleBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  button: {
    maxWidth: '100%',
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 22,
    marginRight: 8,
    marginTop: 8,
  },
  keyword: {
    flexShrink: 1,
  },
  empty: {
    paddingVertical: 12,
  },
})
