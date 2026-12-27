import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useRecordings } from '@/composables/useRecordings'

describe('useRecordings', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('loadRecordings는 파일 목록을 내림차순으로 정렬하고 파일명 날짜/시각을 파싱한다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ['20260310-091500.wav', '20260315-143022.wav', 'invalid-name.wav'],
    }))

    const rec = useRecordings()
    rec.selectedRecordings.value = ['old.wav']

    await rec.loadRecordings()

    expect(rec.recordings.value).toEqual([
      'invalid-name.wav',
      '20260315-143022.wav',
      '20260310-091500.wav',
    ])
    expect(rec.selectedRecordings.value).toEqual([])
    expect(rec.lastUpdated.value).toMatch(/^\d{2}:\d{2}:\d{2}$/)
    expect(rec.parsedRecordings.value[1]).toEqual({
      filename: '20260315-143022.wav',
      datetime: { date: '2026-03-15', time: '14:30:22' },
    })
    expect(rec.parsedRecordings.value[0]).toEqual({
      filename: 'invalid-name.wav',
      datetime: { date: 'invalid-name.wav', time: '' },
    })

    expect(rec.isRefreshing.value).toBe(true)
    vi.advanceTimersByTime(700)
    expect(rec.isRefreshing.value).toBe(false)
  })

  it('isAllSelected와 isIndeterminate가 선택 상태에 따라 정확히 동작한다', () => {
    const rec = useRecordings()
    rec.recordings.value = ['a.wav', 'b.wav']

    expect(rec.isAllSelected.value).toBe(false)
    expect(rec.isIndeterminate.value).toBe(false)

    rec.selectedRecordings.value = ['a.wav']
    expect(rec.isAllSelected.value).toBe(false)
    expect(rec.isIndeterminate.value).toBe(true)

    rec.isAllSelected.value = true
    expect(rec.selectedRecordings.value).toEqual(['a.wav', 'b.wav'])
    expect(rec.isAllSelected.value).toBe(true)
    expect(rec.isIndeterminate.value).toBe(false)

    rec.isAllSelected.value = false
    expect(rec.selectedRecordings.value).toEqual([])
  })

  it('downloadSelected는 선택된 파일 수만큼 다운로드 링크를 클릭한다', () => {
    const clickSpy = vi.fn()
    const origCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      const el = origCreate(tag)
      if (tag === 'a') el.click = clickSpy
      return el
    })

    const rec = useRecordings()
    rec.selectedRecordings.value = ['20260315-143022.wav', '20260316-100000.wav']
    rec.downloadSelected()

    expect(clickSpy).toHaveBeenCalledTimes(2)
  })
})
