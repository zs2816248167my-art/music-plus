import { useMemo, useRef } from 'react'

import DorpDownMenu, { type DorpDownMenuProps as _DorpDownMenuProps } from '@/components/common/DorpDownMenu'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import ScriptImportExport, { type ScriptImportExportType } from './ScriptImportExport'
import ScriptImportOnline, { type ScriptImportOnlineType } from './ScriptImportOnline'
import { state } from '@/store/userApi'
import { tipDialog } from '@/utils/tools'

import { useTheme } from '@/store/theme/hook'

interface BtnProps {
  btnStyle?: _DorpDownMenuProps<any[]>['btnStyle']
}


export default ({ btnStyle: an_niu_feng_ge }: BtnProps) => {
  const fan_yi = useI18n()
  const zhu_ti = useTheme()
  const jiao_ben_dao_ru_dao_chu_yin_yong = useRef<ScriptImportExportType>(null)
  const jiao_ben_dao_ru_zai_xian_yin_yong = useRef<ScriptImportOnlineType>(null)

  const dao_ru_lei_xing_zu = useMemo(() => {
    return [
      { action: 'local', label: fan_yi('user_api_btn_import_local') },
      { action: 'online', label: fan_yi('user_api_btn_import_online') },
    ] as const
  }, [fan_yi])

  type DorpDownMenuProps = _DorpDownMenuProps<typeof dao_ru_lei_xing_zu>

  const chu_li_dong_zuo: DorpDownMenuProps['onPress'] = ({ action: dong_zuo }) => {
    if (state.list.length > 20) {
      void tipDialog({
        message: fan_yi('user_api_max_tip'),
        btnText: fan_yi('ok'),
      })
      return
    }

    if (dong_zuo == 'local') {
      jiao_ben_dao_ru_dao_chu_yin_yong.current?.import()
    } else {
      jiao_ben_dao_ru_zai_xian_yin_yong.current?.show()
    }
  }


  return (
    <DorpDownMenu
      btnStyle={an_niu_feng_ge}
      menus={dao_ru_lei_xing_zu}
      center
      onPress={chu_li_dong_zuo}
    >
      <Text size={14} color={zhu_ti['c-button-font']}>{fan_yi('user_api_btn_import')}</Text>
      <ScriptImportExport ref={jiao_ben_dao_ru_dao_chu_yin_yong} />
      <ScriptImportOnline ref={jiao_ben_dao_ru_zai_xian_yin_yong} />
    </DorpDownMenu>
  )
}
