import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowRef } from 'vue'
import { useSip } from '@/composables/useSip'

vi.mock('sip.js', () => ({
  UserAgent: class {
    constructor(options) { this.options = options }
    static makeURI() { return { user: '5005' } }
    async start() {}
    async stop() {}
  },
  Registerer: class {
    stateChange = { addListener: listener => { this.emit = listener } }
    async register() { this.emit('Registered') }
    async unregister() {}
  },
  Inviter: class {
    state = 'Initial'
    constructor(ua, uri, options) { this.options = options }
    stateChange = { addListener: listener => { this.emit = listener } }
    async invite() {
      this.state = 'Establishing'
      this.sessionDescriptionHandler = { remoteMediaStream: new EventTarget() }
      this.delegate.onSessionDescriptionHandler(this.sessionDescriptionHandler)
    }
    async cancel() {}
    async bye() {}
  },
  RegistererState: { Registered: 'Registered', Unregistered: 'Unregistered' },
  SessionState: {
    Initial: 'Initial',
    Establishing: 'Establishing',
    Established: 'Established',
    Terminating: 'Terminating',
    Terminated: 'Terminated'
  }
}))

describe('useSip 수신 음성', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([false, true])('녹음 선택(%s)을 전달하고 수신 스트림을 종료 시 분리한다', async recording => {
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({}) } })
    const audio = { play: vi.fn().mockResolvedValue(), pause: vi.fn(), srcObject: null }
    const sip = useSip(shallowRef(audio))
    sip.sipConfig.uri = 'sip:5005@localhost'
    const { Inviter } = await import('sip.js')
    const invite = vi.spyOn(Inviter.prototype, 'invite')
    try {
      await sip.initSip()
      await sip.dial('1234', recording)
      const session = invite.mock.contexts[0]
      expect(session.options.extraHeaders).toEqual(recording ? ['X-Record-Call: true'] : [])
      const stream = session.sessionDescriptionHandler.remoteMediaStream
      expect(audio.srcObject).toBe(stream)
      stream.dispatchEvent(new Event('addtrack'))
      session.emit('Established')
      expect(audio.srcObject).toBe(stream)
      expect(audio.play).toHaveBeenCalledTimes(1)
      session.emit('Terminated')
      expect(audio.pause).toHaveBeenCalledOnce()
      expect(audio.srcObject).toBeNull()
    } finally {
      invite.mockRestore()
      await sip.destroySip()
    }
  })
})


describe('인바운드 통화 수명 주기', () => {
  afterEach(() => vi.restoreAllMocks())
  async function receiver() {
    const { UserAgent } = await import('sip.js')
    const start = vi.spyOn(UserAgent.prototype, 'start')
    const sip = useSip(shallowRef(null))
    sip.sipConfig.uri = 'sip:5005@localhost'
    await sip.initSip()
    const ua = start.mock.contexts.at(-1)
    const incoming = () => {
      const call = {
        remoteIdentity: { uri: { user: '01012345678' } },
        stateChange: { addListener: listener => { call.emit = listener } },
        accept: vi.fn().mockResolvedValue(), reject: vi.fn().mockResolvedValue()
      }
      ua.options.delegate.onInvite(call)
      return call
    }
    return { sip, incoming, ua }
  }
  it('응답 전 CANCEL을 받으면 대기 상태로 돌아온다', async () => {
    const { sip, incoming } = await receiver()
    const call = incoming()
    expect(sip.callStatus.value).toBe('Ringing')
    expect(sip.remoteCaller.value).toBe('01012345678')
    call.emit('Terminated')
    expect(sip.incomingInvitation.value).toBeNull()
    expect(sip.remoteCaller.value).toBe('')
    expect(sip.callStatus.value).toBe('Registered')
    await sip.destroySip()
  })
  it('중복 착신은 486으로 거절하고 기존 통화를 유지한다', async () => {
    const { sip, incoming } = await receiver()
    const first = incoming()
    const second = incoming()
    expect(second.reject).toHaveBeenCalledWith({ statusCode: 486 })
    expect(sip.incomingInvitation.value).toBe(first)
    await sip.destroySip()
  })
  it('응답 중 중복 클릭을 막고 Established 이후에만 통화 중이 된다', async () => {
    const { sip, incoming } = await receiver()
    const call = incoming()
    let resolve
    call.accept.mockImplementation(() => new Promise(r => { resolve = r }))
    const pending = sip.acceptIncomingCall()
    await sip.acceptIncomingCall()
    expect(call.accept).toHaveBeenCalledTimes(1)
    expect(sip.callStatus.value).toBe('Ringing')
    resolve()
    await pending
    call.emit('Established')
    expect(sip.callStatus.value).toBe('InCall')
    expect(sip.remoteCaller.value).toBe('01012345678')
    call.emit('Terminated')
    await sip.destroySip()
  })
  it('마이크 오류 시 초대를 종료하고 오류를 표시한다', async () => {
    const { sip, incoming } = await receiver()
    const call = incoming()
    call.accept.mockRejectedValue(new Error('Permission denied'))
    await sip.acceptIncomingCall()
    expect(call.reject).toHaveBeenCalledWith({ statusCode: 480 })
    expect(sip.sipError.value).toContain('마이크')
    expect(sip.callStatus.value).toBe('Registered')
    expect(sip.isAnswering.value).toBe(false)
    await sip.destroySip()
  })
  it('대기 중 종료는 BYE 대신 초대를 거절한다', async () => {
    const { sip, incoming } = await receiver()
    const call = incoming()
    await sip.hangup()
    expect(call.reject).toHaveBeenCalledWith({ statusCode: 486 })
    expect(sip.incomingInvitation.value).toBeNull()
    await sip.destroySip()
  })
  it('전송 연결이 끊어지면 수신 준비 상태를 해제한다', async () => {
    const { sip, ua } = await receiver()
    ua.options.delegate.onDisconnect()
    expect(sip.callStatus.value).toBe('Idle')
    expect(sip.sipError.value).toContain('끊어졌습니다')
    await sip.destroySip()
  })
})

