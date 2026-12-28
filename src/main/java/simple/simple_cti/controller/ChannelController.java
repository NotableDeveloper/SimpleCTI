package simple.simple_cti.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import simple.simple_cti.ami.ChannelEventListener;
import simple.simple_cti.dto.ChannelInfo;
import simple.simple_cti.service.ChannelMonitorService;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(originPatterns = "*") // 프론트엔드 직접 연결 허용 (WebConfig allowCredentials=true 호환)
public class ChannelController {

    private static final Logger logger = LoggerFactory.getLogger(ChannelController.class);
    private final ChannelMonitorService monitorService;

    private final ChannelEventListener channels;

    public ChannelController(ChannelMonitorService monitorService, ChannelEventListener channels) {
        this.channels = channels;
        this.monitorService = monitorService;
    }

    @GetMapping("/channels")
    public List<ChannelInfo> activeChannels() {
        return List.copyOf(channels.getChannelMap().values());
    }

    /**
     * 실시간 채널 이벤트를 위한 SSE 구독 엔드포인트.
     */
    @GetMapping(value = "/channel-events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe() {
        logger.info("[ChannelController] New SSE subscription requested for channel monitoring.");
        return monitorService.subscribe();
    }
}
