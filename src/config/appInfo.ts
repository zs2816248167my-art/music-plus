import { NativeModules } from 'react-native'
import { version as bundledVersion } from '../../package.json'

// The installed APK is authoritative. package.json can be stale in an
// incrementally cached JS bundle, or differ from a Metro development client.
const bian_liang_installed_ban_ben: unknown = NativeModules.UtilsModule?.appVersion
export const appVersion = typeof bian_liang_installed_ban_ben == 'string' && bian_liang_installed_ban_ben.trim()
  ? bian_liang_installed_ban_ben.trim()
  : bundledVersion
