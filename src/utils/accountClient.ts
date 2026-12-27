import { normalizeServerUrl } from '../../shared/sync/protocol'
import type { AuthResponse, AuthTokens, AuthUser, SyncDomain, SyncMetaResponse, SyncPullResponse, SyncPushRequest, SyncPushResponse } from '../../shared/sync/types'

export { normalizeServerUrl }
export interface AccountSession extends AuthTokens { user: AuthUser }

const qing_qiu_chao_shi_hao_miao = 15_000
interface ApiError { error?: { message?: string, code?: string } }

const fa_ge_qu_qing_qiu = async<T>(fu_wu_qi_di_zhi: string, lu_jing: string, qing_qiu_pei_zhi: RequestInit = {}, yun_xu_zhong_shi = true, hui_hua?: AccountSession): Promise<T> => {
  const kong_zhi_qi = new AbortController()
  const chao_shi_ding_shi_qi = setTimeout(() => { kong_zhi_qi.abort() }, qing_qiu_chao_shi_hao_miao)
  try {
    const xiang_ying = await fetch(`${normalizeServerUrl(fu_wu_qi_di_zhi)}${lu_jing}`, {
      ...qing_qiu_pei_zhi,
      signal: kong_zhi_qi.signal,
      headers: { 'content-type': 'application/json', ...(hui_hua ? { authorization: `Bearer ${hui_hua.accessToken}` } : {}), ...qing_qiu_pei_zhi.headers },
    })
    if (xiang_ying.status === 401 && yun_xu_zhong_shi && hui_hua?.refreshToken && lu_jing !== '/api/auth/refresh') {
      const xin_ling_pai = await fa_ge_qu_qing_qiu<AuthResponse>(fu_wu_qi_di_zhi, '/api/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: hui_hua.refreshToken }) }, false)
      hui_hua.accessToken = xin_ling_pai.accessToken
      hui_hua.refreshToken = xin_ling_pai.refreshToken
      hui_hua.expiresIn = xin_ling_pai.expiresIn
      hui_hua.tokenType = xin_ling_pai.tokenType
      return fa_ge_qu_qing_qiu<T>(fu_wu_qi_di_zhi, lu_jing, qing_qiu_pei_zhi, false, hui_hua)
    }
    const xiang_ying_shu_ju = await xiang_ying.json() as T & ApiError
    if (!xiang_ying.ok) {
      const cuo_wu_dui_xiang = new Error(xiang_ying_shu_ju.error?.message ?? `请求失败（HTTP ${xiang_ying.status}）`) as Error & { conflicts?: unknown }
      if (xiang_ying.status === 409) cuo_wu_dui_xiang.conflicts = (xiang_ying_shu_ju as unknown as { conflicts?: unknown }).conflicts
      throw cuo_wu_dui_xiang
    }
    return xiang_ying_shu_ju
  } catch (bu_huo_cuo_wu) {
    if (bu_huo_cuo_wu instanceof Error && bu_huo_cuo_wu.name === 'AbortError') throw new Error('服务器请求超时，请检查网络后重试')
    if (bu_huo_cuo_wu instanceof TypeError) throw new Error('无法连接服务器，请检查服务器地址和网络')
    throw bu_huo_cuo_wu
  } finally { clearTimeout(chao_shi_ding_shi_qi) }
}

const gou_zao_json_qing_qiu = (fang_fa: string, qing_qiu_ti?: unknown): RequestInit => ({ method: fang_fa, ...(qing_qiu_ti == null ? {} : { body: JSON.stringify(qing_qiu_ti) }) })
export const accountClient = {
  checkHealth: async(fu_wu_qi_di_zhi: string) => fa_ge_qu_qing_qiu<{ status: string }>(fu_wu_qi_di_zhi, '/api/health'),
  register: async(fu_wu_qi_di_zhi: string, qing_qiu_ti: { username: string, password: string, email?: string, displayName?: string }) => fa_ge_qu_qing_qiu<AuthResponse>(fu_wu_qi_di_zhi, '/api/auth/register', gou_zao_json_qing_qiu('POST', qing_qiu_ti)),
  login: async(fu_wu_qi_di_zhi: string, qing_qiu_ti: { username: string, password: string }) => fa_ge_qu_qing_qiu<AuthResponse>(fu_wu_qi_di_zhi, '/api/auth/login', gou_zao_json_qing_qiu('POST', qing_qiu_ti)),
  refresh: async(fu_wu_qi_di_zhi: string, shua_xin_ling_pai: string) => fa_ge_qu_qing_qiu<AuthResponse>(fu_wu_qi_di_zhi, '/api/auth/refresh', gou_zao_json_qing_qiu('POST', { refreshToken: shua_xin_ling_pai })),
  logout: async(fu_wu_qi_di_zhi: string, hui_hua: AccountSession) => fa_ge_qu_qing_qiu<{ success: boolean }>(fu_wu_qi_di_zhi, '/api/auth/logout', gou_zao_json_qing_qiu('POST', { refreshToken: hui_hua.refreshToken }), true, hui_hua),
  getMe: async(fu_wu_qi_di_zhi: string, hui_hua: AccountSession) => fa_ge_qu_qing_qiu<{ user: AuthUser }>(fu_wu_qi_di_zhi, '/api/auth/me', {}, true, hui_hua),
  changePassword: async(fu_wu_qi_di_zhi: string, hui_hua: AccountSession, dang_qian_mi_ma: string, xin_mi_ma: string) => fa_ge_qu_qing_qiu<{ success: boolean }>(fu_wu_qi_di_zhi, '/api/auth/change-password', gou_zao_json_qing_qiu('POST', { currentPassword: dang_qian_mi_ma, newPassword: xin_mi_ma }), true, hui_hua),
  getSyncMeta: async(fu_wu_qi_di_zhi: string, hui_hua: AccountSession, tong_bu_yu_lie_biao?: SyncDomain[]) => fa_ge_qu_qing_qiu<SyncMetaResponse>(fu_wu_qi_di_zhi, `/api/sync/meta${tong_bu_yu_lie_biao?.length ? `?domains=${tong_bu_yu_lie_biao.join(',')}` : ''}`, {}, true, hui_hua),
  pullSnapshot: async(fu_wu_qi_di_zhi: string, hui_hua: AccountSession, tong_bu_yu_lie_biao?: SyncDomain[]) => fa_ge_qu_qing_qiu<SyncPullResponse>(fu_wu_qi_di_zhi, `/api/sync/snapshot${tong_bu_yu_lie_biao?.length ? `?domains=${tong_bu_yu_lie_biao.join(',')}` : ''}`, {}, true, hui_hua),
  pushSnapshot: async(fu_wu_qi_di_zhi: string, hui_hua: AccountSession, qing_qiu_ti: SyncPushRequest) => fa_ge_qu_qing_qiu<SyncPushResponse>(fu_wu_qi_di_zhi, '/api/sync/snapshot', gou_zao_json_qing_qiu('PUT', qing_qiu_ti), true, hui_hua),
}
