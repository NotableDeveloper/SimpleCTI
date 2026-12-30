package simple.simple_cti.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import simple.simple_cti.dto.ChannelInfo;
import simple.simple_cti.service.CallControlService;

import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CallControlController.class)
class CallControlControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CallControlService callControlService;

    @Test
    void completeAttendedTransfer_성공시_200과_연결된_채널을_반환한다() throws Exception {
        when(callControlService.completeAttendedTransfer("5005")).thenReturn(Map.of(
                "extension", "5005",
                "channel1", "PJSIP/5006-0001",
                "channel2", "PJSIP/GATEWAY-0002"
        ));

        mockMvc.perform(post("/api/calls/transfer/attended/complete").param("extension", "5005"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.channel1").value("PJSIP/5006-0001"));
    }

    @Test
    void startOrInviteConference_성공시_roomId를_반환한다() throws Exception {
        when(callControlService.startOrInviteConference("5005", "5006")).thenReturn(Map.of(
                "roomId", "conf-5005-1234",
                "invitedNumber", "5006"
        ));

        mockMvc.perform(post("/api/calls/conference")
                        .param("extension", "5005")
                        .param("inviteNumber", "5006"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.roomId").value("conf-5005-1234"));
    }

    @Test
    void mergeConsultationToConference_상태_충돌시_409를_반환한다() throws Exception {
        when(callControlService.mergeConsultationToConference("5005"))
                .thenThrow(new IllegalStateException("Merge requires an active consultation call"));

        mockMvc.perform(post("/api/calls/conference/merge").param("extension", "5005"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void listConferences_활성_회의실_목록을_반환한다() throws Exception {
        ChannelInfo ch = new ChannelInfo();
        ch.setChannel("PJSIP/5005-0001");
        ch.setConferenceRoom("conf-5005-1234");
        when(callControlService.listConferences()).thenReturn(Map.of("conf-5005-1234", List.of(ch)));

        mockMvc.perform(get("/api/calls/conferences"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$['conf-5005-1234'][0].channel").value("PJSIP/5005-0001"));
    }
}
