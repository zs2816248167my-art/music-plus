const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { test } = require('node:test')

const root = path.resolve(__dirname, '..')
const source = fs.readFileSync(path.join(root, 'src/core/init/userApi/request.js'), 'utf8')
  .replace("import BackgroundTimer from 'react-native-background-timer'", 'const BackgroundTimer = __backgroundTimer')
  .replace('export const fetchData', 'const fetchData')

const load = () => {
  const timers = new Map()
  let timerId = 0
  const backgroundTimer = {
    setTimeout(callback, delay) {
      const id = ++timerId
      timers.set(id, setTimeout(callback, delay))
      return id
    },
    clearTimeout(id) {
      const timer = timers.get(id)
      if (timer != null) clearTimeout(timer)
      timers.delete(id)
    },
  }
  const context = {
    __backgroundTimer: backgroundTimer,
    global,
    Buffer,
    module: { exports: {} },
    exports: {},
  }
  vm.runInNewContext(`${source}\nmodule.exports = { fetchData }`, context, { filename: 'request.js' })
  return context.module.exports
}

const response = (headers, body = '{"ok":true}') => ({
  headers,
  body,
  status: 200,
  statusText: 'OK',
  url: 'https://api.test/result',
  ok: true,
  text: async() => body,
})

test('formData is forwarded without iterating options.form', async() => {
  const { fetchData } = load()
  const calls = []
  const previousFetch = global.fetch
  global.fetch = async(url, options) => { calls.push({ url, options }); return response(new Map()) }
  try {
    const formData = { append() {} }
    await fetchData('https://api.test/form', { method: 'post', formData }).request
    assert.equal(calls[0].options.body, formData)
    assert.equal(calls[0].options.headers['Content-Type'], 'multipart/form-data')
  } finally {
    global.fetch = previousFetch
  }
})

test('JSON strings are not serialized a second time and content type matching ignores case', async() => {
  const { fetchData } = load()
  const calls = []
  const previousFetch = global.fetch
  global.fetch = async(url, options) => { calls.push(options); return response({ map: { 'x-test': 'ok' } }) }
  try {
    const body = '{"song":"test"}'
    const result = await fetchData('https://api.test/json', {
      method: 'post',
      headers: { 'content-type': 'Application/JSON; charset=utf-8' },
      body,
    }).request
    assert.equal(calls[0].body, body)
    assert.equal(result.headers['x-test'], 'ok')
  } finally {
    global.fetch = previousFetch
  }
})

test('follow_max zero uses manual redirect and normalizes iterable response headers', async() => {
  const { fetchData } = load()
  const calls = []
  const previousFetch = global.fetch
  global.fetch = async(url, options) => { calls.push(options); return response(new Map([['x-test', 'ok']])) }
  try {
    const result = await fetchData('https://api.test/redirect', { follow_max: 0 }).request
    assert.equal(calls[0].redirect, 'manual')
    assert.equal(Object.hasOwn(calls[0], 'follow_max'), false)
    assert.equal(result.headers['x-test'], 'ok')
  } finally {
    global.fetch = previousFetch
  }
})
