package simple.simple_cti.service;

import lombok.extern.slf4j.Slf4j;
import org.asteriskjava.manager.ManagerConnection;
import org.asteriskjava.manager.ManagerConnectionState;
import org.asteriskjava.manager.action.BridgeAction;
import org.asteriskjava.manager.action.ConfbridgeKickAction;
import org.asteriskjava.manager.action.OriginateAction;
import org.asteriskjava.manager.action.RedirectAction;
import org.asteriskjava.manager.response.ManagerResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import simple.simple_cti.ami.AmiConnectionManager;
import simple.simple_cti.ami.ChannelEventListener;
import simple.simple_cti.dto.ChannelInfo;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

/**
 * Asterisk AMI 기반 고급 호 제어 서비스.
 * - Attended Transfer (AMI 3PCC 완료)
 * - 3자 통화 (ConfBridge 생성·초대·협의 통화 병합·강제 퇴장)
 */
@Slf4j
@Service
public class CallControlService {

    private static final String CONFERENCE_CONTEXT = "conference";
    private static final String EXTENSION_PATTERN = "[0-9A-Za-z_-]{1,32}";
    private static final String DIAL_NUMBER_PATTERN = "[0-9]{1,20}";
    private static final String ROOM_PATTERN = "[0-9A-Za-z_-]{1,48}";
    private static final String CHANNEL_PATTERN = "[A-Za-z0-9/_.-]{1,128}";

    private final AmiConnectionManager amiConnectionManager;
    private final ChannelEventListener channelEventListener;

    @Value("${outbound.main_number:5005}")
    private String mainNumber;

    public CallControlService(AmiConnectionManager amiConnectionManager,
                              ChannelEventListener channelEventListener) {
        this.amiConnectionManager = amiConnectionManager;
        this.channelEventListener = channelEventListener;
    }

    /**
     * 협의 전환(Attended Transfer)을 AMI BridgeAction으로 완료합니다.
     * 상담사 내선이 보유한 2개의 통화(보류 중 고객 + 협의 중 대상)의 상대 채널을 직접 브리지합니다.
     */
    public Map<String, Object> completeAttendedTransfer(String extension) throws Exception {
        String ext = requireValidExtension(extension);
        ManagerConnection connection = requireConnectedAmi();

        List<ChannelInfo> agentChannels = channelEventListener.findAllActiveChannelsByExtension(ext);
        if (agentChannels.size() < 2) {
            throw new IllegalStateException("Attended transfer requires two active calls for extension " + ext);
        }

        List<ChannelInfo> peers = agentChannels.stream()
                .map(channelEventListener::findPeerChannel)
                .flatMap(Optional::stream)
                .distinct()
                .toList();

        if (peers.size() < 2) {
            throw new IllegalStateException("Could not resolve both peer channels for attended transfer");
        }

        String channel1 = peers.get(0).getChannel();
        String channel2 = peers.get(1).getChannel();

        BridgeAction bridgeAction = new BridgeAction(channel1, channel2, true);
        ManagerResponse response = connection.sendAction(bridgeAction);
        log.info("Completed AMI attended transfer for ext={}: bridged {} <-> {} (resp={})",
                ext, channel1, channel2, response != null ? response.getResponse() : "null");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("extension", ext);
        result.put("channel1", channel1);
        result.put("channel2", channel2);
        return result;
    }

    /**
     * 진행 중인 통화를 3자 통화(ConfBridge)로 전환하고 제3자를 초대합니다.
     * 이미 회의실에 참여 중이면 기존 회의실에 추가 참가자만 초대합니다.
     */
    public Map<String, Object> startOrInviteConference(String extension, String inviteNumber) throws Exception {
        String ext = requireValidExtension(extension);
        String target = requireValidDialNumber(inviteNumber);
        ManagerConnection connection = requireConnectedAmi();

        ChannelInfo agentChannel = channelEventListener.findActiveChannelByExtension(ext)
                .orElseThrow(() -> new IllegalStateException("No active call found for extension " + ext));

        String roomId = agentChannel.getConferenceRoom();
        String peerChannelName = null;

        if (roomId == null || roomId.isBlank()) {
            ChannelInfo peerChannel = channelEventListener.findPeerChannel(agentChannel)
                    .orElseThrow(() -> new IllegalStateException("No peer channel found to move into conference"));
            peerChannelName = peerChannel.getChannel();
            roomId = generateRoomId(ext);

            RedirectAction redirectAction = new RedirectAction(
                    agentChannel.getChannel(),
                    peerChannelName,
                    CONFERENCE_CONTEXT,
                    roomId,
                    1,
                    CONFERENCE_CONTEXT,
                    roomId,
                    1
            );
            connection.sendAction(redirectAction);
            log.info("Moved {} and {} into ConfBridge room {}", agentChannel.getChannel(), peerChannelName, roomId);
        }

        OriginateAction inviteAction = buildConferenceInviteAction(target, roomId, ext);
        connection.sendAction(inviteAction);
        log.info("Invited {} into ConfBridge room {} (requested by {})", target, roomId, ext);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("roomId", roomId);
        result.put("extension", ext);
        result.put("agentChannel", agentChannel.getChannel());
        result.put("peerChannel", peerChannelName);
        result.put("invitedNumber", target);
        return result;
    }

