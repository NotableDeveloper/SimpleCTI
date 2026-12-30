import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useChannelMonitor } from '@/composables/useChannelMonitor'

class MockEventSource {
  static instances = []
  constructor(url) {
    this.url = url
    this.listeners = {}
    this.closed = false
    this.onerror = null
    MockEventSource.instances.push(this)
  }
  addEventListener(type, cb) {
    this.listeners[type] = cb
  }
  emit(type, data) {
    if (this.listeners[type]) {
      this.listeners[type]({ data })
    }
  }
  close() {
    this.closed = true
  }
}

function mountMonitor(agentAccount = '5005') {
  let api
  const Wrapper = defineComponent({
    setup() {
      api = useChannelMonitor(agentAccount)
      return () => h('div')
    },
  })
  const wrapper = mount(Wrapper)
  return { wrapper, api }
}

describe('useChannelMonitor', () => {
  beforeEach(() => {
    MockEventSource.instances = []
    vi.stubGlobal('EventSource', MockEventSource)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('connectSse 호출 시 EventSource를 연결하고 connected 이벤트에서 LIVE 상태와 스냅샷을 갱신한다', async () => {
    const { wrapper, api } = mountMonitor('5005')

    api.connectSse()
    expect(MockEventSource.instances).toHaveLength(1)
    expect(api.sseConnected.value).toBe(false)

    MockEventSource.instances[0].emit('connected', 'ok')
    expect(api.sseConnected.value).toBe(true)
    expect(fetch).toHaveBeenCalledWith('/api/channels')

    wrapper.unmount()
    expect(MockEventSource.instances[0].closed).toBe(true)
  })

  it('channel-update 이벤트로 상담사/고객 채널, linkedId, isBridged를 계산하고 Hangup 시 제거한다', () => {
    const { wrapper, api } = mountMonitor('5005')
    api.connectSse()
    const es = MockEventSource.instances[0]

    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-agent',
      linkedId: 'link-1',
      channel: 'PJSIP/5005-0001',
      callerIdNum: '5005',
      channelStateDesc: 'Ring',
      eventType: 'NewChannel',
    }))
    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-cust',
      linkedId: 'link-1',
      channel: 'PJSIP/trunk-0002',
      callerIdNum: '01012345678',
      channelStateDesc: 'Up',
      bridgeUniqueId: 'br-1',
      eventType: 'BridgeEnter',
    }))

    expect(api.activeLinkedId.value).toBe('link-1')
    expect(api.agentChannel.value?.uniqueId).toBe('u-agent')
    expect(api.customerChannel.value?.uniqueId).toBe('u-cust')
    expect(api.isBridged.value).toBe(true)

    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-cust',
      eventType: 'Hangup',
    }))

    expect(api.customerChannel.value).toBeNull()
    expect(api.isBridged.value).toBe(false)

    api.clearChannels()
    expect(Object.keys(api.channelMap.value)).toHaveLength(0)

    wrapper.unmount()
  })

  it('disconnectSse 호출 시 연결과 상태를 초기화한다', () => {
    const { wrapper, api } = mountMonitor('5005')
    api.connectSse()
    const es = MockEventSource.instances[0]
    es.emit('connected', 'ok')
    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-1',
      linkedId: 'l-1',
      channel: 'PJSIP/5005-0001',
      eventType: 'NewChannel',
    }))

    api.disconnectSse()

    expect(es.closed).toBe(true)
    expect(api.sseConnected.value).toBe(false)
    expect(Object.keys(api.channelMap.value)).toHaveLength(0)

    wrapper.unmount()
  })

  it('getStateLabel과 getStateClass가 상태별 한글 라벨과 클래스를 반환한다', () => {
    const { wrapper, api } = mountMonitor()

    expect(api.getStateLabel('Up')).toBe('통화 중')
    expect(api.getStateLabel('Ringing')).toBe('링잉')
    expect(api.getStateLabel('Hangup')).toBe('통화 종료')
    expect(api.getStateLabel('')).toBe('-')

    expect(api.getStateClass('Up')).toBe('state-up')
    expect(api.getStateClass('Dialing')).toBe('state-ringing')
    expect(api.getStateClass('Hangup')).toBe('state-down')
    expect(api.getStateClass('')).toBe('state-unknown')

    wrapper.unmount()
  })

  it('다중 내선 동시 통화 시 현재 내선 채널만 격리 표시하고 내선 변경에 반응한다', async () => {
    const { ref } = await import('vue')
    const extRef = ref('5005')
    const { wrapper, api } = mountMonitor(extRef)
    api.connectSse()
    const es = MockEventSource.instances[0]

    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-5005',
      linkedId: 'link-a',
      channel: 'PJSIP/5005-0001',
      callerIdNum: '5005',
      channelStateDesc: 'Up',
      bridgeUniqueId: 'br-a',
      eventType: 'BridgeEnter',
    }))
    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-cust-a',
      linkedId: 'link-a',
      channel: 'PJSIP/GATEWAY-0002',
      callerIdNum: '01011112222',
      channelStateDesc: 'Up',
      bridgeUniqueId: 'br-a',
      eventType: 'BridgeEnter',
    }))
    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-5006',
      linkedId: 'link-b',
      channel: 'PJSIP/5006-0003',
      callerIdNum: '5006',
      channelStateDesc: 'Up',
      bridgeUniqueId: 'br-b',
      eventType: 'BridgeEnter',
    }))
    es.emit('channel-update', JSON.stringify({
      uniqueId: 'u-cust-b',
      linkedId: 'link-b',
      channel: 'PJSIP/GATEWAY-0004',
      callerIdNum: '01033334444',
      channelStateDesc: 'Up',
      bridgeUniqueId: 'br-b',
      eventType: 'BridgeEnter',
    }))

    expect(api.agentChannel.value?.uniqueId).toBe('u-5005')
    expect(api.customerChannel.value?.callerIdNum).toBe('01011112222')
    expect(api.allActiveCalls.value).toHaveLength(2)

    extRef.value = '5006'
    expect(api.agentChannel.value?.uniqueId).toBe('u-5006')
    expect(api.customerChannel.value?.callerIdNum).toBe('01033334444')

    extRef.value = '5099'
    expect(api.agentChannel.value).toBeNull()
    expect(api.customerChannel.value).toBeNull()
    expect(api.isBridged.value).toBe(false)

    wrapper.unmount()
  })
})
