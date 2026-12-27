import { memo } from 'react'

import Section from '../../components/Section'
import IsSavePlayTime from './IsSavePlayTime'
import IsListeningStatsEnabled from './IsListeningStatsEnabled'
import LockScreenLyrics from './LockScreenLyrics'
import IsHandleAudioFocus from './IsHandleAudioFocus'
import IsEnableAudioOffload from './IsEnableAudioOffload'
import IsAutoCleanPlayedList from './IsAutoCleanPlayedList'
import IsShowBluetoothLyric from './IsShowBluetoothLyric'
import IsShowBluetoothFullLyric from './IsShowBluetoothFullLyric'
import IsShowNotificationImage from './IsShowNotificationImage'
import MaxCache from './MaxCache'
import { useI18n } from '@/lang'


export default memo(() => {
  const fan_yi = useI18n()

  return (
    <Section title={fan_yi('setting_player')}>
      <IsListeningStatsEnabled />
      <LockScreenLyrics />
      <IsSavePlayTime />
      <IsAutoCleanPlayedList />
      <IsHandleAudioFocus />
      <IsEnableAudioOffload />
      <IsShowBluetoothLyric />
      <IsShowBluetoothFullLyric />
      <IsShowNotificationImage />
      <MaxCache />
    </Section>
  )
})
