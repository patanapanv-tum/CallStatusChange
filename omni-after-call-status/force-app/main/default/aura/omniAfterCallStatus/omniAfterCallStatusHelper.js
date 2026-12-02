({
    VOICE_CALL_PREFIX: '0LQ',

    log: function (msg) {
        console.log('[omniAfterCallStatus] ' + new Date().toISOString() + ' ' + msg);
    },

    isVoiceCall: function (recordId) {
        return typeof recordId === 'string' && recordId.indexOf(this.VOICE_CALL_PREFIX) === 0;
    },

    scheduleSwitch: function (component, closedWorkItemId) {
        var self = this;
        self.cancelSwitch();
        var delayMs = Math.max(0, component.get('v.delaySeconds') || 0) * 1000;
        self._pendingTimer = window.setTimeout($A.getCallback(function () {
            self._pendingTimer = null;
            self.switchIfIdle(component, closedWorkItemId);
        }), delayMs);
    },

    cancelSwitch: function (why) {
        if (this._pendingTimer) {
            window.clearTimeout(this._pendingTimer);
            this._pendingTimer = null;
            this.log('pending switch cancelled: ' + why);
        }
    },

    switchIfIdle: function (component, closedWorkItemId) {
        var self = this;
        var omniAPI = component.find('omniToolkit');
        var sourceApiName = component.get('v.sourceStatusApiName');
        var targetApiName = component.get('v.targetStatusApiName');

        omniAPI.getServicePresenceStatusId()
            .then(function (status) {
                if (!status || status.statusApiName !== sourceApiName) {
                    throw { skip: 'current status is ' + (status && status.statusApiName) + ', not ' + sourceApiName };
                }
                return omniAPI.getAgentWorks();
            })
            .then(function (result) {
                var works = result && result.works;
                if (typeof works === 'string') {
                    works = JSON.parse(works);
                }
                // Ignore the call whose tab was just closed, in case Omni still lists it.
                var otherVoice = (works || []).filter(function (w) {
                    return self.isVoiceCall(w.workItemId) &&
                        w.workItemId.substring(0, 15) !== closedWorkItemId.substring(0, 15);
                });
                if (otherVoice.length) {
                    throw { skip: 'another voice call is open: ' + otherVoice[0].workItemId };
                }
                return self.resolveTargetStatusId(component);
            })
            .then(function (targetStatusId) {
                return omniAPI.setServicePresenceStatus({ statusId: targetStatusId });
            })
            .then(function () {
                self.log('switched to ' + targetApiName + ' (tab closed for ' + closedWorkItemId + ')');
            })
            .catch(function (err) {
                if (err && err.skip) {
                    self.log('no switch: ' + err.skip);
                } else {
                    self.log('FAILED to switch status: ' + JSON.stringify(err));
                }
            });
    },

    // Look up the target status Id by API name (cached after the first lookup).
    resolveTargetStatusId: function (component) {
        var self = this;
        if (self._targetStatusId) {
            return Promise.resolve(self._targetStatusId);
        }
        var action = component.get('c.getStatusId');
        action.setParams({ developerName: component.get('v.targetStatusApiName') });
        return new Promise(function (resolve, reject) {
            action.setCallback(self, function (response) {
                if (response.getState() === 'SUCCESS' && response.getReturnValue()) {
                    self._targetStatusId = response.getReturnValue().substring(0, 15);
                    resolve(self._targetStatusId);
                } else {
                    reject(response.getError() || 'Presence status not found');
                }
            });
            $A.enqueueAction(action);
        });
    }
});
