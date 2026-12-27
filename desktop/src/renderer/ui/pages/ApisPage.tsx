import { Check, Code2, FlaskConical, Power, Trash2, Upload } from 'lucide-react'
import type { UserApiRecord } from '../../../shared/ipcTypes'
import SourceStatusBadge from '../components/SourceStatusBadge'
import StateView from '../components/StateView'

export interface ApisPageProps {
  apis: UserApiRecord[]
  selectedApiId?: string | null
  testingApiId?: string | null
  onImportFile?: () => void
  onPasteCode?: () => void
  onSelect: (api: UserApiRecord) => void
  onToggle: (api: UserApiRecord, enabled: boolean) => void
  onTest: (api: UserApiRecord) => void
  onRemove: (api: UserApiRecord) => void
}

export default function ApisPage({
  apis: yin_yuan_lie_biao,
  selectedApiId: xuan_zhong_yin_yuan_biao_shi,
  testingApiId: ce_shi_zhong_yin_yuan_biao_shi,
  onImportFile: dao_ru_wen_jian,
  onPasteCode: zhan_tie_dai_ma,
  onSelect: xuan_ze_yin_yuan,
  onToggle: qie_huan_yin_yuan_qi_yong,
  onTest: ce_shi_yin_yuan,
  onRemove: shan_chu_yin_yuan,
}: ApisPageProps) {
  return (
    <div>
      <div className="section-head">
        <div>
          <h1>自定义音源</h1>
          <p>管理内置与外部 LX 音源，切换默认主源并测试连通性。</p>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" disabled={!zhan_tie_dai_ma} onClick={zhan_tie_dai_ma}>
            <Code2 size={14} /> 粘贴代码
          </button>
          <button type="button" className="btn primary" disabled={!dao_ru_wen_jian} onClick={dao_ru_wen_jian}>
            <Upload size={14} /> 导入脚本
          </button>
        </div>
      </div>
      {yin_yuan_lie_biao.length ? (
        <div className="api-list">
          {yin_yuan_lie_biao.map((yin_yuan_xiang) => (
            <article className="setting-row api-card" data-selected={xuan_zhong_yin_yuan_biao_shi === yin_yuan_xiang.id} key={yin_yuan_xiang.id}>
              <div className="section-head">
                <div>
                  <h3>{yin_yuan_xiang.name}</h3>
                  <p>
                    {yin_yuan_xiang.description ?? '未提供描述'} · {yin_yuan_xiang.version ?? '未声明版本'}
                  </p>
                </div>
                <span className="tag">{yin_yuan_xiang.builtin ? '内置' : '自定义'}</span>
              </div>
              <SourceStatusBadge api={yin_yuan_xiang} />
              <div className="toolbar" style={{ marginTop: 12 }}>
                <label className="pill-btn">
                  <input
                    type="checkbox"
                    checked={yin_yuan_xiang.enabled !== false}
                    onChange={(shi_jian) => qie_huan_yin_yuan_qi_yong(yin_yuan_xiang, shi_jian.target.checked)}
                  />
                  <Power size={14} /> 启用
                </label>
                <button
                  type="button"
                  className={`btn ${xuan_zhong_yin_yuan_biao_shi === yin_yuan_xiang.id ? 'active' : ''}`}
                  data-selected={xuan_zhong_yin_yuan_biao_shi === yin_yuan_xiang.id}
                  onClick={() => xuan_ze_yin_yuan(yin_yuan_xiang)}
                >
                  <Check size={14} />
                  {xuan_zhong_yin_yuan_biao_shi === yin_yuan_xiang.id ? '默认主源' : '设为主源'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={ce_shi_zhong_yin_yuan_biao_shi === yin_yuan_xiang.id}
                  onClick={() => ce_shi_yin_yuan(yin_yuan_xiang)}
                >
                  <FlaskConical size={14} />
                  {ce_shi_zhong_yin_yuan_biao_shi === yin_yuan_xiang.id ? '测试中…' : '连通测试'}
                </button>
                {!yin_yuan_xiang.builtin && (
                  <button type="button" className="btn" onClick={() => shan_chu_yin_yuan(yin_yuan_xiang)}>
                    <Trash2 size={14} /> 删除
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <StateView title="还没有音源" description="导入 LX 脚本后即可开始测试。" />
      )}
    </div>
  )
}
