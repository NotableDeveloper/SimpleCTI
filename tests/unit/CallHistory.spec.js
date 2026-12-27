import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import CallHistory from '@/components/CallHistory.vue'

describe('CallHistory.vue', () => {
  const originalBaseUrl = process.env.VUE_APP_API_BASE_URL

  beforeEach(() => {
    process.env.VUE_APP_API_BASE_URL = 'http://localhost:8090'
  })

  afterEach(() => {
    process.env.VUE_APP_API_BASE_URL = originalBaseUrl
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('마운트 시 통화 이력을 조회해 테이블과 요약 통계를 렌더링한다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: [
          {
            id: 1,
            calldate: [2026, 3, 24, 10, 30, 0],
            src: '5005',
            dst: '01012345678',
            disposition: 'ANSWERED',
            duration: 90,
            billsec: 75,
            recordingFile: '20260324-103000.wav',
          },
          {
            id: 2,
            calldate: '2026-03-24T11:00:00',
            src: '5005',
            dst: '01099998888',
            disposition: 'NO ANSWER',
            duration: 15,
            billsec: 0,
            recordingFile: null,
          },
        ],
        totalElements: 2,
        totalPages: 1,
        page: 0,
      }),
    }))

    const wrapper = mount(CallHistory)
    await flushPromises()

    expect(wrapper.findAll('tbody tr.cdr-row')).toHaveLength(2)
    expect(wrapper.text()).toContain('2026-03-24 10:30:00')
    expect(wrapper.text()).toContain('01012345678')
    expect(wrapper.text()).toContain('01:30')
    expect(wrapper.findAll('.cdr-rec-btn')).toHaveLength(1)
    expect(wrapper.find('#cdr-prev-btn').attributes('disabled')).toBeDefined()
    expect(wrapper.find('#cdr-next-btn').attributes('disabled')).toBeDefined()

    const chips = wrapper.findAll('.summary-chip').map(c => c.text())
    expect(chips[0]).toContain('2건')
    expect(chips[1]).toContain('1건')
    expect(chips[2]).toContain('1건')
  })

  it('API 실패 시 에러 메시지를 표시한다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))

    const wrapper = mount(CallHistory)
    await flushPromises()

    expect(wrapper.find('.cdr-error').exists()).toBe(true)
    expect(wrapper.find('.cdr-error').text()).toContain('통화 이력을 불러오지 못했습니다.')
  })
})
