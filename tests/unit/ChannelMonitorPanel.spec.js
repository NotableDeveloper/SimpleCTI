import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import ChannelMonitorPanel from '@/components/dialer/ChannelMonitorPanel.vue'

class MockEventSource {
  static instances = []
  constructor(url) {
    this.url = url
    this.listeners = {}
    this.closed = false
    MockEventSource.instances.push(this)
  }
  addEventListener(type, cb) {
    this.listeners[type] = cb
  }
  emit(type, data) {
    if (this.listeners[type]) this.listeners[type]({ data })
  }
  close() {
    this.closed = true
  }
}

describe('ChannelMonitorPanel.vue', () => {
  beforeEach(() => {
    MockEventSource.instances = []
    vi.stubGlobal('EventSource', MockEventSource)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('초기 렌더링 시 OFF 배지와 대기 문구를 표시한다', () => {
    const wrapper = mount(ChannelMonitorPanel, { props: { agentAccount: '5005' } })

    expect(wrapper.find('.sse-badge').text()).toBe('OFF')
    expect(wrapper.text()).toContain('고객 채널 대기 중...')
    expect(wrapper.text()).toContain('상담사 채널 대기 중...')
    expect(wrapper.find('.monitor-footer').exists()).toBe(false)

    wrapper.unmount()
  })

  it('SSE 브리지 이벤트 수신 시 상담사/고객 카드, Bridge ID 푸터를 표시하고 초기화 버튼으로 비운다', async () => {
    const wrapper = mount(ChannelMonitorPanel, { props: { agentAccount: '5005' } })
    const es = MockEventSource.instances[0]

    expect(es.url).toBe('/api/channel-events')
    es.emit('connected', 'ok')
    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-agent',
      linkedId: 'link-100',
      channel: 'PJSIP/5005-0001',
      callerIdNum: '5005',
      channelStateDesc: 'Up',
      bridgeUniqueId: 'br-100',
      eventType: 'BridgeEnter',
    }))
    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-customer',
      linkedId: 'link-100',
      channel: 'PJSIP/trunk-0002',
      callerIdNum: '01055556666',
      channelStateDesc: 'Up',
      bridgeUniqueId: 'br-100',
      eventType: 'BridgeEnter',
    }))
    await nextTick()

    expect(wrapper.find('.sse-badge').text()).toBe('LIVE')
    expect(wrapper.find('.customer-card').text()).toContain('01055556666')
    expect(wrapper.find('.agent-card').text()).toContain('5005')
    expect(wrapper.find('.v-connector').classes()).toContain('v-connector--active')
    expect(wrapper.find('.monitor-footer').text()).toContain('link-100')
    expect(wrapper.find('.monitor-footer').text()).toContain('br-100')

    await wrapper.find('.monitor-clear-btn').trigger('click')
    expect(wrapper.text()).toContain('고객 채널 대기 중...')
    expect(wrapper.find('.monitor-footer').exists()).toBe(false)

    wrapper.unmount()
  })
})
