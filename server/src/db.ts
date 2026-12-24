import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

// 用户表行结构
export interface UserRow {
  id: string
  username: string
  email: string | null
  password_hash: string
  display_name: string
  created_at: number
  updated_at: number
}

// 同步数据域表行结构
export interface DomainRow {
  user_id: string
  domain: string
  version: number
  data_json: string
  hash: string
  updated_at: number
}

// 打开并初始化云同步 SQLite 数据库
export function openDatabase(shu_ju_ku_wen_jian_ming: string): DatabaseSync {
  mkdirSync(dirname(shu_ju_ku_wen_jian_ming), { recursive: true })
  const shu_ju_ku = new DatabaseSync(shu_ju_ku_wen_jian_ming)
  shu_ju_ku.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE,
      email TEXT UNIQUE, password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE, device_name TEXT, platform TEXT,
      expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL, revoked_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS sync_domains (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      domain TEXT NOT NULL, version INTEGER NOT NULL, data_json TEXT NOT NULL,
      hash TEXT NOT NULL, updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, domain)
    );
  `)
  return shu_ju_ku
}
