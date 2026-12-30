import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import App from '@/App.vue'
import InboundCallPanel from '@/components/dialer/InboundCallPanel.vue'

describe('인바운드 화면', () => {
  it('착신, 응답, 음소거, 종료 상태에 맞는 조작을 제공한다', async () => {
    const page = shallowMount(InboundCallPanel, { props: { status: 'Ringing', caller: '01012345678', extension: '5005' } })
    expect(page.text()).toContain('01012345678')
    await page.find('.answer').trigger('click')
    expect(page.emitted('accept')).toHaveLength(1)
    await page.setProps({ pending: true })
    expect(page.find('.answer').element.disabled).toBe(true)
    await page.setProps({ status: 'InCall', pending: false, muted: true, elapsed: '00:12' })
    expect(page.text()).toContain('00:12')
    expect(page.find('[aria-pressed]').attributes('aria-pressed')).toBe('true')
    await page.find('.decline').trigger('click')
    expect(page.emitted('hangup')).toHaveLength(1)
    page.unmount()
  })
  it('다른 메뉴에서 착신 시 같은 SIP 소유 컴포넌트를 유지하고 인바운드로 이동한다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'UP' }) }))
    window.location.hash = 'inbound'
    const app = shallowMount(App)
    try {
      await app.vm.$nextTick()
      const original = app.vm.$refs.dialerView
      expect(original).toBeTruthy()
      app.vm.navigateTo('cdr')
      await app.vm.$nextTick()
      expect(app.vm.$refs.dialerView).toBe(original)
      app.vm.handleCallStateChange({ callStatus: 'Ringing', isInProgress: true, isIncoming: true, targetNumber: '01012345678' })
      await app.vm.$nextTick()
      expect(app.vm.currentView).toBe('inbound')
      expect(app.vm.$refs.dialerView).toBe(original)
    } finally {
      app.unmount()
      vi.unstubAllGlobals()
      window.location.hash = ''
    }
  })
})
