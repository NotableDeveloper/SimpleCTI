<template>
  <section class="inbound-desk" aria-label="인바운드 전화">
    <div class="reception" :class="{ ringing: status === 'Ringing' }">
      <div class="reception-heading"><span>INBOUND / 수신 데스크</span><span>내선 {{ extension }}</span></div>
      <div class="call-face" role="status" aria-live="polite">
        <span class="phone-mark" aria-hidden="true">↙</span>
        <p class="call-state">{{ heading }}</p>
        <h2>{{ caller || '걸려오는 전화를 기다립니다' }}</h2>
        <p class="call-help">{{ help }}</p>
        <p v-if="status === 'InCall'" class="call-clock" aria-label="통화 시간">{{ elapsed }}</p>
      </div>
      <div class="reception-actions">
        <template v-if="status === 'Ringing'">
          <button class="answer" :disabled="pending" @click="$emit('accept')">{{ pending ? '연결 중…' : '전화 받기' }}</button>
          <button class="decline" :disabled="pending" @click="$emit('reject')">거절</button>
        </template>
        <template v-else-if="status === 'InCall'">
          <button :aria-pressed="muted" @click="$emit('mute')">{{ muted ? '마이크 켜기' : '마이크 끄기' }}</button>
          <button class="decline" @click="$emit('hangup')">통화 종료</button>
        </template>
        <span v-else class="waiting-label">{{ status === 'Registered' ? '수신 준비 완료' : '상단에서 연결 상태를 확인하세요' }}</span>
      </div>
      <slot name="controls" />
    </div>
    <aside class="reception-guide">
      <span class="guide-index">RECEPTION GUIDE</span>
      <h3>전화 받을 준비</h3>
      <ol>
        <li><strong>연결 상태 확인</strong><p>상단에 ‘연결됨’이 표시되면 수신 대기 상태입니다.</p></li>
        <li><strong>마이크와 스피커 준비</strong><p>전화 받기를 누르면 브라우저의 마이크 접근을 허용해 주세요. 헤드셋 사용을 권장합니다.</p></li>
        <li><strong>이 탭을 열어 두세요</strong><p>다른 메뉴에서도 전화가 오면 이 화면으로 이동합니다. 탭을 닫으면 수신 연결이 해제됩니다.</p></li>
      </ol>
      <p class="guide-note">같은 내선을 여러 탭에서 열지 마세요.</p>
    </aside>
  </section>
</template>

<script>
export default {
  name: 'InboundCallPanel',
  props: {
    status: String, caller: String, elapsed: String, extension: String,
    muted: Boolean, pending: Boolean
  },
  emits: ['accept', 'reject', 'hangup', 'mute'],
  computed: {
    heading() {
      return { Ringing: '전화가 왔습니다', InCall: '통화 중', Registered: '수신 대기', Registering: '연결 준비 중', Dialing: '발신 연결 중' }[this.status] || '연결이 필요합니다';
    },
    help() {
      if (this.pending) return '마이크 권한을 확인하고 통화를 연결하고 있습니다.';
      if (this.status === 'Ringing') return '발신번호를 확인한 뒤 전화를 받아주세요.';
      if (this.status === 'InCall') return this.muted ? '내 마이크가 꺼져 있습니다.' : '상대방과 연결되었습니다.';
      return '수신 전화가 도착하면 이곳에 발신번호가 표시됩니다.';
    }
  }
};
</script>

<style scoped>
.inbound-desk { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(260px, 1fr); gap: 24px; }
.reception { border: 1px solid var(--color-border); border-radius: 10px; background: var(--color-card); overflow: hidden; }
.reception.ringing { border: 2px solid var(--color-success); }
.reception-heading { display: flex; justify-content: space-between; gap: 12px; padding: 18px 24px; border-bottom: 1px solid var(--color-border-soft); font-size: 12px; font-weight: 700; color: var(--color-text-secondary); }
.call-face { min-height: 290px; padding: 32px 24px; text-align: center; overflow-wrap: anywhere; }
.phone-mark { display: inline-flex; align-items: center; justify-content: center; width: 64px; height: 64px; border-radius: 50%; background: var(--color-primary-bg); color: var(--color-primary); font-size: 36px; }
.ringing .phone-mark { background: var(--color-success-bg); color: var(--color-success); }
.call-state { margin: 18px 0 10px; color: var(--color-primary); font-size: 14px; font-weight: 700; }
h2 { font-size: clamp(22px, 3vw, 34px); letter-spacing: -.03em; }
.call-help { margin-top: 14px; color: var(--color-text-secondary); font-size: 14px; line-height: 1.7; }
.call-clock { margin-top: 16px; font-family: var(--font-mono); font-size: 26px; }
.reception-actions { min-height: 90px; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 12px; padding: 20px; background: var(--color-surface-subtle); border-top: 1px solid var(--color-border-soft); }
button { min-height: 48px; padding: 12px 26px; border: 1px solid var(--color-border); border-radius: 6px; background: white; color: var(--color-text-primary); font: inherit; font-weight: 700; cursor: pointer; }
button.answer { background: var(--color-success); color: white; border-color: var(--color-success); }
button.decline { background: var(--color-error); color: white; border-color: var(--color-error); }
button:disabled { opacity: .6; cursor: wait; }
button:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 3px; }
.waiting-label { color: var(--color-text-secondary); font-size: 14px; }
.reception-guide { padding: 24px 10px; }
.guide-index { color: var(--color-primary); font-size: 11px; font-weight: 700; letter-spacing: .1em; }
h3 { margin: 12px 0 24px; font-size: 22px; }
ol { padding-left: 24px; }
li { padding: 0 0 22px 6px; font-size: 14px; }
li p { color: var(--color-text-secondary); line-height: 1.8; margin-top: 6px; }
.guide-note { border-top: 1px solid var(--color-border); padding-top: 18px; font-size: 12px; color: var(--color-text-secondary); }
@media (max-width: 800px) { .inbound-desk { grid-template-columns: 1fr; } .reception-guide { padding: 12px; } .reception-heading { padding: 16px; } }
</style>
