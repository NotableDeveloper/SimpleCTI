package simple.simple_cti.ami;

import org.asteriskjava.manager.ManagerConnection;
import org.asteriskjava.manager.event.BridgeEnterEvent;
import org.asteriskjava.manager.event.BridgeLeaveEvent;
import org.asteriskjava.manager.event.CdrEvent;
import org.asteriskjava.manager.event.HangupEvent;
import org.asteriskjava.manager.event.NewChannelEvent;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.junit.jupiter.MockitoExtension;
import simple.simple_cti.dto.ChannelInfo;
import simple.simple_cti.service.ChannelMonitorService;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * ChannelEventListener 단위 테스트
 *
 * [A방식 Mock 전략]
 * - ChannelEventListener: 실제 객체 — AMI 채널 이벤트 처리 및 channelMap 상태 관리가 실제로 실행됨
 * - AmiConnectionManager: Mockito.mock() — @PostConstruct 리스너 등록 검증 및 ManagerConnection 제어
 * - ManagerConnection: Mockito.mock() — AMI 경계
 * - ChannelMonitorService: Mockito.mock() — SSE Push 경계
 *
 * 비동기(executorService.submit) 처리 검증: Mockito timeout(1000)으로 최대 1초 대기
 */
@ExtendWith(MockitoExtension.class)
class ChannelEventListenerTest {

    private AmiConnectionManager amiConnectionManager;
    private ChannelMonitorService channelMonitorService;
    private ManagerConnection managerConnection;
    private ChannelEventListener channelEventListener;

    @BeforeEach
    void setUp() {
        amiConnectionManager = mock(AmiConnectionManager.class);
        channelMonitorService = mock(ChannelMonitorService.class);
        managerConnection = mock(ManagerConnection.class);
        channelEventListener = new ChannelEventListener(amiConnectionManager, channelMonitorService);
    }

    @AfterEach
    void tearDown() {
        channelEventListener.cleanup();
    }

    // -------------------------------------------------------------------------
    // init()
    // -------------------------------------------------------------------------

    @Test
    void init_AMI가_연결된_상태이면_리스너를_등록한다() {
        // Given
        when(amiConnectionManager.getManagerConnection()).thenReturn(managerConnection);

        // When
        channelEventListener.init();

        // Then
        verify(managerConnection).addEventListener(channelEventListener);
    }

    @Test
    void init_AMI_연결이_null이면_리스너를_등록하지_않는다() {
        // Given
        when(amiConnectionManager.getManagerConnection()).thenReturn(null);

        // When & Then
        assertDoesNotThrow(() -> channelEventListener.init());
        verify(managerConnection, never()).addEventListener(any());
    }

    // -------------------------------------------------------------------------
    // NewChannelEvent
    // -------------------------------------------------------------------------

    @Test
    void onManagerEvent_NewChannelEvent_수신시_채널맵에_등록하고_SSE로_전송한다() {
        // Given
        NewChannelEvent event = buildNewChannelEvent("1712345678.1", "1712345678.0", "PJSIP/5005-00000001");
        ArgumentCaptor<ChannelInfo> captor = ArgumentCaptor.forClass(ChannelInfo.class);

        // When
        channelEventListener.onManagerEvent(event);

        // Then
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(captor.capture());
        ChannelInfo pushed = captor.getValue();
        assertEquals("1712345678.1", pushed.getUniqueId());
        assertEquals("1712345678.0", pushed.getLinkedId());
        assertEquals("PJSIP/5005-00000001", pushed.getChannel());
        assertEquals("5005", pushed.getCallerIdNum());
        assertEquals("Agent", pushed.getCallerIdName());
        assertEquals("01012345678", pushed.getConnectedLineNum());
        assertEquals("Customer", pushed.getConnectedLineName());
        assertEquals("4", pushed.getChannelState());
        assertEquals("Ring", pushed.getChannelStateDesc());
        assertEquals("outbound_sample", pushed.getContext());
        assertEquals("01012345678", pushed.getExten());
        assertEquals("NewChannel", pushed.getEventType());
        assertSame(pushed, channelEventListener.getChannelMap().get("1712345678.1"));
    }

