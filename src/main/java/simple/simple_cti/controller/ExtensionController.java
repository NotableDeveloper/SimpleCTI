package simple.simple_cti.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import simple.simple_cti.ami.ChannelEventListener;
import simple.simple_cti.dto.ChannelInfo;
import simple.simple_cti.dto.ExtensionStatus;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 관리 대상 다중 내선 목록 및 각 내선의 실시간 통화 상태 스냅샷을 제공하는 컨트롤러.
 */
@RestController
@RequestMapping("/api/extensions")
public class ExtensionController {

    private final ChannelEventListener channelEventListener;

    @Value("${outbound.account:5005}")
    private String defaultAccount;

    @Value("${cti.extensions:}")
    private String configuredExtensions;

    @Value("${cti.supervisor-extensions:5099}")
    private String supervisorExtensions;

    public ExtensionController(ChannelEventListener channelEventListener) {
        this.channelEventListener = channelEventListener;
    }

    @GetMapping
    public List<ExtensionStatus> listExtensions() {
        Set<String> extensions = resolveConfiguredExtensions();
        Set<String> supervisors = parseCsv(supervisorExtensions);
        String defaultExt = defaultAccount != null ? defaultAccount.trim() : "";

        return extensions.stream()
                .map(ext -> buildExtensionStatus(ext, supervisors.contains(ext), ext.equals(defaultExt)))
                .toList();
    }

    private ExtensionStatus buildExtensionStatus(String ext, boolean isSupervisor, boolean isDefault) {
        Optional<ChannelInfo> activeChannel = channelEventListener.findActiveChannelByExtension(ext);
        if (activeChannel.isEmpty()) {
            return ExtensionStatus.builder()
                    .extension(ext)
                    .role(isSupervisor ? "SUPERVISOR" : "AGENT")
                    .defaultExtension(isDefault)
                    .state("IDLE")
                    .build();
        }

        ChannelInfo channel = activeChannel.get();
        Optional<ChannelInfo> peer = channelEventListener.findPeerChannel(channel);
        String peerNumber = peer
                .map(p -> firstNonBlank(p.getCallerIdNum(), ChannelEventListener.extractExtension(p.getChannel())))
                .orElseGet(() -> firstNonBlank(channel.getConnectedLineNum(), channel.getExten()));

        return ExtensionStatus.builder()
                .extension(ext)
                .role(isSupervisor ? "SUPERVISOR" : "AGENT")
                .defaultExtension(isDefault)
                .state(resolveState(channel))
                .channel(channel.getChannel())
                .bridgeUniqueId(channel.getBridgeUniqueId())
                .linkedId(channel.getLinkedId())
                .peerNumber(peerNumber)
                .build();
    }

    private String resolveState(ChannelInfo channel) {
        if (channel.getBridgeUniqueId() != null || "Up".equalsIgnoreCase(channel.getChannelStateDesc())) {
            return "IN_CALL";
        }
        String desc = channel.getChannelStateDesc();
        if (desc == null || desc.isBlank()) {
            return "ACTIVE";
        }
        if ("Ring".equalsIgnoreCase(desc) || "Ringing".equalsIgnoreCase(desc) || "Dialing".equalsIgnoreCase(desc)) {
            return "RINGING";
        }
        return desc.toUpperCase();
    }

    private Set<String> resolveConfiguredExtensions() {
        Set<String> result = new LinkedHashSet<>(parseCsv(configuredExtensions));
        if (result.isEmpty() && defaultAccount != null && !defaultAccount.isBlank()) {
            result.add(defaultAccount.trim());
        } else if (defaultAccount != null && !defaultAccount.isBlank() && !result.contains(defaultAccount.trim())) {
            Set<String> ordered = new LinkedHashSet<>();
            ordered.add(defaultAccount.trim());
            ordered.addAll(result);
            return ordered;
        }
        return result;
    }

    private Set<String> parseCsv(String raw) {
        if (raw == null || raw.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private String firstNonBlank(String a, String b) {
        if (a != null && !a.isBlank()) return a;
        if (b != null && !b.isBlank()) return b;
        return null;
    }
}
