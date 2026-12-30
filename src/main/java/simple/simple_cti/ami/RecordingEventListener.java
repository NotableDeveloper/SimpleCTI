package simple.simple_cti.ami;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.asteriskjava.manager.ManagerEventListener;
import org.asteriskjava.manager.action.GetVarAction;
import org.asteriskjava.manager.action.MixMonitorAction;
import org.asteriskjava.manager.event.BridgeEnterEvent;
import org.asteriskjava.manager.event.HangupEvent;
import org.asteriskjava.manager.event.ManagerEvent;
import org.asteriskjava.manager.response.ManagerResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
@Component
public class RecordingEventListener implements ManagerEventListener {
    private final AmiConnectionManager amiConnectionManager;
    private final ExecutorService executorService = Executors.newCachedThreadPool();

    @Value("${outbound.account:}")
    private String agentAccount;

    @Value("${cti.extensions:}")
    private String configuredExtensions;

    private final ConcurrentHashMap<String, String> activeChannelsByExtension = new ConcurrentHashMap<>();

    public RecordingEventListener(AmiConnectionManager amiConnectionManager) {
        this.amiConnectionManager = amiConnectionManager;
    }

    @PostConstruct
    public void init() {
        if (amiConnectionManager.getManagerConnection() != null) {
            amiConnectionManager.getManagerConnection().addEventListener(this);
            log.info("RecordingEventListener registered to AmiConnectionManager.");
        } else {
            log.warn("AmiConnectionManager connection is null. RecordingEventListener NOT registered.");
        }
    }
    
    @PreDestroy
    public void cleanup() {
        executorService.shutdown();
    }

    @Override
    public void onManagerEvent(ManagerEvent event) {
        if (event instanceof BridgeEnterEvent) {
            BridgeEnterEvent bridgeEvent = (BridgeEnterEvent) event;
            String channel = bridgeEvent.getChannel();
            log.debug("BridgeEnterEvent received for channel {}", channel);

            String extension = ChannelEventListener.extractExtension(channel);
            if (extension != null && isManagedExtension(extension)) {
                activeChannelsByExtension.put(extension, channel);
                executorService.submit(() -> {
                    if (shouldRecord(channel)) {
                        startRecording(channel);
                    }
                });
            }
        } else if (event instanceof HangupEvent) {
            HangupEvent hangupEvent = (HangupEvent) event;
            String channel = hangupEvent.getChannel();
            String extension = ChannelEventListener.extractExtension(channel);
            if (extension != null && channel != null) {
                activeChannelsByExtension.remove(extension, channel);
            }
        }
    }

    /** 기본 상담사 내선의 활성 채널을 반환합니다 (하위 호환 유지). */
    public String getActiveAgentChannel() {
        if (agentAccount != null && !agentAccount.isBlank()) {
            return activeChannelsByExtension.get(agentAccount.trim());
        }
        return activeChannelsByExtension.values().stream().findFirst().orElse(null);
    }

    /** 지정한 내선의 활성 채널을 반환합니다. */
    public String getActiveAgentChannel(String extension) {
        if (extension == null || extension.isBlank()) {
            return getActiveAgentChannel();
        }
        return activeChannelsByExtension.get(extension.trim());
    }

    /** 현재 추적 중인 내선별 활성 채널 스냅샷을 반환합니다. */
    public Map<String, String> getActiveChannelsByExtension() {
        return Collections.unmodifiableMap(activeChannelsByExtension);
    }

    private boolean isManagedExtension(String extension) {
        Set<String> managed = new LinkedHashSet<>();
        if (agentAccount != null && !agentAccount.isBlank()) {
            managed.add(agentAccount.trim());
        }
        if (configuredExtensions != null && !configuredExtensions.isBlank()) {
            Arrays.stream(configuredExtensions.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .forEach(managed::add);
        }
        return managed.contains(extension);
    }

    private boolean shouldRecord(String channel) {
        try {
            GetVarAction getVarAction = new GetVarAction(channel, "G_RECORD_CALL");
            ManagerResponse response = amiConnectionManager.getManagerConnection().sendAction(getVarAction);
            if (response == null) return false;
            
            String value = response.getAttribute("Value");
            return "true".equalsIgnoreCase(value);
        } catch (Exception e) {
            log.warn("Failed to check recording variable for channel {}", channel, e);
            return false;
        }
    }

    private void startRecording(String channel) {
        try {
            String timestamp = new SimpleDateFormat("yyyyMMdd-HHmmss").format(new Date());
            // Create a filename: rec-TIMESTAMP-CHANNEL.wav
            // Sanitize channel name for filename
            String safeChannel = channel.replaceAll("[^a-zA-Z0-9.-]", "_");
            String filename = "rec-" + timestamp + "-" + safeChannel + ".wav";

            MixMonitorAction mixMonitorAction = new MixMonitorAction(channel, filename);
            log.info("Starting recording for channel {}: {}", channel, filename);
            
            amiConnectionManager.getManagerConnection().sendAction(mixMonitorAction);
            
        } catch (Exception e) {
            log.error("Failed to start recording for channel {}", channel, e);
        }
    }
}
