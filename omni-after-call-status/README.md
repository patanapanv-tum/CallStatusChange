# Omni-Channel: All - Available after a call

After an agent closes a Voice Call tab, this component waits 5 seconds. Then it changes the agent's Omni-Channel status from **Phone - Available** to **All - Available**.

It runs hidden in the background of the agent's console app. A Flow can't do this, because only the agent's own browser can change their Omni-Channel status.

It does **not** change the status if, during those 5 seconds:
- the agent picks another status (for example Busy - Break), or
- the agent accepts another voice call.

It also leaves the status alone if the agent wasn't on Phone - Available, or if they have another voice call open.

---

## 1. Before you deploy

| Check | Where |
|---|---|
| Your org uses Omni-Channel with Service Cloud Voice | Setup → Omni-Channel Settings |
| The two statuses exist. Note their **API names**. | Setup → Presence Statuses |
| Agents can use the target status | Setup → Profiles / Permission Sets → Service Presence Status Access |
| **After-call work is turned off**. If it's on, the switch waits until after-call work ends. | Setup → Presence Configurations → your config → "After Conversation Work" |

The component looks for these status API names by default:

| Setting | Default API name | Label in the original org |
|---|---|---|
| Switch only from | `AvailableforVoice` | Phone - Available |
| Switch to | `All_Available` | All - Available |

If your org uses different API names, change them in step 3.

## 2. Deploy

The package contains:

| Component | Type |
|---|---|
| `omniAfterCallStatus` | Aura component (the background utility) |
| `OmniAfterCallStatusController` | Apex class (looks up the status Id) |
| `OmniAfterCallStatusControllerTest` | Apex test (100% coverage) |
| `Omni_After_Call_Status` | Permission set (Apex class access for agents) |

### Option A: Salesforce CLI

From inside this folder:

```bash
sf org login web --alias target-org            # or use an org you've already authorised
sf project deploy start -x manifest/package.xml -o target-org \
    --test-level RunSpecifiedTests --tests OmniAfterCallStatusControllerTest
```

### Option B: Workbench (no CLI)

1. Go to https://workbench.developerforce.com and log in to the target org.
2. Open **Migration → Deploy**.
3. Choose `workbench-deploy.zip` from this folder.
4. Tick **Rollback On Error**. For a production org, set **Test Level** to *RunSpecifiedTests* and enter `OmniAfterCallStatusControllerTest`.
5. Click **Next**, then **Deploy**.

### Option C: change set

If you deploy with a change set, add the four components listed above.

## 3. Add the component to the console app

1. Go to **Setup → App Manager**. Find the agents' console app, then choose **Edit** from the ▼ menu.
2. Open **Utility Items (Desktop Only)**.
3. Click **Add Utility Item** and choose **Omni - All Available After Call**.
   - It runs as a **background utility**, so it has no button in the utility bar.
4. Check the settings:
   - **Switch only from status (API name)**: `AvailableforVoice`
   - **Switch to status (API name)**: `All_Available`
   - **Delay after Voice Call tab is closed (seconds)**: `5`
5. **Save**.

## 4. Give agents access

Assign the permission set **Omni After Call Status** to every agent who uses the console. Without it, the component can't look up the target status.

```bash
sf org assign permset -n Omni_After_Call_Status -o target-org -b agent1@example.com -b agent2@example.com
```

Or go to **Setup → Permission Sets → Omni After Call Status → Manage Assignments**.

## 5. Change the wait time (5 seconds)

### Recommended: in Setup, no deploy needed
1. Go to **Setup → App Manager**, open the console app, and choose **Edit**.
2. Open **Utility Items (Desktop Only)** and select **Omni - All Available After Call**.
3. Change **Delay after Voice Call tab is closed (seconds)** to the new number of seconds:
   - `0` switches straight away
   - `10` waits 10 seconds
4. **Save**. Agents must reload the console (Cmd/Ctrl + R) to get the new value.

### Or: change the default in code
If you set the value in App Builder (above), it overrides this default.

The default is in `force-app/main/default/aura/omniAfterCallStatus/omniAfterCallStatus.cmp`:

```xml
<aura:attribute name="delaySeconds" type="Integer" default="5"
```

Change `default="5"` to the number of seconds you want, then redeploy (step 2).

## 6. Test

1. As an agent, open the console app and reload it (Cmd/Ctrl + R).
2. Open the browser console:
   - Mac: Cmd + Option + J
   - Windows: Ctrl + Shift + J
3. Type `omniAfterCallStatus` in the **Filter** box.
4. Set Omni-Channel to **Phone - Available**, then take a call and hang up.
5. Close the **Voice Call tab**. You should see:

```
[omniAfterCallStatus] … loaded v4 (switch 5s after Voice Call tab is closed)
[omniAfterCallStatus] … voice work closed (tab closed) 0LQ…, switching in 5s
[omniAfterCallStatus] … switched to All_Available (tab closed for 0LQ…)
```

## Troubleshooting

| Console shows | Meaning and fix |
|---|---|
| No `[omniAfterCallStatus]` lines at all | The component isn't on this app's utility bar, or the page wasn't reloaded. Recheck step 3, then reload. |
| `no switch: current status is X, not AvailableforVoice` | The agent wasn't on the "switch from" status. This is expected. If your org's API name is different, fix it in step 3. |
| `no switch: another voice call is open` | Another voice call tab is still open. Close it. |
| `FAILED to switch status: …Presence status not found` | The "switch to" API name is wrong, or the agent is missing the permission set (step 4). |
| `FAILED to switch status` with an access error | Give the agent the target status under Service Presence Status Access. |
| `voice work closed` appears long after the tab was closed | After-call work is on. Turn it off in the presence configuration (step 1). |
