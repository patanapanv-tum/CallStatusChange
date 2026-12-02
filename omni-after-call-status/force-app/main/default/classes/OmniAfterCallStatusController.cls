/**
 * Apex support for the omniAfterCallStatus utility-bar component.
 */
public with sharing class OmniAfterCallStatusController {
    /** Resolves a ServicePresenceStatus Id from its developer name. */
    @AuraEnabled(cacheable=true)
    public static Id getStatusId(String developerName) {
        List<ServicePresenceStatus> statuses = [
            SELECT Id FROM ServicePresenceStatus
            WHERE DeveloperName = :developerName
            LIMIT 1
        ];
        return statuses.isEmpty() ? null : statuses[0].Id;
    }

}
