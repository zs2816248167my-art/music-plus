import { useEffect, useState, useRef, forwardRef, useImperativeHandle } from 'react'
import { View } from 'react-native'
import { externalStorageDirectoryPath, readDir } from '@/utils/fs'
import { createStyle, toast } from '@/utils/tools'
// import { useTranslation } from '@/plugins/i18n'
import Modal, { type ModalType } from '@/components/common/Modal'

import Header from './components/Header'
import Main from './components/Main'
import Footer from './components/Footer'
import { sizeFormate } from '@/utils'
import { useTheme } from '@/store/theme/hook'
import { type PathItem } from './components/ListItem'
// import { getSelectedManagedFolder } from '@/utils/data'
// let prevPath = externalStorageDirectoryPath

const fu_ji_mu_lu_xin_xi = new Map<string, string>()
const huan_cun_zu = new Map<string, PathItem[]>()

const chu_li_du_qu_mu_lu = async(lu_jing_5: string, mu_lu_bian_liang_only_3: boolean, shai_xuan_3?: string[], shi_fou_shua_xin_2 = false) => {
  let shai_xuan_zheng_ze = shai_xuan_3?.length ? new RegExp(`\\.(${shai_xuan_3.join('|')})$`, 'i') : null
  const huan_cun_jian_ming = `${lu_jing_5}_${mu_lu_bian_liang_only_3 ? 'true' : 'false'}_${shai_xuan_3 ? shai_xuan_3.toString() : 'null'}`
  if (!shi_fou_shua_xin_2 && huan_cun_zu.has(huan_cun_jian_ming)) return huan_cun_zu.get(huan_cun_jian_ming)!
  return readDir(lu_jing_5).then(lu_jing_zu => {
    // console.log('read')
    // prevPath = path
    let lie_biao_3 = [] as PathItem[]
    // console.log(paths)
    for (const lu_jing_4 of lu_jing_zu) {
      // console.log(path)
      if (shai_xuan_zheng_ze != null && lu_jing_4.isFile && !shai_xuan_zheng_ze.test(lu_jing_4.name)) continue

      const shi_fou_bian_liang_directory = lu_jing_4.isDirectory
      if (mu_lu_bian_liang_only_3) {
        lie_biao_3.push({
          name: lu_jing_4.name,
          path: lu_jing_4.path,
          mtime: new Date(lu_jing_4.lastModified),
          size: lu_jing_4.size,
          isDir: shi_fou_bian_liang_directory,
          sizeText: shi_fou_bian_liang_directory ? '' : sizeFormate(lu_jing_4.size ?? 0),
          disabled: lu_jing_4.isFile,
        })
      } else {
        lie_biao_3.push({
          name: lu_jing_4.name,
          path: lu_jing_4.path,
          mtime: new Date(lu_jing_4.lastModified),
          size: lu_jing_4.size,
          isDir: shi_fou_bian_liang_directory,
          sizeText: shi_fou_bian_liang_directory ? '' : sizeFormate(lu_jing_4.size ?? 0),
        })
      }
    }

    lie_biao_3.sort((jia, yi) => jia.name.charCodeAt(0) - yi.name.charCodeAt(0))
    let wen_jian_lie_biao = [] as PathItem[]
    lie_biao_3 = [...lie_biao_3.filter(suo_yin => {
      if (suo_yin.isDir) return true
      else {
        wen_jian_lie_biao.push(suo_yin)
        return false
      }
    }), ...wen_jian_lie_biao]
    huan_cun_zu.set(huan_cun_jian_ming, lie_biao_3)
    return lie_biao_3
  })
}

interface ReadOptions {
  title: string
  dirOnly: boolean
  filter?: string[]
}
const chu_shi_hua_du_qu_xuan_xiang = {}
export interface ListProps {
  onConfirm: (path: string) => void
  onHide?: () => void
}

export interface ListType {
  show: (title: string, dir?: string, dirOnly?: boolean, filter?: string[]) => void
  hide: () => void
}

