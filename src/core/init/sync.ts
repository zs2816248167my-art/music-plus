import { connectServer } from '@/plugins/sync'
import { updateSetting } from '@/core/common'
import { getSyncHost } from '@/plugins/sync/data'


export default async(she_zhi: LX.AppSetting) => {
  if (!she_zhi['sync.enable']) return

  const zhu_ji = await getSyncHost()
  // console.log(host)
  if (!zhu_ji) {
    updateSetting({ 'sync.enable': false })
    return
  }
  void connectServer(zhu_ji)
}
