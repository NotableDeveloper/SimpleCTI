package simple.simple_cti.controller;

import org.asteriskjava.manager.action.HangupAction;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import simple.simple_cti.ami.AmiConnectionManager;
import simple.simple_cti.ami.ChannelEventListener;
import simple.simple_cti.ami.OutboundCallCommand;
import simple.simple_cti.ami.RecordingEventListener;
import simple.simple_cti.dto.ChannelInfo;
import java.util.HashMap;
import java.util.Map;

@RestController
public class DialController {

    private final OutboundCallCommand outboundCallCommand;
    private final AmiConnectionManager amiConnectionManager;
    private final RecordingEventListener recordingEventListener;
    private final ChannelEventListener channelEventListener;

    public DialController(OutboundCallCommand outboundCallCommand,
                          AmiConnectionManager amiConnectionManager,
                          RecordingEventListener recordingEventListener,
                          ChannelEventListener channelEventListener) {
        this.outboundCallCommand = outboundCallCommand;
        this.amiConnectionManager = amiConnectionManager;
        this.recordingEventListener = recordingEventListener;
        this.channelEventListener = channelEventListener;
    }

    @PostMapping("/originate")
    public Map<String, Object> originate(@RequestParam String targetNumber,
                                         @RequestParam(defaultValue = "false") boolean recordingEnabled,
                                         @RequestParam(required = false) String agentExtension) {
        Map<String, Object> response = new HashMap<>();
        try {
            outboundCallCommand.executeOriginate(targetNumber, recordingEnabled, agentExtension);
            response.put("success", true);
        } catch (Exception e) {
            response.put("success", false);
        }
        return response;
    }

    @PostMapping("/api/hangup")
    public Map<String, Object> hangup(@RequestParam(required = false) String extension,
                                      @RequestParam(required = false) String channel) {
        Map<String, Object> response = new HashMap<>();
        String targetChannel = resolveTargetChannel(extension, channel);
        if (targetChannel == null) {
            response.put("success", false);
            response.put("message", "No active channel");
            return response;
        }
        try {
            HangupAction action = new HangupAction(targetChannel);
            amiConnectionManager.getManagerConnection().sendAction(action);
            response.put("success", true);
            response.put("channel", targetChannel);
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", e.getMessage());
        }
        return response;
    }

    private String resolveTargetChannel(String extension, String explicitChannel) {
        if (explicitChannel != null && !explicitChannel.isBlank()) {
            String trimmed = explicitChannel.trim();
            if (!trimmed.matches("[A-Za-z0-9/_.-]{1,128}")) {
                return null;
            }
            return trimmed;
        }
        if (extension != null && !extension.isBlank()) {
            return channelEventListener.findActiveChannelByExtension(extension)
                    .map(ChannelInfo::getChannel)
                    .orElseGet(() -> recordingEventListener.getActiveAgentChannel(extension));
        }
        String defaultChannel = recordingEventListener.getActiveAgentChannel();
        if (defaultChannel != null) {
            return defaultChannel;
        }
        return null;
    }
}
