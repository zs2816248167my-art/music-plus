import { createApp } from './app.js'

// 启动云同步 HTTP 服务
const fu_wu_qi_ying_yong = createApp()
const jian_ting_duan_kou = Number(process.env.PORT ?? 3000)
const jian_ting_zhu_ji = process.env.HOST ?? '0.0.0.0'

fu_wu_qi_ying_yong.listen(jian_ting_duan_kou, jian_ting_zhu_ji, () => {
  process.stdout.write(`MUSIC++ sync server listening on ${jian_ting_zhu_ji}:${jian_ting_duan_kou}\n`)
})