    @Test
    void onManagerEvent_NewChannelEvent의_uniqueId가_null이면_무시한다() {
        // Given
        NewChannelEvent event = new NewChannelEvent(this);
        event.setUniqueId(null);
        event.setChannel("PJSIP/5005-00000001");

        // When
        channelEventListener.onManagerEvent(event);

        // Then
        verify(channelMonitorService, after(200).never()).pushChannelUpdate(any());
        assertTrue(channelEventListener.getChannelMap().isEmpty());
    }

    // -------------------------------------------------------------------------
    // HangupEvent
    // -------------------------------------------------------------------------

    @Test
    void onManagerEvent_HangupEvent_수신시_기존_채널을_맵에서_제거하고_종료정보를_전송한다() {
        // Given: 먼저 NewChannelEvent로 채널 등록 완료 대기
        NewChannelEvent newEvent = buildNewChannelEvent("1712345678.2", "1712345678.0", "PJSIP/5005-00000002");
        channelEventListener.onManagerEvent(newEvent);
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(any(ChannelInfo.class));
        assertTrue(channelEventListener.getChannelMap().containsKey("1712345678.2"));

        reset(channelMonitorService);

        HangupEvent hangupEvent = new HangupEvent(this);
        hangupEvent.setUniqueId("1712345678.2");
        hangupEvent.setChannel("PJSIP/5005-00000002");
        hangupEvent.setCause(16);
        hangupEvent.setCauseTxt("Normal Clearing");
        ArgumentCaptor<ChannelInfo> captor = ArgumentCaptor.forClass(ChannelInfo.class);

        // When
        channelEventListener.onManagerEvent(hangupEvent);

        // Then
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(captor.capture());
        ChannelInfo pushed = captor.getValue();
        assertEquals("1712345678.2", pushed.getUniqueId());
        assertEquals("1712345678.0", pushed.getLinkedId());
        assertEquals("Hangup", pushed.getChannelStateDesc());
        assertEquals("Hangup", pushed.getEventType());
        assertEquals(16, pushed.getCause());
        assertEquals("Normal Clearing", pushed.getCauseTxt());
        assertFalse(channelEventListener.getChannelMap().containsKey("1712345678.2"));
    }

    @Test
    void onManagerEvent_HangupEvent_수신시_맵에_없는_채널도_종료이벤트를_전송한다() {
        // Given
        HangupEvent hangupEvent = new HangupEvent(this);
        hangupEvent.setUniqueId("1712345678.99");
        hangupEvent.setLinkedId("1712345678.90");
        hangupEvent.setChannel("PJSIP/trunk-00000099");
        hangupEvent.setCallerIdNum("01099998888");
        hangupEvent.setCause(17);
        hangupEvent.setCauseTxt("User busy");
        ArgumentCaptor<ChannelInfo> captor = ArgumentCaptor.forClass(ChannelInfo.class);

        // When
        channelEventListener.onManagerEvent(hangupEvent);

        // Then
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(captor.capture());
        ChannelInfo pushed = captor.getValue();
        assertEquals("1712345678.99", pushed.getUniqueId());
        assertEquals("1712345678.90", pushed.getLinkedId());
        assertEquals("PJSIP/trunk-00000099", pushed.getChannel());
        assertEquals("01099998888", pushed.getCallerIdNum());
        assertEquals("Hangup", pushed.getEventType());
        assertEquals(17, pushed.getCause());
        assertEquals("User busy", pushed.getCauseTxt());
    }

    // -------------------------------------------------------------------------
    // BridgeEnterEvent
    // -------------------------------------------------------------------------

