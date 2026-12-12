// import needle from 'needle'
// import progress from 'request-progress'
import BackgroundTimer from 'react-native-background-timer'

const defaultHeaders = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.100 Safari/537.36',
}
// var proxyUrl = "http://" + user + ":" + password + "@" + host + ":" + port;
// var proxiedRequest = request.defaults({'proxy': proxyUrl});

const handleRequestData = async({
  method = 'get',
  headers = {},
  format = 'json',
  credentials = 'omit',
  cache = 'default',
  ...options
}) => {
  // console.log(url, options)
  headers = Object.assign({
    Accept: 'application/json',
  }, headers)
  const contentTypeKey = Object.keys(headers).find(key => key.toLowerCase() === 'content-type')
  if (method.toLocaleLowerCase() === 'post' && contentTypeKey == null) {
    if (options.form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded'
      const formBody = []
      for (let [key, value] of Object.entries(options.form)) {
        let encodedKey = encodeURIComponent(key)
        let encodedValue = encodeURIComponent(value)
        formBody.push(`${encodedKey}=${encodedValue}`)
      }
      options.body = formBody.join('&')
      delete options.form
    } else if (options.formData) {
      headers['Content-Type'] = 'multipart/form-data'
      options.body = options.formData
      delete options.formData
    } else {
      headers['Content-Type'] = 'application/json'
    }
  }
  const normalizedContentType = String(contentTypeKey == null ? headers['Content-Type'] ?? '' : headers[contentTypeKey]).toLowerCase()
  if (normalizedContentType.split(';', 1)[0].trim() === 'application/json' && options.body != null && typeof options.body !== 'string') {
    options.body = JSON.stringify(options.body)
  }

  return {
    ...options,
    method,
    credentials,
    cache,
    headers: Object.assign({}, defaultHeaders, headers),
  }
}

// https://stackoverflow.com/a/64945178
const blobToBuffer = (blob) => {
  return new Promise((resolve, reject) => {
    const reader = new global.FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const data = reader.result.slice(reader.result.indexOf('base64,') + 7)
      resolve(Buffer.from(data, 'base64'))
    }
    reader.readAsDataURL(blob)
  })
}

export const fetchData = (url, { timeout = 13_000, ...options }) => {
  // console.log('---start---', url)

  const controller = new global.AbortController()
  let id = BackgroundTimer.setTimeout(() => {
    id = null
    controller.abort()
  }, timeout)

  return {
    request: handleRequestData(options).then(options => {
      const fetchOptions = {
        ...options,
        ...(options.follow_max === 0 ? { redirect: 'manual' } : {}),
        signal: controller.signal,
      }
      delete fetchOptions.follow_max
      return global.fetch(url, {
        ...fetchOptions,
      }).then(resp => (options.binary ? resp.blob() : resp.text()).then(text => {
        /** @type {Record<string, string>} */
        let responseHeaders = {}
        if (resp.headers?.map && typeof resp.headers.map === 'object') {
          responseHeaders = resp.headers.map
        } else if (resp.headers && typeof resp.headers.forEach === 'function') {
          resp.headers.forEach((value, key) => { responseHeaders[key] = value })
        } else if (resp.headers) {
          try { responseHeaders = Object.fromEntries(resp.headers) } catch {}
        }
        // console.log(options, headers, text)
        return {
          headers: responseHeaders,
          body: text,
          statusCode: resp.status,
          statusMessage: resp.statusText,
          url: resp.url,
          ok: resp.ok,
        }
      })).then(resp => {
        if (options.binary) {
          return blobToBuffer(resp.body).then(buffer => {
            resp.body = buffer
            return resp
          })
        } else {
          try {
            resp.body = JSON.parse(resp.body)
          } catch {}
          return resp
        }
      }).catch(err => {
        // console.log(err, err.code, err.message)
        return Promise.reject(err)
      }).finally(() => {
        if (id == null) return
        BackgroundTimer.clearTimeout(id)
      })
    }),
    abort() {
      controller.abort()
    },
  }
}
