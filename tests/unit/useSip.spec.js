import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowRef } from 'vue'
import { useSip } from '@/composables/useSip'

vi.mock('sip.js', () => ({
  UserAgent: class {
    static makeURI() { return { user: '5005' } }
    async start() {}
    async stop() {}
  },
  Registerer: class {
    async register() {}
    async unregister() {}
  },
  Inviter: class {
    constructor(ua, uri, options) { this.options = options }
    stateChange = { addListener: listener => { this.emit = listener } }
    async invite() {
      this.sessionDescriptionHandler = { remoteMediaStream: new EventTarget() }
      this.delegate.onSessionDescriptionHandler(this.sessionDescriptionHandler)
    }
  },
  SessionState: { Established: 'Established', Terminated: 'Terminated' }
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
