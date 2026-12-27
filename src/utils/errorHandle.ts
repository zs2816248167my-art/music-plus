import { Alert } from 'react-native'
// import { exitApp } from '@/utils/common'
import { setJSExceptionHandler, setNativeExceptionHandler } from 'react-native-exception-handler'
import { log } from '@/utils/log'
import { toast } from './tools'

const cuo_wu_chu_li_qi = (shi_jian: Error, shi_fou_bian_liang_fatal: boolean) => {
  const bian_liang_excluded_cuo_wu_zu = [
    'Failed to construct \'Response\'',
  ]
  if (shi_fou_bian_liang_fatal) {
    if (bian_liang_excluded_cuo_wu_zu.some((bian_liang_excluded_cuo_wu) => shi_jian.message.includes(bian_liang_excluded_cuo_wu))) {
      toast('应用遇到了错误，如果你有固定的复现方式，请截图并在 GitHub 反馈（并附上具体的操作步骤，以及“设置-错误日志”的内容）')
    } else {
      Alert.alert(
        '💥Unexpected error occurred💥',
        `
  应用出 bug 了😭，以下是错误异常信息。请截图并在 GitHub 反馈（并附上刚才你进行了什么操作，以及附上“设置-错误日志”的内容）。现在应用可能会出现异常，若出现异常请尝试强制结束应用后重新启动！

  Error:
  ${shi_fou_bian_liang_fatal ? 'Fatal:' : ''} ${shi_jian.name} ${shi_jian.message}
  `,
        [{
          text: '关闭 (Close)',
          onPress: () => {
            // exitApp()
          },
        }],
      )
    }
  }
  log.error(shi_jian.stack)
}

if (process.env.NODE_ENV !== 'development') {
  setJSExceptionHandler(cuo_wu_chu_li_qi)

  setNativeExceptionHandler((cuo_wu_zi_fu_chuan) => {
    log.error(cuo_wu_zi_fu_chuan)
    console.log('+++++', cuo_wu_zi_fu_chuan, '+++++')
  }, false)
}
