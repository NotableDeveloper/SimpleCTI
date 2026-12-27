import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useCdr } from '@/composables/useCdr'

describe('useCdr', () => {
  const originalBaseUrl = process.env.VUE_APP_API_BASE_URL

  beforeEach(() => {
    process.env.VUE_APP_API_BASE_URL = 'http://localhost:8090'
  })

  afterEach(() => {
    process.env.VUE_APP_API_BASE_URL = originalBaseUrl
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('fetchCdr 성공 시 목록, 페이징 상태, 요약 문구를 갱신한다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: [{ id: 1, src: '5005', dst: '01012345678', disposition: 'ANSWERED' }],
        totalElements: 45,
        totalPages: 3,
        page: 1,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const cdr = useCdr()
    await cdr.fetchCdr(1)

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8090/api/cdr/list?number=&disposition=&page=1'
    )
    expect(cdr.records.value).toHaveLength(1)
    expect(cdr.totalElements.value).toBe(45)
    expect(cdr.totalPages.value).toBe(3)
    expect(cdr.currentPage.value).toBe(1)
    expect(cdr.hasPrev.value).toBe(true)
    expect(cdr.hasNext.value).toBe(true)
    expect(cdr.summaryText.value).toBe('21–40 / 총 45건')
    expect(cdr.loading.value).toBe(false)
    expect(cdr.errorMessage.value).toBe('')
  })

  it('fetchCdr 실패(HTTP 오류 또는 success=false) 시 에러 메시지를 설정한다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))

    const cdr = useCdr()
    await cdr.fetchCdr(0)
    expect(cdr.errorMessage.value).toBe('통화 이력을 불러오지 못했습니다.')

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    }))
    await cdr.fetchCdr(0)
    expect(cdr.errorMessage.value).toBe('통화 이력을 불러오지 못했습니다.')
  })

  it('applyFilter는 검색어를 trim하여 0페이지부터 재조회한다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [], totalElements: 0, totalPages: 0, page: 0 }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const cdr = useCdr()
    cdr.searchNumber.value = ' 0101234 '
    cdr.searchDisposition.value = 'ANSWERED'
    cdr.applyFilter()

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8090/api/cdr/list?number=0101234&disposition=ANSWERED&page=0'
    )
  })

  it('formatDuration이 초 단위를 MM:SS 또는 H:MM:SS로 변환한다', () => {
    const { formatDuration } = useCdr()

    expect(formatDuration(null)).toBe('—')
    expect(formatDuration(0)).toBe('00:00')
    expect(formatDuration(65)).toBe('01:05')
    expect(formatDuration(3661)).toBe('1:01:01')
  })

  it('formatCalldate가 배열(LocalDateTime)과 ISO 문자열을 포맷한다', () => {
    const { formatCalldate } = useCdr()

    expect(formatCalldate(null)).toBe('—')
    expect(formatCalldate([2026, 3, 17, 9, 5, 3])).toBe('2026-03-17 09:05:03')
    expect(formatCalldate('2026-03-17T09:05:03')).toBe('2026-03-17 09:05:03')
  })

  it('dispositionBadgeClass가 상태별 CSS 클래스를 반환한다', () => {
    const { dispositionBadgeClass } = useCdr()

    expect(dispositionBadgeClass('ANSWERED')).toBe('badge-success')
    expect(dispositionBadgeClass('NO ANSWER')).toBe('badge-error')
    expect(dispositionBadgeClass('BUSY')).toBe('badge-warning')
    expect(dispositionBadgeClass('FAILED')).toBe('badge-error')
    expect(dispositionBadgeClass('')).toBe('badge-offline')
  })
})
