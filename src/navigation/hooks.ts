import { useEffect } from 'react'
import { type EmitterSubscription } from 'react-native'
import { Navigation } from 'react-native-navigation'

export const useNavigationCommandComplete = (hui_diao_4 = () => {}) => {
  useEffect(() => {
    // Register the listener to all events related to our component
    let bian_liang_command_yi_wan_cheng_jian_ting_qi: EmitterSubscription | null = Navigation.events().registerCommandCompletedListener(({ commandId: bian_liang_command_biao_shi }) => {
      hui_diao_4()
      if (!bian_liang_command_yi_wan_cheng_jian_ting_qi) return
      bian_liang_command_yi_wan_cheng_jian_ting_qi.remove()
      bian_liang_command_yi_wan_cheng_jian_ting_qi = null
    })
    return () => {
      // Make sure to unregister the listener during cleanup
      if (!bian_liang_command_yi_wan_cheng_jian_ting_qi) return
      bian_liang_command_yi_wan_cheng_jian_ting_qi.remove()
      bian_liang_command_yi_wan_cheng_jian_ting_qi = null
    }
  }, [hui_diao_4])
}
export const useNavigationComponentDidAppear = (zu_jian_biao_shi_3: string, hui_diao_3 = () => {}) => {
  useEffect(() => {
    const jian_ting_qi_2 = {
      componentDidAppear: () => {
        hui_diao_3()
      },
    }
    // Register the listener to all events related to our component
    const bian_liang_unsubscribe_3 = Navigation.events().registerComponentListener(jian_ting_qi_2, zu_jian_biao_shi_3)
    return () => {
      // Make sure to unregister the listener during cleanup
      bian_liang_unsubscribe_3.remove()
    }
  }, [hui_diao_3, zu_jian_biao_shi_3])
}

export const onNavigationComponentDidDisappearEvent = (zu_jian_biao_shi_2: string, hui_diao_2 = () => {}) => {
  const jian_ting_qi = {
    componentDidDisappear: () => {
      hui_diao_2()
    },
  }
  const bian_liang_unsubscribe_2 = Navigation.events().registerComponentListener(jian_ting_qi, zu_jian_biao_shi_2)
  return bian_liang_unsubscribe_2
}

export const useNavigationComponentDidDisappear = (zu_jian_biao_shi: string, hui_diao = () => {}) => {
  useEffect(() => {
    const bian_liang_unsubscribe = onNavigationComponentDidDisappearEvent(zu_jian_biao_shi, hui_diao)
    return () => {
      // Make sure to unregister the listener during cleanup
      bian_liang_unsubscribe.remove()
    }
  }, [hui_diao, zu_jian_biao_shi])
}
