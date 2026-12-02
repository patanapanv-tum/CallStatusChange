({
    doInit: function (component, event, helper) {
        helper.log('loaded v4 (switch ' + component.get('v.delaySeconds') + 's after Voice Call tab is closed)');
    },

    // Voice Call tab closed -> Omni closes the voice work item -> start the timer.
    onWorkClosed: function (component, event, helper) {
        var workItemId = event.getParam('workItemId');
        if (helper.isVoiceCall(workItemId)) {
            helper.log('voice work closed (tab closed) ' + workItemId + ', switching in ' +
                component.get('v.delaySeconds') + 's');
            helper.scheduleSwitch(component, workItemId);
        }
    },

    // A new voice call was accepted during the wait: don't switch.
    onWorkAccepted: function (component, event, helper) {
        if (helper.isVoiceCall(event.getParam('workItemId'))) {
            helper.cancelSwitch('new voice call accepted');
        }
    },

    // Agent picked another status manually during the wait: don't switch.
    onStatusChanged: function (component, event, helper) {
        var apiName = event.getParam('statusApiName');
        helper.log('status changed to ' + apiName);
        if (apiName !== component.get('v.sourceStatusApiName')) {
            helper.cancelSwitch('agent changed status');
        }
    }
});