    @Test
    void onManagerEvent_BridgeEnterEvent_수신시_브리지정보와_Up_상태를_설정하고_전송한다() {
        // Given: 기존 채널 등록
        NewChannelEvent newEvent = buildNewChannelEvent("1712345678.3", "1712345678.0", "PJSIP/5005-00000003");
        channelEventListener.onManagerEvent(newEvent);
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(any(ChannelInfo.class));
        reset(channelMonitorService);

        BridgeEnterEvent bridgeEvent = new BridgeEnterEvent(this);
        bridgeEvent.setUniqueId("1712345678.3");
        bridgeEvent.setChannel("PJSIP/5005-00000003");
        bridgeEvent.setBridgeUniqueId("bridge-uuid-123");
        bridgeEvent.setBridgeNumChannels(2);
        ArgumentCaptor<ChannelInfo> captor = ArgumentCaptor.forClass(ChannelInfo.class);

        // When
        channelEventListener.onManagerEvent(bridgeEvent);

        // Then
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(captor.capture());
        ChannelInfo pushed = captor.getValue();
        assertEquals("bridge-uuid-123", pushed.getBridgeUniqueId());
        assertEquals(2, pushed.getBridgeNumChannels());
        assertEquals("Up", pushed.getChannelStateDesc());
        assertEquals("BridgeEnter", pushed.getEventType());
        assertEquals("bridge-uuid-123", channelEventListener.getChannelMap().get("1712345678.3").getBridgeUniqueId());
    }

    @Test
    void onManagerEvent_BridgeEnterEvent_수신시_맵에_없는_채널은_신규_생성하여_등록한다() {
        // Given
        BridgeEnterEvent bridgeEvent = new BridgeEnterEvent(this);
        bridgeEvent.setUniqueId("1712345678.4");
        bridgeEvent.setLinkedId("1712345678.0");
        bridgeEvent.setChannel("PJSIP/trunk-00000004");
        bridgeEvent.setCallerIdNum("01012345678");
        bridgeEvent.setBridgeUniqueId("bridge-uuid-456");
        bridgeEvent.setBridgeNumChannels(2);
        ArgumentCaptor<ChannelInfo> captor = ArgumentCaptor.forClass(ChannelInfo.class);

        // When
        channelEventListener.onManagerEvent(bridgeEvent);

        // Then
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(captor.capture());
        ChannelInfo pushed = captor.getValue();
        assertEquals("1712345678.4", pushed.getUniqueId());
        assertEquals("1712345678.0", pushed.getLinkedId());
        assertEquals("bridge-uuid-456", pushed.getBridgeUniqueId());
        assertEquals("Up", pushed.getChannelStateDesc());
        assertEquals("BridgeEnter", pushed.getEventType());
        assertTrue(channelEventListener.getChannelMap().containsKey("1712345678.4"));
    }

    // -------------------------------------------------------------------------
    // BridgeLeaveEvent
    // -------------------------------------------------------------------------

    @Test
    void onManagerEvent_BridgeLeaveEvent_수신시_브리지ID를_초기화하고_전송한다() {
        // Given: 브리지에 진입한 채널 준비
        BridgeEnterEvent enterEvent = new BridgeEnterEvent(this);
        enterEvent.setUniqueId("1712345678.5");
        enterEvent.setLinkedId("1712345678.0");
        enterEvent.setChannel("PJSIP/5005-00000005");
        enterEvent.setBridgeUniqueId("bridge-uuid-789");
        enterEvent.setBridgeNumChannels(2);
        channelEventListener.onManagerEvent(enterEvent);
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(any(ChannelInfo.class));
        reset(channelMonitorService);

        BridgeLeaveEvent leaveEvent = new BridgeLeaveEvent(this);
        leaveEvent.setUniqueId("1712345678.5");
        leaveEvent.setChannel("PJSIP/5005-00000005");
        leaveEvent.setBridgeUniqueId("bridge-uuid-789");
        ArgumentCaptor<ChannelInfo> captor = ArgumentCaptor.forClass(ChannelInfo.class);

        // When
        channelEventListener.onManagerEvent(leaveEvent);

        // Then
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(captor.capture());
        ChannelInfo pushed = captor.getValue();
        assertNull(pushed.getBridgeUniqueId());
        assertEquals("BridgeLeave", pushed.getChannelStateDesc());
        assertEquals("BridgeLeave", pushed.getEventType());
    }

