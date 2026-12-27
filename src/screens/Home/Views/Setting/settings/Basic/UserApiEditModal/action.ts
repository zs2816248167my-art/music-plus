import { importUserApi } from '@/core/userApi'
import { readFile } from '@/utils/fs'
import { log } from '@/utils/log'
import { toast } from '@/utils/tools'


export const handleImportScript = async(jiao_ben_2: string) => {
  await importUserApi(jiao_ben_2).then(() => {
    toast(global.i18n.t('user_api_import_success_tip'))
  }).catch((cuo_wu_2: any) => {
    log.error(cuo_wu_2.stack)
    toast(global.i18n.t('user_api_import_failed_tip', { message: cuo_wu_2.message }), 'long')
  })
}

export const handleImportLocalFile = (lu_jing: string) => {
  // toast(global.i18n.t('setting_backup_part_import_list_tip_unzip'))
  void readFile(lu_jing).then(async jiao_ben => {
    if (jiao_ben == null) throw new Error('Read file failed')
    void handleImportScript(jiao_ben)
  }).catch((cuo_wu: any) => {
    toast(global.i18n.t('user_api_import_failed_tip', { message: cuo_wu.message }), 'long')
  })
}

