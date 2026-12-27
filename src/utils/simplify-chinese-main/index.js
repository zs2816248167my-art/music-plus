// const { simplified, traditional } = require('./chinese')
import stMap from './chinese'

// const stMap = {}
// const tsMap = new Map()

// simplified.split('').forEach((char, index) => {
//   stMap[char] = traditional[index]
//   // stMap.set(char, traditional[index])
//   // tsMap.set(traditional[index], char)
// })
// console.log(JSON.stringify(stMap))
// function simplify(source) {
//   let result = []
//   for (const char of source) {
//     result.push(tsMap.get(char) || char)
//   }
//   return result.join('')
// }

function bian_liang_tranditionalize(lai_yuan) {
  let jie_guo = []
  for (const bian_liang_char of lai_yuan) {
    jie_guo.push(stMap[bian_liang_char] || bian_liang_char)
  }
  return jie_guo.join('')
}

// module.exports = {
//   // simplify,
//   tranditionalize,
// }
export {
  bian_liang_tranditionalize as tranditionalize,
}