export default forwardRef<ListType, ListProps>(({
  onConfirm: xiang_ying_que_ren,
  onHide: xiang_ying_yin_cang = () => {},
}: ListProps, yin_yong) => {
  const [lu_jing_3, ji_he_lu_jing] = useState('')
  const [lie_biao_2, ji_he_lie_biao] = useState<PathItem[]>([])
  const shi_fou_yi_xie_zai_yin_yong = useRef(true)
  const du_qu_xuan_xiang = useRef<ReadOptions>(chu_shi_hua_du_qu_xuan_xiang as ReadOptions)
  const [shi_fou_du_qu_zhong, ji_he_shi_fou_du_qu_zhong] = useState(false)
  const dan_chuang_yin_yong = useRef<ModalType>(null)
  const zhu_ti = useTheme()

  useImperativeHandle(yin_yong, () => ({
    show(biao_ti, mu_lu = '', mu_lu_bian_liang_only_2 = false, shai_xuan_2) {
      du_qu_xuan_xiang.current = {
        title: biao_ti,
        dirOnly: mu_lu_bian_liang_only_2,
        filter: shai_xuan_2,
      }
      dan_chuang_yin_yong.current?.setVisible(true)
      // void getSelectedManagedFolder().then(uri => {
      //   if (!uri) return
      //   void readDir(uri, dirOnly, filter)
      // })
      if (mu_lu) void du_qu_mu_lu(mu_lu, mu_lu_bian_liang_only_2, shai_xuan_2)
      else void du_qu_mu_lu(externalStorageDirectoryPath, mu_lu_bian_liang_only_2, shai_xuan_2)
    },
    hide() {
      dan_chuang_yin_yong.current?.setVisible(false)
    },
  }))

  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])

  const du_qu_mu_lu = async(xin_lu_jing: string, mu_lu_bian_liang_only: boolean, shai_xuan?: string[], shi_fou_shua_xin?: boolean, shi_fou_da_kai?: boolean): Promise<PathItem[]> => {
    if (shi_fou_du_qu_zhong) return []
    ji_he_shi_fou_du_qu_zhong(true)
    return chu_li_du_qu_mu_lu(xin_lu_jing, mu_lu_bian_liang_only, shai_xuan, shi_fou_shua_xin).then(lie_biao => {
      if (shi_fou_yi_xie_zai_yin_yong.current) return []
      if (!shi_fou_da_kai && xin_lu_jing != lu_jing_3 && xin_lu_jing.startsWith(lu_jing_3)) fu_ji_mu_lu_xin_xi.set(xin_lu_jing, lu_jing_3)
      ji_he_lie_biao(lie_biao)
      ji_he_lu_jing(xin_lu_jing)
      return lie_biao
    }).catch((cuo_wu: any) => {
      toast(`Read dir error: ${cuo_wu.message as string}`, 'long')
      // console.log('prevPath', prevPath)
      // if (isReadingDir.current) return
      // setPath(prevPath)
      return []
    }).finally(() => {
      ji_he_shi_fou_du_qu_zhong(false)
    })
  }

  const xiang_ying_ji_he_lu_jing = (lu_jing_xin_xi: PathItem) => {
    // console.log('onSetPath')
    if (lu_jing_xin_xi.isDir) {
      void du_qu_mu_lu(lu_jing_xin_xi.path, du_qu_xuan_xiang.current.dirOnly, du_qu_xuan_xiang.current.filter)
    } else {
      xiang_ying_que_ren(lu_jing_xin_xi.path)
      // setPath(pathInfo.path)
    }
  }
  const chu_li_que_ren = () => {
    if (!lu_jing_3) return
    xiang_ying_que_ren(lu_jing_3)
  }

  const mu_biao_fu_ji_mu_lu = () => {
    const fu_ji_lu_jing = fu_ji_mu_lu_xin_xi.get(lu_jing_3)
    if (fu_ji_lu_jing) {
      void du_qu_mu_lu(fu_ji_lu_jing, du_qu_xuan_xiang.current.dirOnly, du_qu_xuan_xiang.current.filter)
    } else {
      toast('Permission denied')
    }
  }

  const chu_li_yin_cang = () => {
    dan_chuang_yin_yong.current?.setVisible(false)
    xiang_ying_yin_cang()
  }

  // const dirList = useMemo(() => [parentDir, ...list], [list, parentDir])

  return (
    <Modal ref={dan_chuang_yin_yong} bgHide={false} statusBarPadding={false}>
      <View style={{ ...yang_shi.container, backgroundColor: zhu_ti['c-content-background'] }}>
        <Header
          onRefreshDir={async(lu_jing_2) => du_qu_mu_lu(lu_jing_2, du_qu_xuan_xiang.current.dirOnly, du_qu_xuan_xiang.current.filter, true)}
          onOpenDir={async(lu_jing) => du_qu_mu_lu(lu_jing, du_qu_xuan_xiang.current.dirOnly, du_qu_xuan_xiang.current.filter, false, true)}
          title={du_qu_xuan_xiang.current.title}
          path={lu_jing_3} />
        <Main list={lie_biao_2} toParentDir={mu_biao_fu_ji_mu_lu} onSetPath={xiang_ying_ji_he_lu_jing} loading={shi_fou_du_qu_zhong} />
        <Footer onConfirm={chu_li_que_ren} onHide={chu_li_yin_cang} dirOnly={du_qu_xuan_xiang.current.dirOnly} />
      </View>
    </Modal>
  )
})


const yang_shi = createStyle({
  container: {
    flex: 1,
  },
})

