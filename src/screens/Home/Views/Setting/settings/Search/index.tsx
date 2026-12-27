import { memo } from 'react'

import Section from '../../components/Section'
import IsShowHotSearch from './IsShowHotSearch'
import IsShowHistorySearch from './IsShowHistorySearch'

import { useI18n } from '@/lang'

export default memo(() => {
  const fan_yi = useI18n()

  return (
    <Section title={fan_yi('setting_search')}>
      <IsShowHotSearch />
      <IsShowHistorySearch />
    </Section>
  )
})
