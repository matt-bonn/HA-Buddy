from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN

async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([HaBuddyProblemBinarySensor(coordinator, entry)])

class HaBuddyProblemBinarySensor(CoordinatorEntity, BinarySensorEntity):
    _attr_name = "HA-Buddy Problem"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, coordinator, entry):
        super().__init__(coordinator)
        self._attr_unique_id = f"{entry.entry_id}_problem"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name="HA-Buddy",
            manufacturer="Community",
            model="ESPHome & Lovelace Companion",
        )

    @property
    def is_on(self):
        return self.coordinator.has_problem
