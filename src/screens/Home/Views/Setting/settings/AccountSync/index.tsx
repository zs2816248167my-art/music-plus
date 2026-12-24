import { useState } from 'react'
import { View } from 'react-native'
import Section from '../../components/Section'
import SubTitle from '../../components/SubTitle'
import Input from '@/components/common/Input'
import Text from '@/components/common/Text'
import CheckBox from '@/components/common/CheckBox'
import Button from '../../components/Button'
import { useAccountState } from '@/store/account/hook'
import { loginAccount, logoutAccount, registerAccount, syncNow, testAccountServer, updateAccountSyncConfig } from '@/core/accountSync'
import { useI18n } from '@/lang'
import { ALL_SYNC_DOMAINS, type SyncConflictStrategy, type SyncDomain } from '../../../../../../../shared/sync'
import { createStyle } from '@/utils/tools'

const tong_bu_yu_lie_biao: SyncDomain[] = [...ALL_SYNC_DOMAINS]
export default () => {
  const fan_yi = useI18n(); const zhang_hao = useAccountState()
  const [fu_wu_di_zhi, she_zhi_fu_wu_di_zhi] = useState(zhang_hao.serverUrl); const [yong_hu_ming, she_zhi_yong_hu_ming] = useState(''); const [mi_ma, she_zhi_mi_ma] = useState(''); const [you_xiang, she_zhi_you_xiang] = useState(''); const [ni_cheng, she_zhi_ni_cheng] = useState(''); const [zhu_ce_mo_shi, she_zhi_zhu_ce_mo_shi] = useState(false)
  const zhi_xing = (ren_wu: () => Promise<unknown>) => { void ren_wu().catch(cuo_wu => { zhang_hao.lastError = cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu); global.state_event.accountSyncUpdated() }) }
  const xuan_ran_shu_ru = (zhi: string, she_zhi_zhi: (xin_zhi: string) => void, zhan_wei_wen_an: string, mi_wen_shu_ru = false) => <Input value={zhi} onChangeText={she_zhi_zhi} placeholder={zhan_wei_wen_an} secureTextEntry={mi_wen_shu_ru} style={yang_shi.input} />
  return <Section title={fan_yi('setting_account_sync')}>
    <SubTitle title={fan_yi('account_server')}>
      {xuan_ran_shu_ru(fu_wu_di_zhi, she_zhi_fu_wu_di_zhi, fan_yi('account_server_placeholder'))}
      <View style={yang_shi.row}><Button onPress={() => { zhi_xing(async() => { await testAccountServer(fu_wu_di_zhi); zhang_hao.statusMessage = fan_yi('account_server_ok'); global.state_event.accountSyncUpdated() }) }}>{fan_yi('account_test_server')}</Button><Text>{zhang_hao.statusMessage}</Text></View>
    </SubTitle>
    {!zhang_hao.isLoggedIn ? <SubTitle title={zhu_ce_mo_shi ? fan_yi('account_register') : fan_yi('account_login')}>
      {xuan_ran_shu_ru(yong_hu_ming, she_zhi_yong_hu_ming, fan_yi('account_username'))}{xuan_ran_shu_ru(mi_ma, she_zhi_mi_ma, fan_yi('account_password'), true)}
      {zhu_ce_mo_shi ? <>{xuan_ran_shu_ru(you_xiang, she_zhi_you_xiang, fan_yi('account_email_optional'))}{xuan_ran_shu_ru(ni_cheng, she_zhi_ni_cheng, fan_yi('account_nickname_optional'))}</> : null}
      <View style={yang_shi.row}><Button onPress={() => { zhi_xing(async() => zhu_ce_mo_shi ? registerAccount(fu_wu_di_zhi, yong_hu_ming, mi_ma, you_xiang || undefined, ni_cheng || undefined) : loginAccount(fu_wu_di_zhi, yong_hu_ming, mi_ma)) }}>{zhu_ce_mo_shi ? fan_yi('account_register') : fan_yi('account_login')}</Button><Button onPress={() => { she_zhi_zhu_ce_mo_shi(!zhu_ce_mo_shi) }}>{zhu_ce_mo_shi ? fan_yi('account_login') : fan_yi('account_register')}</Button></View>
    </SubTitle> : <SubTitle title={fan_yi('account_signed_in')}>
      <Text>{zhang_hao.user?.displayName} (@{zhang_hao.user?.username})</Text><Text>{fan_yi('account_last_sync')}: {zhang_hao.lastSyncAt ? new Date(zhang_hao.lastSyncAt).toLocaleString() : fan_yi('account_never')}</Text><Text>{zhang_hao.lastError || zhang_hao.statusMessage}</Text>
      <View style={yang_shi.row}><Button disabled={zhang_hao.isSyncing} onPress={() => { zhi_xing(syncNow) }}>{zhang_hao.isSyncing ? fan_yi('account_syncing') : fan_yi('account_sync_now')}</Button><Button onPress={() => { zhi_xing(logoutAccount) }}>{fan_yi('account_logout')}</Button></View>
      <CheckBox check={zhang_hao.autoSync} label={fan_yi('account_auto_sync')} onChange={xin_zhi => { zhi_xing(async() => updateAccountSyncConfig({ autoSync: xin_zhi })) }} />
    </SubTitle>}
    {zhang_hao.isLoggedIn ? <SubTitle title={fan_yi('account_conflict_strategy')}>
      {(['merge', 'cloud', 'local'] as SyncConflictStrategy[]).map(ce_lve => <CheckBox key={ce_lve} check={zhang_hao.conflictStrategy === ce_lve} label={fan_yi(({ merge: 'account_strategy_merge', cloud: 'account_strategy_cloud', local: 'account_strategy_local' } as const)[ce_lve])} onChange={() => { zhi_xing(async() => updateAccountSyncConfig({ conflictStrategy: ce_lve })) }} />)}
      <Text style={yang_shi.domainTitle}>{fan_yi('account_sync_domains')}</Text>
      {tong_bu_yu_lie_biao.map(tong_bu_yu => <CheckBox key={tong_bu_yu} check={zhang_hao.enabledDomains.includes(tong_bu_yu)} label={fan_yi(({ playlists: 'account_domain_playlists', recentTracks: 'account_domain_recentTracks', preferences: 'account_domain_preferences', userApis: 'account_domain_userApis', settings: 'account_domain_settings' } as const)[tong_bu_yu])} onChange={yi_xuan => { zhi_xing(async() => updateAccountSyncConfig({ enabledDomains: yi_xuan ? [...zhang_hao.enabledDomains, tong_bu_yu] : zhang_hao.enabledDomains.filter(xiang => xiang !== tong_bu_yu) })) }} />)}
    </SubTitle> : null}
  </Section>
}
const yang_shi = createStyle({ input: { marginBottom: 8, backgroundColor: 'rgba(0,0,0,0.08)', borderRadius: 4, paddingHorizontal: 6 }, row: { flexDirection: 'row', alignItems: 'center', marginTop: 8 }, domainTitle: { marginTop: 12, marginBottom: 8 } })
