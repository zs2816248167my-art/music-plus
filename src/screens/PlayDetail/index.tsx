import { useEffect } from 'react'
import Vertical from './Vertical'
import PageContent from '@/components/PageContent'
import StatusBar from '@/components/common/StatusBar'
import { removeComponentId, setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'

export default ({ componentId: zu_jian_biao_shi }: { componentId: string }) => {
  useEffect(() => {
    setComponentId(COMPONENT_IDS.playDetail, zu_jian_biao_shi)
    return () => {
      removeComponentId(zu_jian_biao_shi)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <PageContent>
      <StatusBar />
      <Vertical componentId={zu_jian_biao_shi} />
    </PageContent>
  )
}
