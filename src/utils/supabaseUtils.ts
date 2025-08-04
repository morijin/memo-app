import { supabase } from '@/lib/supabase'
import { Memo, MemoFormData } from '@/types/memo'
import { Database } from '@/types/database.types'

type MemoRow = Database['public']['Tables']['memos']['Row']
type MemoInsert = Database['public']['Tables']['memos']['Insert']
type MemoUpdate = Database['public']['Tables']['memos']['Update']

// Database Row를 Memo 타입으로 변환하는 헬퍼 함수
const convertRowToMemo = (row: MemoRow): Memo => ({
  id: row.id,
  title: row.title,
  content: row.content,
  category: row.category,
  tags: row.tags || [],
  createdAt: row.created_at || new Date().toISOString(),
  updatedAt: row.updated_at || new Date().toISOString(),
})

// Memo를 Database Insert 타입으로 변환하는 헬퍼 함수
const convertMemoToInsert = (memo: Omit<Memo, 'id' | 'createdAt' | 'updatedAt'>): MemoInsert => ({
  title: memo.title,
  content: memo.content,
  category: memo.category,
  tags: memo.tags,
})

// Memo를 Database Update 타입으로 변환하는 헬퍼 함수
const convertMemoToUpdate = (memo: Partial<Omit<Memo, 'id' | 'createdAt' | 'updatedAt'>>): MemoUpdate => ({
  title: memo.title,
  content: memo.content,
  category: memo.category,
  tags: memo.tags,
})

export const supabaseUtils = {
  // 모든 메모 가져오기
  getMemos: async (): Promise<Memo[]> => {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching memos:', error)
        throw error
      }

      return (data || []).map(convertRowToMemo)
    } catch (error) {
      console.error('Failed to get memos:', error)
      return []
    }
  },

  // 메모 생성
  addMemo: async (formData: MemoFormData): Promise<Memo> => {
    try {
      const insertData = convertMemoToInsert(formData)
      
      const { data, error } = await supabase
        .from('memos')
        .insert(insertData)
        .select()
        .single()

      if (error) {
        console.error('Error creating memo:', error)
        throw error
      }

      return convertRowToMemo(data)
    } catch (error) {
      console.error('Failed to add memo:', error)
      throw error
    }
  },

  // 메모 업데이트
  updateMemo: async (id: string, formData: MemoFormData): Promise<Memo> => {
    try {
      const updateData = convertMemoToUpdate(formData)
      
      const { data, error } = await supabase
        .from('memos')
        .update(updateData)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('Error updating memo:', error)
        throw error
      }

      return convertRowToMemo(data)
    } catch (error) {
      console.error('Failed to update memo:', error)
      throw error
    }
  },

  // 메모 삭제
  deleteMemo: async (id: string): Promise<void> => {
    try {
      const { error } = await supabase
        .from('memos')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Error deleting memo:', error)
        throw error
      }
    } catch (error) {
      console.error('Failed to delete memo:', error)
      throw error
    }
  },

  // 특정 메모 가져오기
  getMemoById: async (id: string): Promise<Memo | null> => {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // 메모를 찾을 수 없음
          return null
        }
        console.error('Error fetching memo by id:', error)
        throw error
      }

      return convertRowToMemo(data)
    } catch (error) {
      console.error('Failed to get memo by id:', error)
      return null
    }
  },

  // 메모 검색
  searchMemos: async (query: string): Promise<Memo[]> => {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('*')
        .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error searching memos:', error)
        throw error
      }

      return (data || []).map(convertRowToMemo)
    } catch (error) {
      console.error('Failed to search memos:', error)
      return []
    }
  },

  // 카테고리별 메모 필터링
  getMemosByCategory: async (category: string): Promise<Memo[]> => {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('*')
        .eq('category', category)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching memos by category:', error)
        throw error
      }

      return (data || []).map(convertRowToMemo)
    } catch (error) {
      console.error('Failed to get memos by category:', error)
      return []
    }
  },

  // 모든 메모 삭제
  clearMemos: async (): Promise<void> => {
    try {
      const { error } = await supabase
        .from('memos')
        .delete()
        .neq('id', '') // 모든 레코드 삭제

      if (error) {
        console.error('Error clearing all memos:', error)
        throw error
      }
    } catch (error) {
      console.error('Failed to clear memos:', error)
      throw error
    }
  },

  // 로컬 스토리지 데이터를 데이터베이스로 마이그레이션
  migrateFromLocalStorage: async (localMemos: Memo[]): Promise<void> => {
    try {
      if (localMemos.length === 0) return

      // UUID 검증을 위한 정규식
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

      const insertData: MemoInsert[] = localMemos.map(memo => {
        const data: MemoInsert = {
          title: memo.title,
          content: memo.content,
          category: memo.category,
          tags: memo.tags,
          created_at: memo.createdAt,
          updated_at: memo.updatedAt,
        }

        // 유효한 UUID인 경우에만 ID 포함
        if (uuidRegex.test(memo.id)) {
          data.id = memo.id
        }
        // 유효하지 않은 UUID인 경우 데이터베이스가 자동 생성하도록 함

        return data
      })

      const { error } = await supabase
        .from('memos')
        .insert(insertData)

      if (error) {
        console.error('Error migrating memos:', error)
        throw error
      }

      console.log(`Successfully migrated ${localMemos.length} memos to database`)
    } catch (error) {
      console.error('Failed to migrate from localStorage:', error)
      throw error
    }
  },
}