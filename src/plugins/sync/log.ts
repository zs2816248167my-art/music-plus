/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { log as writeLog } from '@/utils/log'

export default {
  r_info(...can_shu_6: any[]) {
    writeLog.info(...can_shu_6)
  },
  r_warn(...can_shu_5: any[]) {
    writeLog.warn(...can_shu_5)
  },
  r_error(...can_shu_4: any[]) {
    writeLog.error(...can_shu_4)
  },
  info(...can_shu_3: any[]) {
    if (global.lx.isEnableSyncLog) writeLog.info(...can_shu_3)
  },
  warn(...can_shu_2: any[]) {
    if (global.lx.isEnableSyncLog) writeLog.warn(...can_shu_2)
  },
  error(...can_shu: any[]) {
    if (global.lx.isEnableSyncLog) writeLog.error(...can_shu)
  },
}