    @Test
    void onManagerEvent_BridgeLeaveEvent_수신시_맵에_없는_채널은_무시한다() {
        // Given
        BridgeLeaveEvent leaveEvent = new BridgeLeaveEvent(this);
        leaveEvent.setUniqueId("unknown-channel-id");
        leaveEvent.setChannel("PJSIP/unknown");

        // When
        channelEventListener.onManagerEvent(leaveEvent);

        // Then
        verify(channelMonitorService, after(200).never()).pushChannelUpdate(any());
    }

    // -------------------------------------------------------------------------
    // 기타 이벤트
    // -------------------------------------------------------------------------

    @Test
    void onManagerEvent_관련없는_이벤트는_무시한다() {
        // Given
        CdrEvent cdrEvent = new CdrEvent(this);

        // When
        channelEventListener.onManagerEvent(cdrEvent);

        // Then
        verify(channelMonitorService, after(200).never()).pushChannelUpdate(any());
    }

    // -------------------------------------------------------------------------
    // 다중 내선 / 브리지 / 피어 조회 헬퍼
    // -------------------------------------------------------------------------

    @Test
    void extractExtension_채널명에서_내선_식별자를_정확히_추출한다() {
        assertEquals("5005", ChannelEventListener.extractExtension("PJSIP/5005-00000001"));
        assertEquals("test-account", ChannelEventListener.extractExtension("SIP/test-account-1234"));
        assertEquals("5099", ChannelEventListener.extractExtension("PJSIP/5099"));
        assertNull(ChannelEventListener.extractExtension(null));
        assertNull(ChannelEventListener.extractExtension("   "));
    }

    @Test
    void findActiveChannelByExtension_다중_내선에서_지정_내선과_피어를_정확히_조회한다() {
        ChannelInfo ch5005 = new ChannelInfo();
        ch5005.setUniqueId("u-5005");
        ch5005.setLinkedId("l-1");
        ch5005.setChannel("PJSIP/5005-00000001");
        ch5005.setCallerIdNum("5005");
        ch5005.setChannelStateDesc("Up");
        ch5005.setBridgeUniqueId("br-1");

        ChannelInfo ch5006 = new ChannelInfo();
        ch5006.setUniqueId("u-5006");
        ch5006.setLinkedId("l-1");
        ch5006.setChannel("PJSIP/5006-00000002");
        ch5006.setCallerIdNum("5005"); // callerId가 5005여도 채널명 기준으로 5006으로 식별되어야 함
        ch5006.setChannelStateDesc("Up");
        ch5006.setBridgeUniqueId("br-1");

        channelEventListener.getChannelMap().put(ch5005.getUniqueId(), ch5005);
        channelEventListener.getChannelMap().put(ch5006.getUniqueId(), ch5006);

        assertEquals("u-5005", channelEventListener.findActiveChannelByExtension("5005").orElseThrow().getUniqueId());
        assertEquals("u-5006", channelEventListener.findActiveChannelByExtension("5006").orElseThrow().getUniqueId());
        assertTrue(channelEventListener.findActiveChannelByExtension("5099").isEmpty());
        assertEquals(2, channelEventListener.findChannelsByBridgeId("br-1").size());
        assertEquals("u-5006", channelEventListener.findPeerChannel(ch5005).orElseThrow().getUniqueId());
        assertEquals("u-5005", channelEventListener.findPeerChannel(ch5006).orElseThrow().getUniqueId());
    }

