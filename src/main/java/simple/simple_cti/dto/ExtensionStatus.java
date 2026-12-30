package simple.simple_cti.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * CTI 관리 대상 내선(상담사/관리자)의 실시간 상태 스냅샷 DTO.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExtensionStatus {
    /** 내선 번호 (예: "5005") */
    private String extension;
    /** 역할 ("AGENT" | "SUPERVISOR") */
    private String role;
    /** 기본 내선 여부 */
    private boolean defaultExtension;
    /** 실시간 상태 ("IDLE" | "RINGING" | "IN_CALL" 등) */
    private String state;
    /** 활성 Asterisk 채널명 (예: "PJSIP/5005-00000001") */
    private String channel;
    /** 연결된 브리지 고유 ID */
    private String bridgeUniqueId;
    /** 통화 세션 Linked ID */
    private String linkedId;
    /** 통화 상대 번호 (발신/수신 peer) */
    private String peerNumber;
}