    /**
     * 협의 통화 중인 2개 통화(보류 고객 + 협의 상대)와 상담사 본인을
     * 하나의 3자 통화(ConfBridge) 방으로 즉시 합칩니다.
     */
    public Map<String, Object> mergeConsultationToConference(String extension) throws Exception {
        String ext = requireValidExtension(extension);
        ManagerConnection connection = requireConnectedAmi();

        List<ChannelInfo> agentChannels = channelEventListener.findAllActiveChannelsByExtension(ext);
        if (agentChannels.size() < 2) {
            throw new IllegalStateException("Merge requires an active consultation call alongside the primary call");
        }

        // 보류되지 않은(현재 통화 중인) 상담사 채널을 회의실에 남기고, 두 상대방 채널을 함께 이동
        ChannelInfo activeAgent = agentChannels.stream()
                .filter(c -> !Boolean.TRUE.equals(c.getOnHold()))
                .findFirst()
                .orElse(agentChannels.get(0));
        ChannelInfo heldAgent = agentChannels.stream()
                .filter(c -> !c.getUniqueId().equals(activeAgent.getUniqueId()))
                .findFirst()
                .orElseThrow();

        ChannelInfo activePeer = channelEventListener.findPeerChannel(activeAgent)
                .orElseThrow(() -> new IllegalStateException("Active consultation peer channel not found"));
        ChannelInfo heldPeer = channelEventListener.findPeerChannel(heldAgent)
                .orElseThrow(() -> new IllegalStateException("Held call peer channel not found"));

        String roomId = generateRoomId(ext);

        // 1) 현재 활성 상담사 + 협의 상대를 회의실로 이동
        RedirectAction primaryRedirect = new RedirectAction(
                activeAgent.getChannel(),
                activePeer.getChannel(),
                CONFERENCE_CONTEXT,
                roomId,
                1,
                CONFERENCE_CONTEXT,
                roomId,
                1
        );
        connection.sendAction(primaryRedirect);

        // 2) 보류 중이던 고객 채널을 동일 회의실로 이동 (보류된 상담사 보조 채널은 자동 정리됨)
        RedirectAction heldPeerRedirect = new RedirectAction(
                heldPeer.getChannel(),
                CONFERENCE_CONTEXT,
                roomId,
                1
        );
        connection.sendAction(heldPeerRedirect);

        log.info("Merged ext={} consultation into ConfBridge room {}: {}, {}, {}",
                ext, roomId, activeAgent.getChannel(), activePeer.getChannel(), heldPeer.getChannel());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("roomId", roomId);
        result.put("extension", ext);
        result.put("channels", List.of(activeAgent.getChannel(), activePeer.getChannel(), heldPeer.getChannel()));
        return result;
    }

    /** 회의실에서 특정 참가자 채널을 퇴장시킵니다. */
    public Map<String, Object> kickFromConference(String roomId, String channel) throws Exception {
        if (roomId == null || !roomId.trim().matches(ROOM_PATTERN)) {
            throw new IllegalArgumentException("Invalid conference room ID");
        }
        if (channel == null || !channel.trim().matches(CHANNEL_PATTERN)) {
            throw new IllegalArgumentException("Invalid channel name");
        }
        ManagerConnection connection = requireConnectedAmi();

        ConfbridgeKickAction kickAction = new ConfbridgeKickAction(roomId.trim(), channel.trim());
        connection.sendAction(kickAction);
        log.info("Kicked channel {} from ConfBridge room {}", channel.trim(), roomId.trim());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("roomId", roomId.trim());
        result.put("channel", channel.trim());
        return result;
    }

    /** 현재 활성화된 모든 ConfBridge 회의실과 참가자 채널 목록을 반환합니다. */
    public Map<String, List<ChannelInfo>> listConferences() {
        return channelEventListener.getChannelMap().values().stream()
                .filter(c -> c.getConferenceRoom() != null && !c.getConferenceRoom().isBlank())
                .collect(Collectors.groupingBy(ChannelInfo::getConferenceRoom, LinkedHashMap::new, Collectors.toList()));
    }

    private OriginateAction buildConferenceInviteAction(String targetNumber, String roomId, String account) {
        OriginateAction action = new OriginateAction();
        action.setChannel("Local/" + targetNumber + "@from-internal");
        action.setContext(CONFERENCE_CONTEXT);
        action.setExten(roomId);
        action.setPriority(1);
        action.setCallerId(mainNumber);
        action.setAccount(account);
        action.setTimeout(30000L);
        action.setAsync(true);
        return action;
    }

    private String generateRoomId(String ext) {
        int suffix = ThreadLocalRandom.current().nextInt(1000, 10000);
        return "conf-" + ext + "-" + suffix;
    }

    private ManagerConnection requireConnectedAmi() throws IOException {
        ManagerConnection connection = amiConnectionManager.getManagerConnection();
        if (connection == null || connection.getState() != ManagerConnectionState.CONNECTED) {
            throw new IOException("AMI connection is not established or connected.");
        }
        return connection;
    }

    private String requireValidExtension(String extension) {
        if (extension == null || !extension.trim().matches(EXTENSION_PATTERN)) {
            throw new IllegalArgumentException("Invalid extension");
        }
        return extension.trim();
    }

    private String requireValidDialNumber(String number) {
        if (number == null || !number.trim().matches(DIAL_NUMBER_PATTERN)) {
            throw new IllegalArgumentException("Expected a numeric dial string");
        }
        return number.trim();
    }
}
