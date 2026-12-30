import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CallControlPanel from '@/components/dialer/CallControlPanel.vue'

describe('CallControlPanel.vue', () => {
  const baseProps = {
    activeExtension: '5005',
    availableExtensions: [
      { extension: '5005', role: 'AGENT' },
      { extension: '5006', role: 'AGENT' },
      { extension: '5099', role: 'SUPERVISOR' }
    ],
    isOnHold: false,
    consultStatus: 'Idle',
    consultTarget: '',
    conferenceRoom: '',
    monitorConferenceRoom: '',
    conferenceParticipants: []
  }

  it('보류 버튼 클릭, 빠른 대상 선택 후 협의 발신·3자 초대 이벤트를 발생시킨다', async () => {
    const wrapper = mount(CallControlPanel, { props: baseProps })

    await wrapper.find('.ctrl-btn--hold').trigger('click')
    expect(wrapper.emitted('toggle-hold')).toHaveLength(1)

    const transferInput = wrapper.find('input[aria-label="협의 전환 대상 번호"]')
    await transferInput.setValue('5006')
    await wrapper.find('.ctrl-btn--primary').trigger('click')
    expect(wrapper.emitted('start-transfer')?.[0]).toEqual(['5006'])

    const confInput = wrapper.find('input[aria-label="3자 통화 초대 번호"]')
    await confInput.setValue('5099')
    await wrapper.find('.ctrl-btn--secondary').trigger('click')
    expect(wrapper.emitted('start-conference')?.[0]).toEqual(['5099'])

    wrapper.unmount()
  })

  it('협의 통화 연결 상태에서 전환 완료·3자 합치기·협의 취소 버튼을 활성화하고 이벤트를 발생시킨다', async () => {
    const wrapper = mount(CallControlPanel, {
      props: {
        ...baseProps,
        isOnHold: true,
        consultStatus: 'Established',
        consultTarget: '5006'
      }
    })

    expect(wrapper.text()).toContain('보류 중')
    expect(wrapper.text()).toContain('5006')
    expect(wrapper.text()).toContain('협의 통화 중')

    await wrapper.find('.ctrl-btn--success').trigger('click')
    await wrapper.find('.ctrl-btn--primary').trigger('click')
    await wrapper.find('.ctrl-btn--danger').trigger('click')

    expect(wrapper.emitted('complete-transfer')).toHaveLength(1)
    expect(wrapper.emitted('merge-conference')).toHaveLength(1)
    expect(wrapper.emitted('cancel-transfer')).toHaveLength(1)

    wrapper.unmount()
  })

  it('ConfBridge 참가자 목록에서 본인 외 참가자 퇴장 이벤트를 발생시킨다', async () => {
    const wrapper = mount(CallControlPanel, {
      props: {
        ...baseProps,
        monitorConferenceRoom: 'conf-5005-1234',
        conferenceParticipants: [
          { uniqueId: 'u-1', channel: 'PJSIP/5005-0001', callerIdNum: '5005' },
          { uniqueId: 'u-2', channel: 'PJSIP/5006-0002', callerIdNum: '5006' }
        ]
      }
    })

    expect(wrapper.text()).toContain('conf-5005-1234')
    expect(wrapper.text()).toContain('참가자 (2명)')
    const kickButtons = wrapper.findAll('.participant-kick')
    expect(kickButtons).toHaveLength(1)

    await kickButtons[0].trigger('click')
    expect(wrapper.emitted('kick-participant')?.[0]).toEqual([
      { channel: 'PJSIP/5006-0002', roomId: 'conf-5005-1234' }
    ])

    wrapper.unmount()
  })
})
