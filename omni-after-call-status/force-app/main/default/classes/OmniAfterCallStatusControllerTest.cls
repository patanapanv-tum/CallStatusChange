@IsTest
private class OmniAfterCallStatusControllerTest {
    @IsTest
    static void returnsNullForUnknownStatus() {
        System.assertEquals(null, OmniAfterCallStatusController.getStatusId('No_Such_Status_X'));
    }

    @IsTest(SeeAllData=true)
    static void resolvesExistingStatus() {
        List<ServicePresenceStatus> statuses = [SELECT Id, DeveloperName FROM ServicePresenceStatus LIMIT 1];
        if (!statuses.isEmpty()) {
            System.assertEquals(statuses[0].Id, OmniAfterCallStatusController.getStatusId(statuses[0].DeveloperName));
        }
    }

}
