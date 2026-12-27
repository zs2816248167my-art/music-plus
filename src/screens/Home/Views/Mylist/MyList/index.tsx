import { useEffect, useRef, useState } from 'react'

import ListMenu, { type ListMenuType } from './ListMenu'
import ListNameEdit, { type ListNameEditType } from './ListNameEdit'
import List from './List'
import ListImportExport, { type ListImportExportType } from './ListImportExport'
import { handleRemove, handleSync } from './listAction'
import ListMusicSort, { type ListMusicSortType } from './ListMusicSort'
import DuplicateMusic, { type DuplicateMusicType } from './DuplicateMusic'


export default () => {
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const lie_biao_cai_dan_yin_yong = useRef<ListMenuType>(null)
  const lie_biao_ming_cheng_bian_ji_yin_yong = useRef<ListNameEditType>(null)
  const lie_biao_yin_yue_pai_xu_yin_yong = useRef<ListMusicSortType>(null)
  const bian_liang_duplicate_yin_yue_yin_yong = useRef<DuplicateMusicType>(null)
  const lie_biao_dao_ru_dao_chu_yin_yong = useRef<ListImportExportType>(null)

  useEffect(() => {
    let shi_fou_yi_chu_shi_hua = false
    const bian_geng_ke_jian = (ke_jian_lie_biao: boolean) => {
      if (ke_jian_lie_biao && !shi_fou_yi_chu_shi_hua) {
        requestAnimationFrame(() => {
          ji_he_ke_jian(true)
        })
        shi_fou_yi_chu_shi_hua = true
      }
    }
    global.app_event.on('changeLoveListVisible', bian_geng_ke_jian)

    return () => {
      global.app_event.off('changeLoveListVisible', bian_geng_ke_jian)
    }
  }, [])

  return (
    ke_jian
      ? <>
          <List onShowMenu={(xin_xi_9, wei_zhi_4) => lie_biao_cai_dan_yin_yong.current?.show(xin_xi_9, wei_zhi_4)} />
          <ListNameEdit ref={lie_biao_ming_cheng_bian_ji_yin_yong} />
          <ListMusicSort ref={lie_biao_yin_yue_pai_xu_yin_yong} />
          <DuplicateMusic ref={bian_liang_duplicate_yin_yue_yin_yong} />
          <ListImportExport ref={lie_biao_dao_ru_dao_chu_yin_yong} />
          <ListMenu
            ref={lie_biao_cai_dan_yin_yong}
            onNew={suo_yin => lie_biao_ming_cheng_bian_ji_yin_yong.current?.showCreate(suo_yin)}
            onRename={xin_xi_8 => lie_biao_ming_cheng_bian_ji_yin_yong.current?.show(xin_xi_8)}
            onSort={xin_xi_7 => lie_biao_yin_yue_pai_xu_yin_yong.current?.show(xin_xi_7)}
            onDuplicateMusic={xin_xi_6 => bian_liang_duplicate_yin_yue_yin_yong.current?.show(xin_xi_6)}
            onImport={(xin_xi_5, wei_zhi_3) => lie_biao_dao_ru_dao_chu_yin_yong.current?.import(xin_xi_5, wei_zhi_3)}
            onExport={(xin_xi_4, wei_zhi_2) => lie_biao_dao_ru_dao_chu_yin_yong.current?.export(xin_xi_4, wei_zhi_2)}
            onRemove={xin_xi_3 => { handleRemove(xin_xi_3) }}
            onSync={xin_xi_2 => { handleSync(xin_xi_2) }}
            onSelectLocalFile={(xin_xi, wei_zhi) => lie_biao_dao_ru_dao_chu_yin_yong.current?.selectFile(xin_xi, wei_zhi)}
          />
          {/* <ImportExport actionType={actionType} visible={isShowChoosePath} hide={() => setShowChoosePath(false)} selectedListRef={selectedListRef} /> */}
        </>
      : null
  )
}
