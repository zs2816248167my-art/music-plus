import { memo, useState } from 'react'

import Section from '../../components/Section'
import IsEnable from './IsEnable'
import History from './History'
import { useI18n } from '@/lang'
// import SyncHost from './SyncHost'

export default memo(() => {
  const fan_yi = useI18n()

  const [zhu_ji, ji_he_zhu_ji] = useState('')

  return (
    <Section title={fan_yi('setting_sync')}>
      <IsEnable host={zhu_ji} setHost={ji_he_zhu_ji} />
      <History setHost={ji_he_zhu_ji} />
    </Section>
  )
})
