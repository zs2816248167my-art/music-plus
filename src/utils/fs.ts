import RNFS from 'react-native-fs'
import {
  Dirs,
  FileSystem,
  AndroidScoped,
  type OpenDocumentOptions,
  type Encoding,
  type HashAlgorithm,
  getExternalStoragePaths as _getExternalStoragePaths,
} from 'react-native-file-system'

export type {
  FileType,
} from 'react-native-file-system'

// export const externalDirectoryPath = RNFS.ExternalDirectoryPath

export const extname = (ming_cheng_2: string) => ming_cheng_2.lastIndexOf('.') > 0 ? ming_cheng_2.substring(ming_cheng_2.lastIndexOf('.') + 1) : ''

export const temporaryDirectoryPath = Dirs.CacheDir
export const externalStorageDirectoryPath = Dirs.SDCardDir
export const privateStorageDirectoryPath = Dirs.DocumentDir

export const getExternalStoragePaths = async(shi_fou_bian_liang_removable?: boolean) => _getExternalStoragePaths(shi_fou_bian_liang_removable)

export const selectManagedFolder = async(shi_fou_chi_jiu_hua: boolean = false) => AndroidScoped.openDocumentTree(shi_fou_chi_jiu_hua)
export const selectFile = async(xuan_xiang_2: OpenDocumentOptions) => AndroidScoped.openDocument(xuan_xiang_2)
export const removeManagedFolder = async(lu_jing_12: string) => AndroidScoped.releasePersistableUriPermission(lu_jing_12)
export const getManagedFolders = async() => AndroidScoped.getPersistedUriPermissions()

export const getPersistedUriList = async() => AndroidScoped.getPersistedUriPermissions()


export const readDir = async(lu_jing_11: string) => FileSystem.ls(lu_jing_11)

export const unlink = async(lu_jing_10: string) => FileSystem.unlink(lu_jing_10)

export const mkdir = async(lu_jing_9: string) => FileSystem.mkdir(lu_jing_9)

export const stat = async(lu_jing_8: string) => FileSystem.stat(lu_jing_8)
export const hash = async(lu_jing_7: string, bian_liang_algorithm: HashAlgorithm) => FileSystem.hash(lu_jing_7, bian_liang_algorithm)

export const readFile = async(lu_jing_6: string, bian_liang_encoding_5?: Encoding) => FileSystem.readFile(lu_jing_6, bian_liang_encoding_5)


// export const copyFile = async(fromPath: string, toPath: string) => FileSystem.cp(fromPath, toPath)

export const moveFile = async(lai_zi_lu_jing_3: string, mu_biao_lu_jing_3: string) => FileSystem.mv(lai_zi_lu_jing_3, mu_biao_lu_jing_3)
export const gzipFile = async(lai_zi_lu_jing_2: string, mu_biao_lu_jing_2: string) => FileSystem.gzipFile(lai_zi_lu_jing_2, mu_biao_lu_jing_2)
export const unGzipFile = async(lai_zi_lu_jing: string, mu_biao_lu_jing: string) => FileSystem.unGzipFile(lai_zi_lu_jing, mu_biao_lu_jing)
export const gzipString = async(shu_ju_4: string, bian_liang_encoding_4?: Encoding) => FileSystem.gzipString(shu_ju_4, bian_liang_encoding_4)
export const unGzipString = async(shu_ju_3: string, bian_liang_encoding_3?: Encoding) => FileSystem.unGzipString(shu_ju_3, bian_liang_encoding_3)

export const existsFile = async(lu_jing_5: string) => FileSystem.exists(lu_jing_5)

export const rename = async(lu_jing_4: string, ming_cheng: string) => FileSystem.rename(lu_jing_4, ming_cheng)

export const writeFile = async(lu_jing_3: string, shu_ju_2: string, bian_liang_encoding_2?: Encoding) => FileSystem.writeFile(lu_jing_3, shu_ju_2, bian_liang_encoding_2)

export const appendFile = async(lu_jing_2: string, shu_ju: string, bian_liang_encoding?: Encoding) => FileSystem.appendFile(lu_jing_2, shu_ju, bian_liang_encoding)

export const downloadFile = (di_zhi: string, lu_jing: string, xuan_xiang: Omit<RNFS.DownloadFileOptions, 'fromUrl' | 'toFile'> = {}) => {
  if (!xuan_xiang.headers) {
    xuan_xiang.headers = {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 10; Pixel 3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Mobile Safari/537.36',
    }
  }
  return RNFS.downloadFile({
    fromUrl: di_zhi, // URL to download file from
    toFile: lu_jing, // Local filesystem path to save the file to
    ...xuan_xiang,
    // headers: options.headers, // An object of headers to be passed to the server
    // // background?: boolean;     // Continue the download in the background after the app terminates (iOS only)
    // // discretionary?: boolean;  // Allow the OS to control the timing and speed of the download to improve perceived performance  (iOS only)
    // // cacheable?: boolean;      // Whether the download can be stored in the shared NSURLCache (iOS only, defaults to true)
    // progressInterval: options.progressInterval,
    // progressDivider: options.progressDivider,
    // begin: (res: DownloadBeginCallbackResult) => void;
    // progress?: (res: DownloadProgressCallbackResult) => void;
    // // resumable?: () => void;    // only supported on iOS yet
    // connectionTimeout?: number // only supported on Android yet
    // readTimeout?: number       // supported on Android and iOS
    // // backgroundTimeout?: number // Maximum time (in milliseconds) to download an entire resource (iOS only, useful for timing out background downloads)
  })
}

export const stopDownload = (zuo_ye_biao_shi: number) => {
  RNFS.stopDownload(zuo_ye_biao_shi)
}
