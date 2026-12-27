package simple.simple_cti.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import simple.simple_cti.service.ChannelMonitorService;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * ChannelController 슬라이스 테스트
 *
 * [A방식 Mock 전략]
 * - ChannelController: 실제 객체 (@WebMvcTest) — HTTP 요청·CORS·SSE 응답 매핑이 실제로 실행됨
 * - ChannelMonitorService: @MockitoBean — SSE 구독 서비스 경계
 */
@WebMvcTest(ChannelController.class)
class ChannelControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ChannelMonitorService monitorService;

    @Test
    void subscribe_GET_channel_events_요청시_SSE_스트림을_반환하고_서비스를_호출한다() throws Exception {
        // Given
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        emitter.send(SseEmitter.event().name("connected").data("ok"));
        emitter.complete();
        when(monitorService.subscribe()).thenReturn(emitter);

        // When
        MvcResult mvcResult = mockMvc.perform(get("/api/channel-events"))
                .andExpect(request().asyncStarted())
                .andReturn();

        // Then
        mockMvc.perform(asyncDispatch(mvcResult))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_EVENT_STREAM))
                .andExpect(content().string(containsString("event:connected")))
                .andExpect(content().string(containsString("data:ok")));

        verify(monitorService).subscribe();
    }

    @Test
    void subscribe_CORS_요청시_Access_Control_Allow_Origin_헤더를_반환한다() throws Exception {
        // Given
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        emitter.complete();
        when(monitorService.subscribe()).thenReturn(emitter);

        // When
        MvcResult mvcResult = mockMvc.perform(get("/api/channel-events")
                        .header("Origin", "http://localhost:8080"))
                .andExpect(request().asyncStarted())
                .andReturn();

        // Then
        mockMvc.perform(asyncDispatch(mvcResult))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:8080"));
    }
}