describe('다중 내선 전환 및 내선별 종료', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    window.sessionStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  it('switchExtension으로 내선을 변경하면 sessionStorage·URL·SIP 재등록에 반영된다', async () => {
    const { UserAgent } = await import('sip.js')
    const makeUriSpy = vi.spyOn(UserAgent, 'makeURI').mockImplementation(uri => {
      const m = String(uri || '').match(/^sip:([^@]+)@(.+)$/)
      return m ? { user: m[1], host: m[2] } : undefined
    })
    const sip = useSip(shallowRef(null))
    sip.sipConfig.uri = 'sip:5005@localhost'
    await sip.initSip()

    const switched = await sip.switchExtension('5006')
    expect(switched).toBe(true)
    expect(sip.activeExtension.value).toBe('5006')
    expect(window.sessionStorage.getItem('simple_cti_extension')).toBe('5006')
    expect(new URLSearchParams(window.location.search).get('ext')).toBe('5006')
    expect(makeUriSpy).toHaveBeenLastCalledWith('sip:5006@localhost')

    await sip.destroySip()
  })

  it('통화 중에는 switchExtension을 차단하고 안내 오류를 표시한다', async () => {
    const sip = useSip(shallowRef(null))
    sip.sipConfig.uri = 'sip:5005@localhost'
    await sip.initSip()
    sip.callStatus.value = 'InCall'

    const switched = await sip.switchExtension('5006')
    expect(switched).toBe(false)
    expect(sip.activeExtension.value).toBe('5005')
    expect(sip.sipError.value).toContain('통화 중')

    await sip.destroySip()
  })

  it('hangup 호출 시 현재 활성 내선 파라미터로 /api/hangup을 요청한다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) })
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({}) } })

    const sip = useSip(shallowRef(null))
    sip.sipConfig.uri = 'sip:5005@localhost'
    await sip.initSip()
    await sip.switchExtension('5006')
    await sip.dial('5005', false)
    await sip.hangup()

    expect(fetchMock).toHaveBeenCalledWith('/api/hangup?extension=5006', { method: 'POST' })
    await sip.destroySip()
  })
})

