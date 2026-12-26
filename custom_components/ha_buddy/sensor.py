from homeassistant.components.sensor import SensorEntity
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN

async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities(
        [
            HaBuddyAssistSensor(coordinator, entry),
            HaBuddyReasonSensor(coordinator, entry),
        ]
    )

class HaBuddyBaseEntity(CoordinatorEntity):
    _attr_has_entity_name = True

    def __init__(self, coordinator, entry):
        super().__init__(coordinator)
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name=entry.title,
            manufacturer="Community",
            model="ESPHome & Lovelace Companion",
        )

class HaBuddyAssistSensor(HaBuddyBaseEntity, SensorEntity):
    _attr_name = "Assist Status"
    _attr_icon = "mdi:robot-happy"

    def __init__(self, coordinator, entry):
        super().__init__(coordinator, entry)
        self._attr_unique_id = f"{entry.entry_id}_assist_status"

    @property
    def native_value(self):
        return self.coordinator.assist_state

class HaBuddyReasonSensor(HaBuddyBaseEntity, SensorEntity):
    _attr_name = "Problem Reason"
    _attr_icon = "mdi:alert-circle-outline"

    def __init__(self, coordinator, entry):
        super().__init__(coordinator, entry)
        self._attr_unique_id = f"{entry.entry_id}_problem_reason"

    @property
    def native_value(self):
        return self.coordinator.problem_reason

    @property
    def extra_state_attributes(self):
        return {"failed_entities": self.coordinator.failed_entities}
