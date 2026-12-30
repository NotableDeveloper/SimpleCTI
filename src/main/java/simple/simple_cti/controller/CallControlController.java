package simple.simple_cti.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import simple.simple_cti.dto.ChannelInfo;
import simple.simple_cti.service.CallControlService;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 통화 고급 제어 API 컨트롤러 (Attended 호 전환 완료, 3자 통화 ConfBridge).
 */
@RestController
@RequestMapping("/api/calls")
public class CallControlController {

    private final CallControlService callControlService;

    public CallControlController(CallControlService callControlService) {
        this.callControlService = callControlService;
    }

    @PostMapping("/transfer/attended/complete")
    public ResponseEntity<Map<String, Object>> completeAttendedTransfer(@RequestParam String extension) {
        return execute(() -> callControlService.completeAttendedTransfer(extension));
    }

    @PostMapping("/conference")
    public ResponseEntity<Map<String, Object>> startOrInviteConference(@RequestParam String extension,
                                                                       @RequestParam String inviteNumber) {
        return execute(() -> callControlService.startOrInviteConference(extension, inviteNumber));
    }

    @PostMapping("/conference/merge")
    public ResponseEntity<Map<String, Object>> mergeConsultationToConference(@RequestParam String extension) {
        return execute(() -> callControlService.mergeConsultationToConference(extension));
    }

    @PostMapping("/conference/kick")
    public ResponseEntity<Map<String, Object>> kickFromConference(@RequestParam String roomId,
                                                                  @RequestParam String channel) {
        return execute(() -> callControlService.kickFromConference(roomId, channel));
    }

    @GetMapping("/conferences")
    public Map<String, List<ChannelInfo>> listConferences() {
        return callControlService.listConferences();
    }

    @FunctionalInterface
    private interface CallControlSupplier {
        Map<String, Object> run() throws Exception;
    }

    private ResponseEntity<Map<String, Object>> execute(CallControlSupplier supplier) {
        Map<String, Object> body = new LinkedHashMap<>();
        try {
            Map<String, Object> data = supplier.run();
            body.put("success", true);
            body.putAll(data);
            return ResponseEntity.ok(body);
        } catch (IllegalArgumentException e) {
            body.put("success", false);
            body.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(body);
        } catch (IllegalStateException e) {
            body.put("success", false);
            body.put("message", e.getMessage());
            return ResponseEntity.status(409).body(body);
        } catch (Exception e) {
            body.put("success", false);
            body.put("message", e.getMessage());
            return ResponseEntity.internalServerError().body(body);
        }
    }
}
