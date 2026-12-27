// import { requestStoragePermission } from '@/utils/common'
import { temporaryDirectoryPath, existsFile, appendFile, unlink, writeFile, readFile } from '@/utils/fs'

const ri_zhi_lu_jing = temporaryDirectoryPath + '/error.log'

const ri_zhi_gong_ju = {
  tempLog: [] as Array<{ time: string, type: 'LOG' | 'WARN' | 'ERROR', text: string }> | null,
  writeLog(xiao_xi_4: string) {
    console.log(xiao_xi_4)
    void appendFile(ri_zhi_lu_jing, '\n----lx log----\n' + xiao_xi_4)
  },
  async initLogFile() {
    try {
      let shi_fou_bian_liang_exists = await existsFile(ri_zhi_lu_jing)
      // console.log(isExists)
      if (!shi_fou_bian_liang_exists) await writeFile(ri_zhi_lu_jing, '')
      if (this.tempLog?.length) this.writeLog(this.tempLog.map(qu_mu_4 => `${qu_mu_4.time} ${qu_mu_4.type} ${qu_mu_4.text}`).join('\n----lx log----\n'))
      this.tempLog = null
    } catch (cuo_wu) {
      console.log(cuo_wu)
    }
  },
}

export const init = async() => {
  return ri_zhi_gong_ju.initLogFile()
}

export const getLogs = async() => {
  return readFile(ri_zhi_lu_jing)
}

export const clearLogs = async() => {
  return unlink(ri_zhi_lu_jing).then(async() => writeFile(ri_zhi_lu_jing, ''))
}

export const log = {
  info(...xiao_xi_zu_3: any[]) {
    // console.info(...msgs)
    const xiao_xi_3 = xiao_xi_zu_3.map(qu_mu_3 => typeof qu_mu_3 == 'string' ? qu_mu_3 : qu_mu_3 instanceof Error ? qu_mu_3.stack ?? qu_mu_3.message : JSON.stringify(qu_mu_3)).join(' ')
    if (xiao_xi_3.startsWith('%c')) return
    const shi_jian_3 = new Date().toLocaleString()
    if (ri_zhi_gong_ju.tempLog) {
      ri_zhi_gong_ju.tempLog.push({ type: 'LOG', time: shi_jian_3, text: xiao_xi_3 })
    } else ri_zhi_gong_ju.writeLog(`${shi_jian_3} LOG ${xiao_xi_3}`)
  },
  warn(...xiao_xi_zu_2: any[]) {
    // console.warn(...msgs)
    const xiao_xi_2 = xiao_xi_zu_2.map(qu_mu_2 => typeof qu_mu_2 == 'string' ? qu_mu_2 : qu_mu_2 instanceof Error ? qu_mu_2.stack ?? qu_mu_2.message : JSON.stringify(qu_mu_2)).join(' ')
    const shi_jian_2 = new Date().toLocaleString()
    if (ri_zhi_gong_ju.tempLog) {
      ri_zhi_gong_ju.tempLog.push({ type: 'WARN', time: shi_jian_2, text: xiao_xi_2 })
    } else ri_zhi_gong_ju.writeLog(`${shi_jian_2} WARN ${xiao_xi_2}`)
  },
  error(...xiao_xi_zu: any[]) {
    const xiao_xi = xiao_xi_zu.map(qu_mu => typeof qu_mu == 'string' ? qu_mu : qu_mu instanceof Error ? qu_mu.stack ?? qu_mu.message : JSON.stringify(qu_mu)).join(' ')
    const shi_jian = new Date().toLocaleString()
    if (ri_zhi_gong_ju.tempLog) {
      ri_zhi_gong_ju.tempLog.push({ type: 'ERROR', time: shi_jian, text: xiao_xi })
    } else {
      ri_zhi_gong_ju.writeLog(`${shi_jian} ERROR ${xiao_xi}`)
    }
  },
}
/*
if (process.env.NODE_ENV !== 'development') {
  const logPath = externalDirectoryPath + '/debug.log'

  let tempLog = []

  const log = window.console.log
  const error = window.console.error
  const warn = window.console.warn

  const writeLog = msg => appendFile(logPath, '\n' + msg)

  window.console.log = (...msgs) => {
    log(...msgs)
    const msg = msgs.map(m => typeof m == 'string' ? m : JSON.stringify(m)).join(' ')
    if (msg.startsWith('%c')) return
    const time = new Date().toLocaleString()
    if (tempLog) {
      tempLog({ type: 'LOG', time, text: msg })
    } else writeLog(`${time} LOG ${msg}`)
  }
  window.console.error = (...msgs) => {
    error(...msgs)
    const msg = msgs.map(m => typeof m == 'string' ? m : JSON.stringify(m)).join(' ')
    const time = new Date().toLocaleString()
    if (tempLog) {
      tempLog({ type: 'ERROR', time, text: msg })
    } else writeLog(`${time} ERROR ${msg}`)
  }
  window.console.warn = (...msgs) => {
    warn(...msgs)
    const msg = msgs.map(m => typeof m == 'string' ? m : JSON.stringify(m)).join(' ')
    const time = new Date().toLocaleString()
    if (tempLog) {
      tempLog({ type: 'WARN', time, text: msg })
    } else writeLog(`${time} WARN ${msg}`)
  }

  const init = async() => {
    try {
      let result = await requestStoragePermission()
      if (!result) return
      let isExists = await existsFile(logPath)
      console.log(logPath, isExists)
      if (!isExists) await writeFile(logPath, '')
      writeLog(tempLog(m => `${m.time} ${m.type} ${m.text}`).join('\n'))
      tempLog = null
    } catch (err) {
      console.error(err)
    }
  }


  init()
}

 */