describe('보류 · Attended 호 전환 · 3자 통화', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    window.sessionStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  async function establishPrimaryCall() {
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({}) } })
    const audio = { play: vi.fn().mockResolvedValue(), pause: vi.fn(), srcObject: null }
    const { Inviter } = await import('sip.js')
    const inviteSpy = vi.spyOn(Inviter.prototype, 'invite')
    const sip = useSip(shallowRef(audio))
    sip.sipConfig.uri = 'sip:5005@localhost'
    await sip.initSip()
    await sip.dial('01012345678', false)
    const primary = inviteSpy.mock.contexts.at(-1)
    primary.refer = vi.fn().mockResolvedValue()
    primary.state = 'Established'
    primary.emit('Established')
    return { sip, primary, inviteSpy, audio }
  }

  it('toggleHold가 SDP modifier로 re-INVITE 보류/재개를 수행한다', async () => {
    const { sip, inviteSpy } = await establishPrimaryCall()
    inviteSpy.mockClear()

    expect(await sip.toggleHold()).toBe(true)
    expect(sip.isOnHold.value).toBe(true)
    const holdMod = inviteSpy.mock.calls[0][0].sessionDescriptionHandlerModifiers[0]
    const heldSdp = await holdMod({ type: 'offer', sdp: 'v=0\r\na=sendrecv\r\n' })
    expect(heldSdp.sdp).toContain('a=sendonly')

    expect(await sip.toggleHold()).toBe(true)
    expect(sip.isOnHold.value).toBe(false)
    const unholdMod = inviteSpy.mock.calls[1][0].sessionDescriptionHandlerModifiers[0]
    const unheldSdp = await unholdMod({ type: 'offer', sdp: 'v=0\r\na=sendonly\r\n' })
    expect(unheldSdp.sdp).toContain('a=sendrecv')

    await sip.destroySip()
  })

  it('Attended Transfer: 보류 → 협의 발신 → 연결 후 REFER로 전환 완료한다', async () => {
    const { sip, primary, inviteSpy } = await establishPrimaryCall()

    expect(await sip.startAttendedTransfer('5006')).toBe(true)
    expect(sip.isOnHold.value).toBe(true)
    expect(sip.consultStatus.value).toBe('Dialing')
    expect(sip.consultTarget.value).toBe('5006')

    const consult = inviteSpy.mock.contexts.at(-1)
    expect(consult).not.toBe(primary)
    consult.state = 'Established'
    consult.emit('Established')
    expect(sip.consultStatus.value).toBe('Established')

    expect(await sip.completeAttendedTransfer()).toBe(true)
    expect(primary.refer).toHaveBeenCalledWith(consult)

    await sip.destroySip()
  })

  it('Attended Transfer 취소 시 협의 세션을 종료하고 고객 보류를 해제한다', async () => {
    const { sip, inviteSpy } = await establishPrimaryCall()
    await sip.startAttendedTransfer('5006')
    const consult = inviteSpy.mock.contexts.at(-1)
    const cancelSpy = vi.spyOn(consult, 'cancel')

    await sip.cancelAttendedTransfer()
    expect(cancelSpy).toHaveBeenCalled()
    expect(sip.consultStatus.value).toBe('Idle')
    expect(sip.isOnHold.value).toBe(false)

    await sip.destroySip()
  })

  it('startConference가 /api/calls/conference를 호출하고 roomId를 저장한다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, roomId: 'conf-5005-1234' })
    })
    vi.stubGlobal('fetch', fetchMock)
    const { sip } = await establishPrimaryCall()

    expect(await sip.startConference('5006')).toBe(true)
    expect(fetchMock).toHaveBeenCalledWith('/api/calls/conference?extension=5005&inviteNumber=5006', { method: 'POST' })
    expect(sip.conferenceRoom.value).toBe('conf-5005-1234')

    await sip.destroySip()
  })

  it('mergeToConference가 /api/calls/conference/merge 호출 후 협의 세션을 주 세션으로 승격한다', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, roomId: 'conf-5005-7777' })
    })
    vi.stubGlobal('fetch', fetchMock)
    const { sip, primary, inviteSpy } = await establishPrimaryCall()
    const oldByeSpy = vi.spyOn(primary, 'bye')

    await sip.startAttendedTransfer('5006')
    const consult = inviteSpy.mock.contexts.at(-1)
    consult.state = 'Established'
    consult.emit('Established')

    expect(await sip.mergeToConference()).toBe(true)
    expect(fetchMock).toHaveBeenCalledWith('/api/calls/conference/merge?extension=5005', { method: 'POST' })
    expect(sip.conferenceRoom.value).toBe('conf-5005-7777')
    expect(sip.consultStatus.value).toBe('Idle')
    expect(sip.isOnHold.value).toBe(false)
    expect(oldByeSpy).toHaveBeenCalled()

    await sip.destroySip()
  })
})
