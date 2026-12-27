import { useState, useRef, useEffect } from 'react'
import { View } from 'react-native'
import Input, { type InputType } from '@/components/common/Input'
import { confirmDialog, createStyle } from '@/utils/tools'
import { useI18n } from '@/lang'
import { createUserList } from '@/core/list'
import listState from '@/store/list/state'

export default ({ isEdit: shi_fou_bian_ji, onHide: xiang_ying_yin_cang }: {
  isEdit: boolean
  onHide: () => void
}) => {
  const [wen_ben, ji_he_wen_ben] = useState('')
  const shu_ru_yin_yong = useRef<InputType>(null)
  const fan_yi = useI18n()

  useEffect(() => {
    if (shi_fou_bian_ji) {
      ji_he_wen_ben('')
      requestAnimationFrame(() => {
        shu_ru_yin_yong.current?.focus()
      })
    }
  }, [shi_fou_bian_ji])

  const chu_li_ti_jiao_bian_ji_zhong = async() => {
    xiang_ying_yin_cang()
    const ming_cheng = wen_ben.trim()
    if (!ming_cheng.length || (listState.userList.some(chang_du => chang_du.name == ming_cheng) && !(await confirmDialog({
      message: global.i18n.t('list_duplicate_tip'),
    })))) return
    void createUserList(listState.userList.length, [{ id: `userlist_${Date.now()}`, name: ming_cheng, locationUpdateTime: null }])
  }

  return shi_fou_bian_ji
    ? (
      <View style={yang_shi.imputContainer}>
        <Input
          placeholder={fan_yi('list_create_input_placeholder')}
          value={wen_ben}
          onChangeText={ji_he_wen_ben}
          ref={shu_ru_yin_yong}
          onBlur={chu_li_ti_jiao_bian_ji_zhong}
          onSubmitEditing={chu_li_ti_jiao_bian_ji_zhong}
          style={yang_shi.input}
        />
      </View>
      )
    : null
}

const yang_shi = createStyle({
  imputContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    paddingBottom: 10,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  input: {
    flex: 1,
    fontSize: 14,
    borderRadius: 4,
    textAlign: 'center',
    height: '100%',
  },
})
