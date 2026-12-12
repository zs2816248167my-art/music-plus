import he from 'he'

const numFix = (n: number): string => (n < 10 ? `0${n}` : String(n))

export const formatPlayTime = (time: number): string => {
  if (!Number.isFinite(time) || time <= 0) return '--/--'
  const m = Math.trunc(time / 60)
  const s = Math.trunc(time % 60)
  return m === 0 && s === 0 ? '--/--' : `${numFix(m)}:${numFix(s)}`
}

export const formatPlayTime2 = (time: number): string => {
  if (!Number.isFinite(time) || time <= 0) return '00:00'
  const m = Math.trunc(time / 60)
  const s = Math.trunc(time % 60)
  return `${numFix(m)}:${numFix(s)}`
}

export const sizeFormate = (size: number): string => {
  if (!size) return '0 B'
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  const number = Math.floor(Math.log(size) / Math.log(1024))
  return `${(size / Math.pow(1024, number)).toFixed(2)} ${units[number]}`
}

export const dateFormat = (_date: number | string | Date, format = 'Y-M-D h:m:s'): string => {
  if (!_date) return ''
  const date = _date instanceof Date ? _date : new Date(typeof _date === 'string' && !_date.includes('T') ? _date.split('.')[0].replace(/-/g, '/') : _date)
  if (Number.isNaN(date.getTime())) return ''
  return format
    .replace('Y', String(date.getFullYear()))
    .replace('M', numFix(date.getMonth() + 1))
    .replace('D', numFix(date.getDate()))
    .replace('h', numFix(date.getHours()))
    .replace('m', numFix(date.getMinutes()))
    .replace('s', numFix(date.getSeconds()))
}

export const dateFormat2 = (time: number): string => {
  const differ = Math.trunc((Date.now() - time) / 1000)
  if (differ < 60) return `${differ}秒前`
  if (differ < 3600) return `${Math.trunc(differ / 60)}分钟前`
  if (differ < 86400) return `${Math.trunc(differ / 3600)}小时前`
  return dateFormat(time)
}

export const formatPlayCount = (num: number): string => {
  if (!Number.isFinite(num)) return String(num ?? '')
  if (num > 100000000) return `${Math.trunc(num / 10000000) / 10}亿`
  if (num > 10000) return `${Math.trunc(num / 1000) / 10}万`
  return String(num)
}

export const decodeName = (str: string | null = ''): string => {
  if (!str) return ''
  return he.decode(String(str))
}
