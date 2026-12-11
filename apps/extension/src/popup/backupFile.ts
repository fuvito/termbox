import { makeBackup } from '../backup'
import { markBackup } from '../storage'

// Makes the backup file, hands it to the browser as a download and records the date.
export async function saveBackupFile(): Promise<string> {
  const { filename, text } = await makeBackup()
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
  await markBackup()
  return filename
}
