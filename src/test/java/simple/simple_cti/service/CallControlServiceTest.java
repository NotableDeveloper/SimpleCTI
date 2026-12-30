package simple.simple_cti.service;

import org.asteriskjava.manager.ManagerConnection;
import org.asteriskjava.manager.ManagerConnectionState;
import org.asteriskjava.manager.action.BridgeAction;
import org.asteriskjava.manager.action.ConfbridgeKickAction;
import org.asteriskjava.manager.action.ManagerAction;
import org.asteriskjava.manager.action.OriginateAction;
import org.asteriskjava.manager.action.RedirectAction;
import org.asteriskjava.manager.response.ManagerResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import simple.simple_cti.ami.AmiConnectionManager;
import simple.simple_cti.ami.ChannelEventListener;
import simple.simple_cti.dto.ChannelInfo;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CallControlServiceTest {

    @Mock
    private ManagerConnection managerConnection;

    @Mock
    private ChannelMonitorService channelMonitorService;

    private AmiConnectionManager amiConnectionManager;
    private ChannelEventListener channelEventListener;
    private CallControlService callControlService;

    @BeforeEach
    void setUp() {
        amiConnectionManager = new AmiConnectionManager(null);
        ReflectionTestUtils.setField(amiConnectionManager, "managerConnection", managerConnection);
        channelEventListener = new ChannelEventListener(amiConnectionManager, channelMonitorService);
        callControlService = new CallControlService(amiConnectionManager, channelEventListener);
        ReflectionTestUtils.setField(callControlService, "mainNumber", "5005");
    }

    @Test
    void completeAttendedTransfer_두_통화의_상대_채널을_BridgeAction으로_연결한다() throws Exception {
        when(managerConnection.getState()).thenReturn(ManagerConnectionState.CONNECTED);
        when(managerConnection.sendAction(any())).thenReturn(new ManagerResponse());

        putChannel("u-a1", "l-1", "PJSIP/5005-0001", "br-1", "Up", true, null);
        putChannel("u-c1", "l-1", "PJSIP/GATEWAY-0002", "br-1", "Up", false, null);
        putChannel("u-a2", "l-2", "PJSIP/5005-0003", "br-2", "Up", false, null);
        putChannel("u-b2", "l-2", "PJSIP/5006-0004", "br-2", "Up", false, null);

        Map<String, Object> result = callControlService.completeAttendedTransfer("5005");

        ArgumentCaptor<BridgeAction> captor = ArgumentCaptor.forClass(BridgeAction.class);
        verify(managerConnection).sendAction(captor.capture());
        assertEquals("PJSIP/5006-0004", captor.getValue().getChannel1());
        assertEquals("PJSIP/GATEWAY-0002", captor.getValue().getChannel2());
        assertEquals(true, captor.getValue().getTone());
        assertEquals("5005", result.get("extension"));
    }

    @Test
    void startOrInviteConference_통화중_양측을_ConfBridge로_이동하고_제3자를_초대한다() throws Exception {
        when(managerConnection.getState()).thenReturn(ManagerConnectionState.CONNECTED);
        when(managerConnection.sendAction(any())).thenReturn(new ManagerResponse());

        putChannel("u-a1", "l-1", "PJSIP/5005-0001", "br-1", "Up", false, null);
        putChannel("u-c1", "l-1", "PJSIP/GATEWAY-0002", "br-1", "Up", false, null);

        Map<String, Object> result = callControlService.startOrInviteConference("5005", "5006");

        ArgumentCaptor<ManagerAction> captor = ArgumentCaptor.forClass(ManagerAction.class);
        verify(managerConnection, times(2)).sendAction(captor.capture());

        RedirectAction redirect = (RedirectAction) captor.getAllValues().get(0);
        OriginateAction originate = (OriginateAction) captor.getAllValues().get(1);

        String roomId = (String) result.get("roomId");
        assertTrue(roomId.startsWith("conf-5005-"));
        assertEquals("PJSIP/5005-0001", redirect.getChannel());
        assertEquals("PJSIP/GATEWAY-0002", redirect.getExtraChannel());
        assertEquals("conference", redirect.getContext());
        assertEquals(roomId, redirect.getExten());
        assertEquals("conference", redirect.getExtraContext());
        assertEquals(roomId, redirect.getExtraExten());

        assertEquals("Local/5006@from-internal", originate.getChannel());
        assertEquals("conference", originate.getContext());
        assertEquals(roomId, originate.getExten());
    }

    @Test
    void startOrInviteConference_이미_회의실에_있으면_리다이렉트_없이_추가_참가자만_초대한다() throws Exception {
        when(managerConnection.getState()).thenReturn(ManagerConnectionState.CONNECTED);
        when(managerConnection.sendAction(any())).thenReturn(new ManagerResponse());

        putChannel("u-a1", "l-1", "PJSIP/5005-0001", "br-conf", "Up", false, "conf-5005-9999");

        Map<String, Object> result = callControlService.startOrInviteConference("5005", "5099");

        ArgumentCaptor<OriginateAction> captor = ArgumentCaptor.forClass(OriginateAction.class);
        verify(managerConnection, times(1)).sendAction(captor.capture());
        assertEquals("conf-5005-9999", result.get("roomId"));
        assertEquals("Local/5099@from-internal", captor.getValue().getChannel());
        assertEquals("conf-5005-9999", captor.getValue().getExten());
    }

    @Test
    void mergeConsultationToConference_보류_고객과_협의_상대와_상담사를_동일_회의실로_합친다() throws Exception {
        when(managerConnection.getState()).thenReturn(ManagerConnectionState.CONNECTED);
        when(managerConnection.sendAction(any())).thenReturn(new ManagerResponse());

        putChannel("u-a1", "l-1", "PJSIP/5005-0001", "br-1", "Up", true, null);
        putChannel("u-c1", "l-1", "PJSIP/GATEWAY-0002", "br-1", "Up", false, null);
        putChannel("u-a2", "l-2", "PJSIP/5005-0003", "br-2", "Up", false, null);
        putChannel("u-b2", "l-2", "PJSIP/5006-0004", "br-2", "Up", false, null);

        Map<String, Object> result = callControlService.mergeConsultationToConference("5005");

        ArgumentCaptor<RedirectAction> captor = ArgumentCaptor.forClass(RedirectAction.class);
        verify(managerConnection, times(2)).sendAction(captor.capture());

        RedirectAction first = captor.getAllValues().get(0);
        RedirectAction second = captor.getAllValues().get(1);
        String roomId = (String) result.get("roomId");

        assertEquals("PJSIP/5005-0003", first.getChannel());
        assertEquals("PJSIP/5006-0004", first.getExtraChannel());
        assertEquals(roomId, first.getExten());
        assertEquals("PJSIP/GATEWAY-0002", second.getChannel());
        assertEquals(roomId, second.getExten());
    }

    @Test
    void kickFromConference_ConfbridgeKickAction을_전송한다() throws Exception {
        when(managerConnection.getState()).thenReturn(ManagerConnectionState.CONNECTED);
        when(managerConnection.sendAction(any())).thenReturn(new ManagerResponse());

        callControlService.kickFromConference("conf-5005-1234", "PJSIP/5006-0004");

        ArgumentCaptor<ConfbridgeKickAction> captor = ArgumentCaptor.forClass(ConfbridgeKickAction.class);
        verify(managerConnection).sendAction(captor.capture());
        assertEquals("conf-5005-1234", captor.getValue().getConference());
        assertEquals("PJSIP/5006-0004", captor.getValue().getChannel());
    }

    @Test
    void listConferences_회의실별_참가자_채널_목록을_반환한다() {
        putChannel("u-1", "l-1", "PJSIP/5005-0001", "br-c", "Up", false, "conf-5005-1111");
        putChannel("u-2", "l-1", "PJSIP/5006-0002", "br-c", "Up", false, "conf-5005-1111");
        putChannel("u-3", "l-2", "PJSIP/5099-0003", "br-o", "Up", false, null);

        Map<String, List<ChannelInfo>> conferences = callControlService.listConferences();
        assertEquals(1, conferences.size());
        assertEquals(2, conferences.get("conf-5005-1111").size());
    }

    @Test
    void startOrInviteConference_유효하지_않은_번호는_거부한다() {
        assertThrows(IllegalArgumentException.class,
                () -> callControlService.startOrInviteConference("5005", "5006&PJSIP/9999"));
        verifyNoInteractions(managerConnection);
    }

    private void putChannel(String uniqueId, String linkedId, String channel,
                            String bridgeId, String stateDesc, boolean onHold, String confRoom) {
        ChannelInfo info = new ChannelInfo();
        info.setUniqueId(uniqueId);
        info.setLinkedId(linkedId);
        info.setChannel(channel);
        info.setBridgeUniqueId(bridgeId);
        info.setChannelStateDesc(stateDesc);
        info.setOnHold(onHold);
        info.setConferenceRoom(confRoom);
        channelEventListener.getChannelMap().put(uniqueId, info);
    }
}
