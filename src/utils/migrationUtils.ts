import { localStorageUtils } from './localStorage'
import { supabaseUtils } from './supabaseUtils'

/**
 * 로컬 스토리지의 데이터를 Supabase 데이터베이스로 마이그레이션하는 유틸리티
 */
export const migrationUtils = {
  /**
   * 로컬 스토리지에서 Supabase로 메모 데이터 마이그레이션
   * @returns 마이그레이션된 메모 개수
   */
  migrateMemosToSupabase: async (): Promise<number> => {
    try {
      // 로컬 스토리지에서 기존 메모 가져오기
      const localMemos = localStorageUtils.getMemos()
      
      if (localMemos.length === 0) {
        console.log('No memos found in localStorage to migrate')
        return 0
      }

      // Supabase 데이터베이스에 이미 데이터가 있는지 확인
      const existingMemos = await supabaseUtils.getMemos()
      if (existingMemos.length > 0) {
        console.log('Supabase already has memos, skipping migration')
        return 0
      }

      // 마이그레이션 실행
      await supabaseUtils.migrateFromLocalStorage(localMemos)
      
      console.log(`Successfully migrated ${localMemos.length} memos to Supabase`)
      return localMemos.length
    } catch (error) {
      console.error('Failed to migrate memos to Supabase:', error)
      throw error
    }
  },

  /**
   * 마이그레이션 후 로컬 스토리지 정리
   * @param createBackup 백업 생성 여부 (기본값: true)
   */
  cleanupLocalStorage: async (createBackup: boolean = true): Promise<void> => {
    try {
      if (createBackup) {
        // 백업을 위해 JSON 파일로 다운로드
        const localMemos = localStorageUtils.getMemos()
        if (localMemos.length > 0) {
          const backupData = {
            exportDate: new Date().toISOString(),
            version: '1.0',
            memos: localMemos,
          }
          
          const blob = new Blob([JSON.stringify(backupData, null, 2)], {
            type: 'application/json',
          })
          
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `memo-backup-${new Date().toISOString().split('T')[0]}.json`
          
          // 자동 다운로드
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
          
          console.log('Local storage backup created')
        }
      }

      // 로컬 스토리지 정리
      localStorageUtils.clearMemos()
      console.log('Local storage cleaned up')
    } catch (error) {
      console.error('Failed to cleanup local storage:', error)
      throw error
    }
  },

  /**
   * 전체 마이그레이션 프로세스 실행
   * @param cleanupAfter 마이그레이션 후 로컬 스토리지 정리 여부 (기본값: true)
   * @returns 마이그레이션 결과
   */
  runFullMigration: async (cleanupAfter: boolean = true): Promise<{
    migratedCount: number
    cleanedUp: boolean
  }> => {
    try {
      const migratedCount = await migrationUtils.migrateMemosToSupabase()
      
      let cleanedUp = false
      if (cleanupAfter && migratedCount > 0) {
        await migrationUtils.cleanupLocalStorage()
        cleanedUp = true
      }

      return {
        migratedCount,
        cleanedUp,
      }
    } catch (error) {
      console.error('Full migration failed:', error)
      throw error
    }
  },

  /**
   * JSON 백업 파일에서 메모 복원
   * @param file JSON 백업 파일
   */
  restoreFromBackup: async (file: File): Promise<number> => {
    try {
      const text = await file.text()
      const backupData = JSON.parse(text)
      
      if (!backupData.memos || !Array.isArray(backupData.memos)) {
        throw new Error('Invalid backup file format')
      }

      await supabaseUtils.migrateFromLocalStorage(backupData.memos)
      
      console.log(`Successfully restored ${backupData.memos.length} memos from backup`)
      return backupData.memos.length
    } catch (error) {
      console.error('Failed to restore from backup:', error)
      throw error
    }
  },
}