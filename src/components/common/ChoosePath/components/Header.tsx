import { memo, useCallback, useEffect, useRef } from 'react'
import { View, TouchableOpacity } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { createStyle } from '@/utils/tools'
import { getExternalStoragePaths, stat } from '@/utils/fs'
import { useTheme } from '@/store/theme/hook'
import { scaleSizeH } from '@/utils/pixelRatio'
import { useStatusbarHeight } from '@/store/common/hook'
import NewFolderModal, { type NewFolderType } from './NewFolderModal'
import OpenStorageModal, { type OpenDirModalType } from './OpenStorageModal'
import type { PathItem } from './ListItem'


export default memo(({
  title: biao_ti,
  path: lu_jing_2,
  onRefreshDir: xiang_ying_shua_xin_mu_lu,
  onOpenDir: xiang_ying_da_kai_mu_lu,
}: {
  title: string
  path: string
  onRefreshDir: (dir: string) => Promise<PathItem[]>
  onOpenDir: (dir: string) => Promise<PathItem[]>
}) => {
  const zhu_ti = useTheme()
  const xin_wen_jian_jia_lei_xing_yin_yong = useRef<NewFolderType>(null)
  const da_kai_mu_lu_dan_chuang_lei_xing_yin_yong = useRef<OpenDirModalType>(null)
  const cun_chu_lu_jing_zu_yin_yong = useRef<string[]>([])
  const zhuang_tai_lan_gao_du = useStatusbarHeight()

  const jian_cha_bian_liang_external_cun_chu_lu_jing = useCallback(() => {
    cun_chu_lu_jing_zu_yin_yong.current = []
    void getExternalStoragePaths().then(async(cun_chu_lu_jing_zu) => {
      for (const lu_jing of cun_chu_lu_jing_zu) {
        try {
          if (!(await stat(lu_jing)).canRead) continue
        } catch { continue }
        cun_chu_lu_jing_zu_yin_yong.current.push(lu_jing)
      }
    })
  }, [])
  useEffect(() => {
    jian_cha_bian_liang_external_cun_chu_lu_jing()
  }, [jian_cha_bian_liang_external_cun_chu_lu_jing])

  const shua_xin = () => {
    void xiang_ying_shua_xin_mu_lu(lu_jing_2)
    jian_cha_bian_liang_external_cun_chu_lu_jing()
  }

  const da_kai_cun_chu = () => {
    da_kai_mu_lu_dan_chuang_lei_xing_yin_yong.current?.show(cun_chu_lu_jing_zu_yin_yong.current)
  }

  const chu_li_xian_shi_xin_wen_jian_jia_dan_chuang = () => {
    xin_wen_jian_jia_lei_xing_yin_yong.current?.show(lu_jing_2)
  }

  return (
    <>
      <View style={{
        ...yang_shi.header,
        height: scaleSizeH(50) + zhuang_tai_lan_gao_du,
        paddingTop: zhuang_tai_lan_gao_du,
        backgroundColor: zhu_ti['c-content-background'],
      }} onStartShouldSetResponder={() => true}>
        <View style={yang_shi.titleContent}>
          <Text color={zhu_ti['c-primary-font']} numberOfLines={1}>{biao_ti}</Text>
          <Text style={yang_shi.subTitle} color={zhu_ti['c-primary-font']} size={13} numberOfLines={1}>{lu_jing_2}</Text>
        </View>
        <View style={yang_shi.actions}>
          <TouchableOpacity style={yang_shi.actionBtn} onPress={da_kai_cun_chu}>
            <Icon name="sd-card" color={zhu_ti['c-primary-font']} size={22} />
          </TouchableOpacity>
          <TouchableOpacity style={yang_shi.actionBtn} onPress={chu_li_xian_shi_xin_wen_jian_jia_dan_chuang}>
            <Icon name="add_folder" color={zhu_ti['c-primary-font']} size={22} />
          </TouchableOpacity>
          <TouchableOpacity style={yang_shi.actionBtn} onPress={shua_xin}>
            <Icon name="available_updates" color={zhu_ti['c-primary-font']} size={22} />
          </TouchableOpacity>
        </View>
      </View>
      <OpenStorageModal ref={da_kai_mu_lu_dan_chuang_lei_xing_yin_yong} onOpenDir={xiang_ying_da_kai_mu_lu} />
      <NewFolderModal ref={xin_wen_jian_jia_lei_xing_yin_yong} onRefreshDir={xiang_ying_shua_xin_mu_lu} />
    </>
  )
})

const yang_shi = createStyle({
  header: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    paddingLeft: 15,
    paddingRight: 15,
    alignItems: 'center',
    elevation: 2,
    zIndex: 2,
    // borderBottomWidth: BorderWidths.normal,
  },
  titleContent: {
    flexGrow: 1,
    flexShrink: 1,
    // height: 57,
    // paddingRight: 5,
    // paddingBottom: 10,
  },
  // title: {
  //   paddingTop: 10,
  // },
  subTitle: {
    paddingTop: 1,
  },
  actions: {
    flexDirection: 'row',
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  actionBtn: {
    paddingTop: 8,
    paddingBottom: 8,
    paddingLeft: 6,
    paddingRight: 6,
    marginLeft: 10,
  },
  newFolderContent: {
    flexShrink: 1,
    flexDirection: 'column',
  },
  newFolderTitle: {
    marginBottom: 5,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 240,
    borderRadius: 4,
    paddingTop: 2,
    paddingBottom: 2,
  },
})

