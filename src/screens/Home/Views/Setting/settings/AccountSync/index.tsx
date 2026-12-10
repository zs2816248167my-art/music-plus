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

const domains: SyncDomain[] = [...ALL_SYNC_DOMAINS]
export default () => {
  const t = useI18n(); const account = useAccountState()
  const [url, setUrl] = useState(account.serverUrl); const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [email, setEmail] = useState(''); const [displayName, setDisplayName] = useState(''); const [register, setRegister] = useState(false)
  const run = (fn: () => Promise<unknown>) => { void fn().catch(error => { account.lastError = error instanceof Error ? error.message : String(error); global.state_event.accountSyncUpdated() }) }
  const field = (value: string, setter: (v: string) => void, placeholder: string, secureTextEntry = false) => <Input value={value} onChangeText={setter} placeholder={placeholder} secureTextEntry={secureTextEntry} style={styles.input} />
  return <Section title={t('setting_account_sync')}>
    <SubTitle title={t('account_server')}>
      {field(url, setUrl, t('account_server_placeholder'))}
      <View style={styles.row}><Button onPress={() => { run(async() => { await testAccountServer(url); account.statusMessage = t('account_server_ok'); global.state_event.accountSyncUpdated() }) }}>{t('account_test_server')}</Button><Text>{account.statusMessage}</Text></View>
    </SubTitle>
    {!account.isLoggedIn ? <SubTitle title={register ? t('account_register') : t('account_login')}>
      {field(username, setUsername, t('account_username'))}{field(password, setPassword, t('account_password'), true)}
      {register ? <>{field(email, setEmail, t('account_email_optional'))}{field(displayName, setDisplayName, t('account_nickname_optional'))}</> : null}
      <View style={styles.row}><Button onPress={() => { run(async() => register ? registerAccount(url, username, password, email || undefined, displayName || undefined) : loginAccount(url, username, password)) }}>{register ? t('account_register') : t('account_login')}</Button><Button onPress={() => { setRegister(!register) }}>{register ? t('account_login') : t('account_register')}</Button></View>
    </SubTitle> : <SubTitle title={t('account_signed_in')}>
      <Text>{account.user?.displayName} (@{account.user?.username})</Text><Text>{t('account_last_sync')}: {account.lastSyncAt ? new Date(account.lastSyncAt).toLocaleString() : t('account_never')}</Text><Text>{account.lastError || account.statusMessage}</Text>
      <View style={styles.row}><Button disabled={account.isSyncing} onPress={() => { run(syncNow) }}>{account.isSyncing ? t('account_syncing') : t('account_sync_now')}</Button><Button onPress={() => { run(logoutAccount) }}>{t('account_logout')}</Button></View>
      <CheckBox check={account.autoSync} label={t('account_auto_sync')} onChange={value => { run(async() => updateAccountSyncConfig({ autoSync: value })) }} />
    </SubTitle>}
    {account.isLoggedIn ? <SubTitle title={t('account_conflict_strategy')}>
      {(['merge', 'cloud', 'local'] as SyncConflictStrategy[]).map(value => <CheckBox key={value} check={account.conflictStrategy === value} label={t(({ merge: 'account_strategy_merge', cloud: 'account_strategy_cloud', local: 'account_strategy_local' } as const)[value])} onChange={() => { run(async() => updateAccountSyncConfig({ conflictStrategy: value })) }} />)}
      <Text style={styles.domainTitle}>{t('account_sync_domains')}</Text>
      {domains.map(domain => <CheckBox key={domain} check={account.enabledDomains.includes(domain)} label={t(({ playlists: 'account_domain_playlists', recentTracks: 'account_domain_recentTracks', preferences: 'account_domain_preferences', userApis: 'account_domain_userApis', settings: 'account_domain_settings' } as const)[domain])} onChange={checked => { run(async() => updateAccountSyncConfig({ enabledDomains: checked ? [...account.enabledDomains, domain] : account.enabledDomains.filter(item => item !== domain) })) }} />)}
    </SubTitle> : null}
  </Section>
}
const styles = createStyle({ input: { marginBottom: 8, backgroundColor: 'rgba(0,0,0,0.08)', borderRadius: 4, paddingHorizontal: 6 }, row: { flexDirection: 'row', alignItems: 'center', marginTop: 8 }, domainTitle: { marginTop: 12, marginBottom: 8 } })
