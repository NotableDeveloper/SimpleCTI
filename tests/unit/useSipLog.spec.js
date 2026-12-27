import { describe, it, expect } from 'vitest'
import { ref } from 'vue'
import { useSipLog } from '@/composables/useSipLog'

describe('useSipLog', () => {
  it('handleSipLogConnector가 송수신 SIP 메시지를 파싱하고 Keep-Alive는 무시한다', () => {
    const log = useSipLog(ref(null))

    log.handleSipLogConnector('debug', 'sip.Transport', undefined,
      'Sending WebSocket message:\n\nINVITE sip:01012345678@pbx.local SIP/2.0\r\nVia: SIP/2.0/WSS'
    )
    log.handleSipLogConnector('debug', 'sip.Transport', undefined,
      'Received WebSocket text message:\n\nSIP/2.0 200 OK\r\nContent-Length: 0'
    )
    log.handleSipLogConnector('debug', 'sip.Transport', undefined,
      'Sending WebSocket message:\n\n\r\n\r\n'
    )

    expect(log.sipLogs.value).toHaveLength(2)
    expect(log.sendCount.value).toBe(1)
    expect(log.recvCount.value).toBe(1)
    expect(log.sipLogs.value[0].summary).toBe('INVITE')
    expect(log.sipLogs.value[0].direction).toBe('send')
    expect(log.sipLogs.value[1].summary).toBe('200 OK')
    expect(log.sipLogs.value[1].direction).toBe('recv')
  })

  it('필터(request, 2xx, 4xx)와 filterCount, getSipTypeClass가 올바르게 동작한다', () => {
    const log = useSipLog(ref(null))

    log.addSipLog('send', 'INVITE sip:1000@pbx SIP/2.0')
    log.addSipLog('recv', 'SIP/2.0 180 Ringing')
    log.addSipLog('recv', 'SIP/2.0 200 OK')
    log.addSipLog('recv', 'SIP/2.0 401 Unauthorized')

    expect(log.filterCount('request')).toBe(1)
    expect(log.filterCount('1xx')).toBe(1)
    expect(log.filterCount('2xx')).toBe(1)
    expect(log.filterCount('4xx')).toBe(1)

    log.sipLogFilter.value = '2xx'
    expect(log.filteredSipLogs.value).toHaveLength(1)
    expect(log.filteredSipLogs.value[0].summary).toBe('200 OK')

    log.sipLogFilter.value = 'request'
    expect(log.filteredSipLogs.value).toHaveLength(1)
    expect(log.filteredSipLogs.value[0].summary).toBe('INVITE')

    expect(log.getSipTypeClass('INVITE')).toBe('type-invite')
    expect(log.getSipTypeClass('200 OK')).toBe('type-2xx')
    expect(log.getSipTypeClass('401 Unauthorized')).toBe('type-4xx')
  })

  it('toggleDetail과 clearSipLogs가 상태를 정상 갱신한다', () => {
    const log = useSipLog(ref(null))
    log.addSipLog('send', 'BYE sip:1000@pbx SIP/2.0')

    const entry = log.sipLogs.value[0]
    expect(entry.expanded).toBe(false)
    log.toggleDetail(entry)
    expect(entry.expanded).toBe(true)

    log.clearSipLogs()
    expect(log.sipLogs.value).toHaveLength(0)
    expect(log.sendCount.value).toBe(0)
    expect(log.recvCount.value).toBe(0)
  })
})
