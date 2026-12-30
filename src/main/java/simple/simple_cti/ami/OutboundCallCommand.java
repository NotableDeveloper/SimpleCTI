package simple.simple_cti.ami;

import lombok.extern.slf4j.Slf4j;
import org.asteriskjava.manager.ManagerConnection;
import org.asteriskjava.manager.ManagerConnectionState;
import org.asteriskjava.manager.action.OriginateAction;
import org.asteriskjava.manager.response.ManagerResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.io.IOException;

@Slf4j
@Component
public class OutboundCallCommand {

    private final AmiConnectionManager amiConnectionManager;

    @Value("${outbound.channel}")
    private String Channel;

    @Value("${outbound.gateway}")
    private String Gateway;

    @Value("${outbound.context}")
    private String Context;

    @Value("${outbound.main_number}")
    private String MainNumber;

    @Value("${outbound.account}")
    private String Account;

    public OutboundCallCommand(AmiConnectionManager amiConnectionManager) {
        this.amiConnectionManager = amiConnectionManager;
    }

    public ManagerResponse executeOriginate(String targetNumber, boolean recordingEnabled) throws Exception {
        return executeOriginate(targetNumber, recordingEnabled, null);
    }

    public ManagerResponse executeOriginate(String targetNumber, boolean recordingEnabled, String agentExtension) throws Exception {
        if (targetNumber == null || !targetNumber.matches("[0-9]{1,20}")) {
            throw new IllegalArgumentException("Expected a numeric dial string");
        }
        String effectiveAccount = (agentExtension == null || agentExtension.isBlank()) ? Account : agentExtension.trim();
        if (effectiveAccount == null || !effectiveAccount.matches("[0-9A-Za-z_-]{1,32}")) {
            throw new IllegalArgumentException("Invalid agent extension");
        }

        ManagerConnection connection = amiConnectionManager.getManagerConnection();

        if (connection == null || connection.getState() != ManagerConnectionState.CONNECTED) {
            log.error("AMI connection is not established or connected.");
            throw new IOException("AMI connection is not established or connected.");
        }

        String agentChannel = Channel + effectiveAccount;

        OriginateAction originateAction = new OriginateAction();
        originateAction.setChannel(agentChannel);
        if (Gateway.isBlank()) {
            originateAction.setContext(Context);
            originateAction.setExten(targetNumber);
            originateAction.setPriority(1);
        } else {
            originateAction.setApplication("Dial");
            originateAction.setData(Channel + targetNumber + Gateway);
        }
        originateAction.setTimeout(30000L);
        originateAction.setCallerId(MainNumber);
        originateAction.setAccount(effectiveAccount);
        originateAction.setAsync(true);
        
        if (recordingEnabled) {
            originateAction.setVariable("G_RECORD_CALL", "true");
        }

        log.info("Originating call from {} to {} (recording={})", effectiveAccount, targetNumber, recordingEnabled);
        log.debug("OriginateAction details: {}", originateAction);
        ManagerResponse response = connection.sendAction(originateAction);
        log.debug("OriginateAction response: {}", response);

        return response;
    }
}
