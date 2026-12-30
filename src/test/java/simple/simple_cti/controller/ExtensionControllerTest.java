package simple.simple_cti.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import simple.simple_cti.ami.ChannelEventListener;
import simple.simple_cti.dto.ChannelInfo;

import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ExtensionController.class)
@TestPropertySource(properties = {
        "outbound.account=5005",
        "cti.extensions=5005,5006,5099",
        "cti.supervisor-extensions=5099"
})
class ExtensionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ChannelEventListener channelEventListener;

    @Test
    void listExtensions_설정된_내선의_역할과_실시간_상태를_반환한다() throws Exception {
        ChannelInfo ch5005 = new ChannelInfo();
        ch5005.setUniqueId("u-5005");
        ch5005.setLinkedId("l-100");
        ch5005.setChannel("PJSIP/5005-00000001");
        ch5005.setChannelStateDesc("Up");
        ch5005.setBridgeUniqueId("br-100");

        ChannelInfo peer = new ChannelInfo();
        peer.setUniqueId("u-cust");
        peer.setLinkedId("l-100");
        peer.setChannel("PJSIP/GATEWAY-00000002");
        peer.setCallerIdNum("01012345678");
        peer.setBridgeUniqueId("br-100");

        ChannelInfo ch5006 = new ChannelInfo();
        ch5006.setUniqueId("u-5006");
        ch5006.setLinkedId("l-200");
        ch5006.setChannel("PJSIP/5006-00000003");
        ch5006.setChannelStateDesc("Ringing");
        ch5006.setExten("5006");

        when(channelEventListener.findActiveChannelByExtension("5005")).thenReturn(Optional.of(ch5005));
        when(channelEventListener.findPeerChannel(ch5005)).thenReturn(Optional.of(peer));
        when(channelEventListener.findActiveChannelByExtension("5006")).thenReturn(Optional.of(ch5006));
        when(channelEventListener.findPeerChannel(ch5006)).thenReturn(Optional.empty());
        when(channelEventListener.findActiveChannelByExtension("5099")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/extensions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].extension").value("5005"))
                .andExpect(jsonPath("$[0].role").value("AGENT"))
                .andExpect(jsonPath("$[0].defaultExtension").value(true))
                .andExpect(jsonPath("$[0].state").value("IN_CALL"))
                .andExpect(jsonPath("$[0].bridgeUniqueId").value("br-100"))
                .andExpect(jsonPath("$[0].peerNumber").value("01012345678"))
                .andExpect(jsonPath("$[1].extension").value("5006"))
                .andExpect(jsonPath("$[1].role").value("AGENT"))
                .andExpect(jsonPath("$[1].state").value("RINGING"))
                .andExpect(jsonPath("$[2].extension").value("5099"))
                .andExpect(jsonPath("$[2].role").value("SUPERVISOR"))
                .andExpect(jsonPath("$[2].state").value("IDLE"));
    }
}
