package simple.simple_cti.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import simple.simple_cti.ami.ChannelEventListener;
import simple.simple_cti.controller.ChannelController;
import simple.simple_cti.dto.ChannelInfo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * ChannelMonitorService 단위 테스트
 *
 * [A방식 Mock 전략]
 * - ChannelMonitorService: 실제 객체 — SseEmitter 관리 및 JSON 직렬화·전송 로직이 실제로 실행됨
 * - SSE 스트림 출력 검증은 standalone MockMvc로 실제 SseEmitter 핸들러를 연결해 확인
 */
class ChannelMonitorServiceTest {

    private ChannelMonitorService channelMonitorService;

    @BeforeEach
    void setUp() {
        channelMonitorService = new ChannelMonitorService();
    }

    // -------------------------------------------------------------------------
    // subscribe()
    // -------------------------------------------------------------------------

    @Test
    void subscribe_호출시_타임아웃이_MAX_VALUE인_SseEmitter를_반환한다() {
        // When
        SseEmitter emitter = channelMonitorService.subscribe();

        // Then
        assertNotNull(emitter);
        assertEquals(Long.MAX_VALUE, emitter.getTimeout());
    }

    // -------------------------------------------------------------------------
    // pushChannelUpdate()
    // -------------------------------------------------------------------------

    @Test
    void pushChannelUpdate_구독자가_없으면_예외없이_건너뛴다() {
        // Given
        ChannelInfo info = buildChannelInfo("1712345678.1", "NewChannel");

        // When & Then
        assertDoesNotThrow(() -> channelMonitorService.pushChannelUpdate(info));
    }

    @Test
    void pushChannelUpdate_구독자에게_connected_및_channel_update_JSON을_전송한다() throws Exception {
        // Given: 실제 SseEmitter 출력 확인을 위해 standalone MockMvc 구성
        MockMvc mockMvc = MockMvcBuilders
                .standaloneSetup(new ChannelController(channelMonitorService, mock(ChannelEventListener.class)))
                .build();

        MvcResult mvcResult = mockMvc.perform(get("/api/channel-events"))
                .andExpect(request().asyncStarted())
                .andReturn();

        // When: 채널 업데이트 전송
        ChannelInfo info = buildChannelInfo("1712345678.10", "BridgeEnter");
        info.setBridgeUniqueId("bridge-1");
        channelMonitorService.pushChannelUpdate(info);

        // MockHttpServletResponse에 즉시 기록된 SSE 본문 확인
        String body = mvcResult.getResponse().getContentAsString();

        // Then
        assertTrue(body.contains("event:connected"), "connected 이벤트가 포함되어야 함: " + body);
        assertTrue(body.contains("data:ok"), "connected 데이터가 ok여야 함: " + body);
        assertTrue(body.contains("event:channel-update"), "channel-update 이벤트가 포함되어야 함: " + body);
        assertTrue(body.contains("\"uniqueId\":\"1712345678.10\""), "uniqueId가 JSON에 포함되어야 함: " + body);
        assertTrue(body.contains("\"eventType\":\"BridgeEnter\""), "eventType이 JSON에 포함되어야 함: " + body);
        assertTrue(body.contains("\"bridgeUniqueId\":\"bridge-1\""), "bridgeUniqueId가 JSON에 포함되어야 함: " + body);
    }

    @Test
    void pushChannelUpdate_다수_구독자에게_모두_전송한다() throws Exception {
        // Given
        MockMvc mockMvc = MockMvcBuilders
                .standaloneSetup(new ChannelController(channelMonitorService, mock(ChannelEventListener.class)))
                .build();

        MvcResult client1 = mockMvc.perform(get("/api/channel-events"))
                .andExpect(request().asyncStarted())
                .andReturn();
        MvcResult client2 = mockMvc.perform(get("/api/channel-events"))
                .andExpect(request().asyncStarted())
                .andReturn();

        // When
        ChannelInfo info = buildChannelInfo("1712345678.20", "NewChannel");
        channelMonitorService.pushChannelUpdate(info);

        // Then
        assertTrue(client1.getResponse().getContentAsString().contains("\"uniqueId\":\"1712345678.20\""));
        assertTrue(client2.getResponse().getContentAsString().contains("\"uniqueId\":\"1712345678.20\""));
    }

    @Test
    void pushChannelUpdate_완료된_구독자_이후에도_다른_구독자에게_정상_전송된다() throws Exception {
        // Given: 첫 번째 구독자는 완료 처리하고 두 번째 구독자는 활성 유지
        SseEmitter completedEmitter = channelMonitorService.subscribe();
        completedEmitter.complete();

        MockMvc mockMvc = MockMvcBuilders
                .standaloneSetup(new ChannelController(channelMonitorService, mock(ChannelEventListener.class)))
                .build();
        MvcResult activeClient = mockMvc.perform(get("/api/channel-events"))
                .andExpect(request().asyncStarted())
                .andReturn();

        // When
        ChannelInfo info = buildChannelInfo("1712345678.30", "Hangup");
        assertDoesNotThrow(() -> channelMonitorService.pushChannelUpdate(info));

        // Then
        assertTrue(activeClient.getResponse().getContentAsString().contains("\"uniqueId\":\"1712345678.30\""));
    }

    // -------------------------------------------------------------------------
    // Helper
    // -------------------------------------------------------------------------

    private ChannelInfo buildChannelInfo(String uniqueId, String eventType) {
        ChannelInfo info = new ChannelInfo();
        info.setUniqueId(uniqueId);
        info.setLinkedId(uniqueId);
        info.setChannel("PJSIP/5005-00000001");
        info.setCallerIdNum("5005");
        info.setChannelStateDesc("Up");
        info.setEventType(eventType);
        return info;
    }
}
