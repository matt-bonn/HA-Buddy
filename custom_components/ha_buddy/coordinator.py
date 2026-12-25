import logging
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator

from .const import (
    DOMAIN,
    CONF_SATELLITES,
    CONF_BINARY_SENSORS,
    CONF_SCORE_SENSORS,
    CONF_SCORE_THRESHOLD,
    CONF_MONITOR_IP_BAN,
    DEFAULT_SCORE_THRESHOLD,
)

_LOGGER = logging.getLogger(__name__)

class HaBuddyCoordinator(DataUpdateCoordinator):
    """Coordinator managing HA-Buddy assist states and system health monitoring."""

    def __init__(self, hass: HomeAssistant, config: dict) -> None:
        super().__init__(hass, _LOGGER, name=DOMAIN)
        self.config = config
        self._unsub_state = None
        self._unsub_event = None
        self._ip_ban_active = False

        self.assist_state = "idle"
        self.has_problem = False
        self.problem_reason = "No issues"
        self.failed_entities = []

    async def async_start(self) -> None:
        """Start listening to entity state changes and persistent notification events."""
        satellites = self.config.get(CONF_SATELLITES, [])
        binary_sensors = self.config.get(CONF_BINARY_SENSORS, [])
        score_sensors = self.config.get(CONF_SCORE_SENSORS, [])

        tracked_entities = list(set(satellites + binary_sensors + score_sensors))
        if tracked_entities:
            self._unsub_state = async_track_state_change_event(
                self.hass, tracked_entities, self._handle_state_change
            )

        if self.config.get(CONF_MONITOR_IP_BAN, True):
            self._unsub_event = self.hass.bus.async_listen(
                "call_service", self._handle_service_call
            )

        self._evaluate_all()

    async def async_stop(self) -> None:
        """Clean up listeners."""
        if self._unsub_state:
            self._unsub_state()
        if self._unsub_event:
            self._unsub_event()

    @callback
    def acknowledge_issues(self) -> None:
        """Manually clear active IP ban / persistent alerts."""
        self._ip_ban_active = False
        self._evaluate_all()

    @callback
    def _handle_state_change(self, event) -> None:
        self._evaluate_all()

    @callback
    def _handle_service_call(self, event) -> None:
        data = event.data
        if (
            data.get("domain") == "persistent_notification"
            and data.get("service") == "create"
        ):
            service_data = data.get("service_data", {})
            title = str(service_data.get("title", "")).lower()
            message = str(service_data.get("message", "")).lower()
            if "login attempt" in title or "ban" in message:
                self._ip_ban_active = True
                self._evaluate_all()

    @callback
    def _evaluate_all(self) -> None:
        """Evaluate assist satellites and all monitored health entities."""
        satellites = self.config.get(CONF_SATELLITES, [])
        sat_states = [
            self.hass.states.get(eid).state
            for eid in satellites
            if self.hass.states.get(eid) is not None
        ]

        if "listening" in sat_states:
            self.assist_state = "listening"
        elif "processing" in sat_states:
            self.assist_state = "thinking"
        elif "responding" in sat_states:
            self.assist_state = "speaking"
        else:
            self.assist_state = "idle"

        issues = []
        failed_ids = []

        if self._ip_ban_active:
            issues.append("IP Ban / Failed Login")

        for eid in self.config.get(CONF_BINARY_SENSORS, []):
            state_obj = self.hass.states.get(eid)
            if state_obj is None or state_obj.state != "on":
                friendly = state_obj.name if state_obj else eid
                issues.append(friendly)
                failed_ids.append(eid)

        threshold = float(
            self.config.get(CONF_SCORE_THRESHOLD, DEFAULT_SCORE_THRESHOLD)
        )
        for eid in self.config.get(CONF_SCORE_SENSORS, []):
            state_obj = self.hass.states.get(eid)
            if state_obj is None:
                issues.append(f"{eid} (unavailable)")
                failed_ids.append(eid)
                continue
            try:
                val = float(state_obj.state)
                if threshold > val:
                    issues.append(f"{state_obj.name} ({int(val)}%)")
                    failed_ids.append(eid)
            except (ValueError, TypeError):
                issues.append(f"{state_obj.name} (unavailable)")
                failed_ids.append(eid)

        self.has_problem = len(issues) > 0
        self.failed_entities = failed_ids
        self.problem_reason = ", ".join(issues)[:255] if issues else "No issues"

        self.async_set_updated_data(
            {
                "assist_state": self.assist_state,
                "has_problem": self.has_problem,
                "problem_reason": self.problem_reason,
                "failed_entities": self.failed_entities,
            }
        )
