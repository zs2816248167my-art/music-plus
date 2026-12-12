import { deflateRawSync } from 'node:zlib'

const defaultHeaders: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.100 Safari/537.36',
}

const bHh = '624868746c'
const regx = /(?:\d\w)+/g

interface HttpOptions {
  method?: string
  headers?: Record<string, string>
  body?: any
  form?: Record<string, any>
  formData?: any
  binary?: boolean
  timeout?: number
  format?: string
  cache?: string
}

const buildFetchOptions = async (url: string, options: HttpOptions = {}) => {
  const method = (options.method || 'GET').toUpperCase()
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...defaultHeaders,
    ...(options.headers || {}),
  }

  let body: any = options.body
  const hasContentType = Object.keys(headers).some(k => k.toLowerCase() === 'content-type')

  if (method === 'POST' && !hasContentType) {
    if (options.form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded'
      const params = new URLSearchParams()
      for (const [k, v] of Object.entries(options.form)) {
        params.append(k, String(v ?? ''))
      }
      body = params.toString()
    } else if (options.formData) {
      body = options.formData
    } else if (body !== undefined && typeof body !== 'string' && !Buffer.isBuffer(body) && !(body instanceof Uint8Array)) {
      headers['Content-Type'] = 'application/json'
    }
  }

  const contentTypeKey = Object.keys(headers).find(k => k.toLowerCase() === 'content-type')
  if (contentTypeKey && headers[contentTypeKey].toLowerCase().includes('application/json') && body !== undefined && typeof body !== 'string') {
    body = JSON.stringify(body)
  }

  if (headers[bHh]) {
    let s = Buffer.from(bHh, 'hex').toString()
    s = s.replace(s.slice(-1), '')
    s = Buffer.from(s, 'base64').toString()
    const v = '200000'
    headers[s] = !s || `${deflateRawSync(Buffer.from(JSON.stringify(`${url}${v}`.match(regx), null, 1).concat(v)).toString('base64')).toString('hex')}&${parseInt(v, 10)}`
    delete headers[bHh]
  }

  return { method, headers, body }
}

const fetchData = (url: string, options: HttpOptions = {}) => {
  const timeout = options.timeout ?? 15000
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)

  const request = buildFetchOptions(url, options)
    .then(async fetchOpts => {
      const resp = await fetch(url, {
        method: fetchOpts.method,
        headers: fetchOpts.headers,
        body: fetchOpts.method === 'GET' || fetchOpts.method === 'HEAD' ? undefined : fetchOpts.body,
        signal: controller.signal,
        redirect: 'follow',
      })

      const headersMap: Record<string, string> = {}
      resp.headers.forEach((value, key) => {
        headersMap[key.toLowerCase()] = value
      })

      let parsedBody: any
      if (options.binary) {
        parsedBody = Buffer.from(await resp.arrayBuffer())
      } else {
        const text = await resp.text()
        try {
          parsedBody = JSON.parse(text)
        } catch {
          parsedBody = text
        }
      }

      return {
        headers: headersMap,
        body: parsedBody,
        statusCode: resp.status,
        statusMessage: resp.statusText,
        url: resp.url,
        ok: resp.ok,
      }
    })
    .finally(() => clearTimeout(timer))

  return {
    request,
    abort() {
      clearTimeout(timer)
      controller.abort()
    },
  }
}

export const httpFetch = (url: string, options: HttpOptions = { method: 'get' }) => {
  const requestObj = fetchData(url, options)
  return {
    promise: requestObj.request.catch((err: any) => {
      if (err?.name === 'AbortError') return Promise.reject(new Error('请求超时'))
      return Promise.reject(err)
    }),
    cancelHttp() {
      requestObj.abort()
    },
  }
}

export const httpGet = (url: string, options: any, callback?: any) => {
  if (typeof options === 'function') {
    callback = options
    options = {}
  }
  const requestObj = fetchData(url, { ...options, method: 'get' })
  requestObj.request
    .then(resp => callback(null, resp, resp.body))
    .catch(err => callback(err, null, null))
  return () => requestObj.abort()
}

export const checkUrl = async (url: string, options: HttpOptions = {}) => {
  const resp = await fetchData(url, { method: 'head', ...options }).request
  if (resp.statusCode !== 200) throw new Error(String(resp.statusCode))
}
