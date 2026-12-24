import { readdirSync, readFileSync } from 'node:fs'
import pg from 'pg'

export const SERVER = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/postgres'
export const addressOf = (name: string) => SERVER.replace(/\/[^/]*$/, `/${name}`)
const NAME = 'money_pocker_test'
export const DATABASE = addressOf(NAME)

const MIGRATIONS = 'supabase/migrations/'
const read = (file: string) => readFileSync(file, 'utf8')

/** A new database with a small stand-in for Supabase's own schemas, then every migration in order. */
export async function createDatabase(name: string) {
  const server = new pg.Client(SERVER)
  await server.connect()
  await server.query(`drop database if exists ${name} with (force)`)
  await server.query(`create database ${name}`)
  await server.end()

  const db = new pg.Client(addressOf(name))
  await db.connect()
  await db.query(read('tests/db/stub.sql'))
  for (const file of readdirSync(MIGRATIONS).sort()) await db.query(read(MIGRATIONS + file))
  await db.end()
}

export const setup = () => createDatabase(NAME)
