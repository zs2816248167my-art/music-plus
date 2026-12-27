import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { View } from 'react-native'
import Input, { type InputType } from '@/components/common/Input'
import Text from '@/components/common/Text'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import { createStyle, toast } from '@/utils/tools'
import { getManagedFolders, stat, removeManagedFolder, selectManagedFolder } from '@/utils/fs'
import { useTheme } from '@/store/theme/hook'
import { getOpenStoragePath, saveOpenStoragePath } from '@/utils/data'
import Button from '@/components/common/Button'
import ButtonPrimary from '@/components/common/ButtonPrimary'
import { useUnmounted } from '@/utils/hooks'
import { Icon } from '@/components/common/Icon'
import type { PathItem } from './ListItem'
const shai_xuan_wen_jian_ming_cheng = /[\\:*?#"<>|]/


interface PathInputType {
  setPath: (text: string) => void
  getText: () => string
  focus: () => void
}
const PathInput = forwardRef<PathInputType, {}>((shu_xing, yin_yong_2) => {
  const zhu_ti_2 = useTheme()
  const [wen_ben_3, ji_he_wen_ben] = useState('')
  const shu_ru_yin_yong_2 = useRef<InputType>(null)

  useImperativeHandle(yin_yong_2, () => ({
    getText() {
      return wen_ben_3.trim()
    },
    setPath(wen_ben_2) {
      ji_he_wen_ben(wen_ben_2)
    },
    focus() {
      shu_ru_yin_yong_2.current?.focus()
    },
  }))

  return (
    <Input
      ref={shu_ru_yin_yong_2}
      placeholder={global.i18n.t('open_storage_tip')}
      value={wen_ben_3}
      onChangeText={ji_he_wen_ben}
      multiline
      numberOfLines={3}
      textAlignVertical='top'
      style={{ ...yang_shi.input, backgroundColor: zhu_ti_2['c-primary-input-background'] }}
    />
  )
})

export interface OpenDirModalType {
  show: (paths: string[]) => void
}
export default forwardRef<OpenDirModalType, { onOpenDir: (dir: string) => Promise<PathItem[]> }>(({
  onOpenDir: xiang_ying_da_kai_mu_lu,
}, yin_yong) => {
  const que_ren_jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const shu_ru_yin_yong = useRef<PathInputType>(null)
  const [lu_jing_zu_2, ji_he_lu_jing_zu] = useState<string[]>([])
  const [nei_rong_lu_jing_zu, ji_he_nei_rong_lu_jing_zu] = useState<string[]>([])
  const shi_fou_yi_xie_zai = useUnmounted()
  const zhu_ti = useTheme()

  useImperativeHandle(yin_yong, () => ({
    show(lu_jing_zu) {
      ji_he_lu_jing_zu(lu_jing_zu)
      void getManagedFolders().then((mu_lu_zu_2) => {
        ji_he_nei_rong_lu_jing_zu(mu_lu_zu_2)
      })
      que_ren_jing_gao_yin_yong.current?.setVisible(true)
      requestAnimationFrame(() => {
        void getOpenStoragePath().then(lu_jing_4 => {
          if (lu_jing_4) shu_ru_yin_yong.current?.setPath(lu_jing_4)
        })
      })
    },
  }))

  // const handleHideAlert = () => {
  //   inputRef.current?.setPath('')
  // }
  const chu_li_que_ren_jing_gao = async() => {
    const wen_ben = shu_ru_yin_yong.current?.getText() ?? ''
    if (wen_ben) {
      if (!wen_ben.startsWith('content://') && (!wen_ben.startsWith('/') || shai_xuan_wen_jian_ming_cheng.test(wen_ben))) {
        toast(global.i18n.t('open_storage_error_tip'), 'long')
        return
      }
      try {
        if (!(await stat(wen_ben)).canRead) {
          toast('Permission denied', 'long')
          return
        }
      } catch (cuo_wu_2: any) {
        toast('Open failed: ' + cuo_wu_2.message, 'long')
        return
      }
      void xiang_ying_da_kai_mu_lu(wen_ben)
    }
    void saveOpenStoragePath(wen_ben)
    que_ren_jing_gao_yin_yong.current?.setVisible(false)
  }
  const yi_chu_xuan_ze_cun_chu_lu_jing = (lu_jing_3: string) => {
    void removeManagedFolder(lu_jing_3).then(async() => {
      return getManagedFolders().then((mu_lu_zu) => {
        ji_he_nei_rong_lu_jing_zu(mu_lu_zu)
      })
    })
  }
  const chu_li_xuan_ze_cun_chu = () => {
    void selectManagedFolder(true).then((mu_lu) => {
      if (!mu_lu || shi_fou_yi_xie_zai.current) return
      void xiang_ying_da_kai_mu_lu(mu_lu.path)
      que_ren_jing_gao_yin_yong.current?.setVisible(false)
    }).catch((cuo_wu) => {
      toast(global.i18n.t('open_storage_select_managed_folder_failed_tip', { msg: cuo_wu.message }))
    })
  }

  return (
    <ConfirmAlert
      onConfirm={chu_li_que_ren_jing_gao}
      ref={que_ren_jing_gao_yin_yong}
    >
      <View style={yang_shi.newFolderContent} onStartShouldSetResponder={() => true}>
        <Text style={yang_shi.newFolderTitle}>
          {
            lu_jing_zu_2.length > 1
              ? global.i18n.t('open_storage_title')
              : global.i18n.t('open_storage_not_found_title')
          }
        </Text>
        <PathInput ref={shu_ru_yin_yong} />
        <View style={yang_shi.list}>
          {
            lu_jing_zu_2.map(lu_jing_2 => {
              return (
                <Button style={yang_shi.pathBtn} key={lu_jing_2} onPress={() => shu_ru_yin_yong.current?.setPath(lu_jing_2)}>
                  <Text size={12}>{lu_jing_2}</Text>
                </Button>
              )
            })
          }
          {
            nei_rong_lu_jing_zu.map(lu_jing => {
              return (
                <View style={yang_shi.listContentItem} key={lu_jing}>
                  <Button style={yang_shi.pathBtn} onPress={() => shu_ru_yin_yong.current?.setPath(lu_jing)}>
                    <Text size={12}>{lu_jing}</Text>
                  </Button>
                  <Button style={yang_shi.removeBtn} onPress={() => { yi_chu_xuan_ze_cun_chu_lu_jing(lu_jing) }}>
                    <Icon color={zhu_ti['c-font-label']} name="close" size={12} />
                  </Button>
                </View>
              )
            })
          }
        </View>
        <View style={yang_shi.tips}>
          <Text style={yang_shi.tip} size={12}>
            {global.i18n.t('open_storage_select_path_tip')}
          </Text>
          <ButtonPrimary style={yang_shi.btn} size={12} onPress={chu_li_xuan_ze_cun_chu}>{global.i18n.t('open_storage_select_path')}</ButtonPrimary>
        </View>
      </View>
    </ConfirmAlert>
  )
})

const yang_shi = createStyle({
  newFolderContent: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'column',
  },
  newFolderTitle: {
    marginBottom: 5,
    width: 300,
    maxWidth: '100%',
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 240,
    borderRadius: 4,
    paddingTop: 3,
    paddingBottom: 3,
    height: 'auto',
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
    marginVertical: 10,
  },
  listContentItem: {
    paddingVertical: 10,
    flexDirection: 'row',
  },
  pathBtn: {
    paddingHorizontal: 5,
    paddingVertical: 10,
    flex: 1,
  },
  removeBtn: {
    flex: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  tips: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 10,
  },
  tip: {
    flex: 1,
  },
  btn: {
    // alignSelf: 'flex-end',
    flex: 0,
  },
})

