import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AppEvent, BackupState, Feeding, Measurement, Pet, Settings, Shedding } from '~/utils/types'
import type { BackupData } from '~/utils/backup'

interface SnakeDB extends DBSchema {
  meta: { key: string, value: Pet | Settings | BackupState }
  feedings: { key: string, value: Feeding }
  sheds: { key: string, value: Shedding }
  measurements: { key: string, value: Measurement }
  events: { key: string, value: AppEvent }
}

export type ListStore = 'feedings' | 'sheds' | 'measurements' | 'events'
const LIST_STORES: ListStore[] = ['feedings', 'sheds', 'measurements', 'events']

type MetaKey = 'pet' | 'settings' | 'backup'

let dbPromise: Promise<IDBPDatabase<SnakeDB>> | null = null

export function getDb() {
  if (!dbPromise) {
    if (typeof indexedDB === 'undefined') throw new Error('IndexedDB недоступна в этом браузере')
    dbPromise = openDB<SnakeDB>('snake-tracker', 1, {
      upgrade(db) {
        db.createObjectStore('meta')
        for (const s of LIST_STORES) db.createObjectStore(s, { keyPath: 'id' })
      },
      blocked() { console.warn('IndexedDB upgrade blocked') }
    })
    dbPromise.catch(() => { dbPromise = null })
  }
  return dbPromise
}

/** Strip Vue proxies before structured clone. */
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v))

export const dbApi = {
  async getMeta<T extends Pet | Settings | BackupState>(key: MetaKey): Promise<T | undefined> {
    return (await (await getDb()).get('meta', key)) as T | undefined
  },
  async setMeta(key: MetaKey, value: Pet | Settings | BackupState) {
    await (await getDb()).put('meta', plain(value), key)
  },
  async all<S extends ListStore>(store: S): Promise<SnakeDB[S]['value'][]> {
    return (await getDb()).getAll(store)
  },
  async put<S extends ListStore>(store: S, value: SnakeDB[S]['value']) {
    await (await getDb()).put(store, plain(value))
  },
  async remove(store: ListStore, id: string) {
    await (await getDb()).delete(store, id)
  },
  /** Replace everything in one transaction (import). */
  async replaceAll(data: BackupData) {
    const db = await getDb()
    const tx = db.transaction(['meta', ...LIST_STORES], 'readwrite')
    // Export reminder state is about this device, not the data: keep it
    const backupState = await tx.objectStore('meta').get('backup')
    await Promise.all([
      tx.objectStore('meta').clear(),
      ...LIST_STORES.map(s => tx.objectStore(s).clear())
    ])
    const v = plain(data)
    await Promise.all([
      tx.objectStore('meta').put(v.pet, 'pet'),
      tx.objectStore('meta').put(v.settings, 'settings'),
      ...(backupState ? [tx.objectStore('meta').put(backupState, 'backup')] : []),
      ...v.feedings.map(x => tx.objectStore('feedings').put(x)),
      ...v.sheds.map(x => tx.objectStore('sheds').put(x)),
      ...v.measurements.map(x => tx.objectStore('measurements').put(x)),
      ...v.events.map(x => tx.objectStore('events').put(x))
    ])
    await tx.done
  }
}