    @Test
    void onManagerEvent_Hold와_Unhold_수신시_onHold_상태를_갱신하고_SSE로_전송한다() {
        channelEventListener.onManagerEvent(buildNewChannelEvent("u-hold", "l-hold", "PJSIP/5005-0001"));
        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(any(ChannelInfo.class));
        reset(channelMonitorService);

        org.asteriskjava.manager.event.HoldEvent holdEvent = new org.asteriskjava.manager.event.HoldEvent(this);
        holdEvent.setUniqueId("u-hold");
        holdEvent.setChannel("PJSIP/5005-0001");
        holdEvent.setMusicClass("default");
        ArgumentCaptor<ChannelInfo> holdCaptor = ArgumentCaptor.forClass(ChannelInfo.class);

        channelEventListener.onManagerEvent(holdEvent);

        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(holdCaptor.capture());
        assertEquals(Boolean.TRUE, holdCaptor.getValue().getOnHold());
        assertEquals("Hold", holdCaptor.getValue().getEventType());
        reset(channelMonitorService);

        org.asteriskjava.manager.event.UnholdEvent unholdEvent = new org.asteriskjava.manager.event.UnholdEvent(this);
        unholdEvent.setUniqueId("u-hold");
        unholdEvent.setChannel("PJSIP/5005-0001");
        ArgumentCaptor<ChannelInfo> unholdCaptor = ArgumentCaptor.forClass(ChannelInfo.class);

        channelEventListener.onManagerEvent(unholdEvent);

        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(unholdCaptor.capture());
        assertEquals(Boolean.FALSE, unholdCaptor.getValue().getOnHold());
        assertEquals("Unhold", unholdCaptor.getValue().getEventType());
    }

    @Test
    void onManagerEvent_ConfbridgeJoin과_Leave_수신시_conferenceRoom을_갱신한다() {
        org.asteriskjava.manager.event.ConfbridgeJoinEvent joinEvent = new org.asteriskjava.manager.event.ConfbridgeJoinEvent(this);
        joinEvent.setUniqueId("u-conf");
        joinEvent.setLinkedId("l-conf");
        joinEvent.setChannel("PJSIP/5005-0001");
        joinEvent.setConference("conf-5005-1234");
        joinEvent.setBridgeUniqueId("br-conf-1");
        ArgumentCaptor<ChannelInfo> joinCaptor = ArgumentCaptor.forClass(ChannelInfo.class);

        channelEventListener.onManagerEvent(joinEvent);

        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(joinCaptor.capture());
        assertEquals("conf-5005-1234", joinCaptor.getValue().getConferenceRoom());
        assertEquals(1, channelEventListener.findChannelsByConferenceRoom("conf-5005-1234").size());
        reset(channelMonitorService);

        org.asteriskjava.manager.event.ConfbridgeLeaveEvent leaveEvent = new org.asteriskjava.manager.event.ConfbridgeLeaveEvent(this);
        leaveEvent.setUniqueId("u-conf");
        leaveEvent.setChannel("PJSIP/5005-0001");
        leaveEvent.setConference("conf-5005-1234");
        ArgumentCaptor<ChannelInfo> leaveCaptor = ArgumentCaptor.forClass(ChannelInfo.class);

        channelEventListener.onManagerEvent(leaveEvent);

        verify(channelMonitorService, timeout(1000)).pushChannelUpdate(leaveCaptor.capture());
        assertNull(leaveCaptor.getValue().getConferenceRoom());
        assertEquals(0, channelEventListener.findChannelsByConferenceRoom("conf-5005-1234").size());
    }

    // -------------------------------------------------------------------------
    // Helper
    // -------------------------------------------------------------------------

    private NewChannelEvent buildNewChannelEvent(String uniqueId, String linkedId, String channel) {
        NewChannelEvent event = new NewChannelEvent(this);
        event.setUniqueId(uniqueId);
        event.setLinkedid(linkedId);
        event.setChannel(channel);
        event.setCallerIdNum("5005");
        event.setCallerIdName("Agent");
        event.setConnectedLineNum("01012345678");
        event.setConnectedLineName("Customer");
        event.setChannelState(4);
        event.setChannelStateDesc("Ring");
        event.setContext("outbound_sample");
        event.setExten("01012345678");
        return event;
    }
}
