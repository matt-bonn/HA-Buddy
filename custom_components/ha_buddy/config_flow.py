import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    DOMAIN,
    CONF_NAME,
    CONF_SATELLITES,
    CONF_BINARY_SENSORS,
    CONF_SCORE_SENSORS,
    CONF_SCORE_THRESHOLD,
    CONF_MONITOR_IP_BAN,
    DEFAULT_NAME,
    DEFAULT_SCORE_THRESHOLD,
)

def _build_schema(defaults: dict) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(
                CONF_NAME, default=defaults.get(CONF_NAME, DEFAULT_NAME)
            ): selector.TextSelector(),
            vol.Optional(
                CONF_SATELLITES, default=defaults.get(CONF_SATELLITES, [])
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(
                    domain="assist_satellite", multiple=True
                )
            ),
            vol.Optional(
                CONF_BINARY_SENSORS, default=defaults.get(CONF_BINARY_SENSORS, [])
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(
                    domain="binary_sensor", multiple=True
                )
            ),
            vol.Optional(
                CONF_SCORE_SENSORS, default=defaults.get(CONF_SCORE_SENSORS, [])
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="sensor", multiple=True)
            ),
            vol.Optional(
                CONF_SCORE_THRESHOLD,
                default=defaults.get(CONF_SCORE_THRESHOLD, DEFAULT_SCORE_THRESHOLD),
            ): selector.NumberSelector(
                selector.NumberSelectorConfig(
                    min=1, max=100, unit_of_measurement="%", mode="box"
                )
            ),
            vol.Optional(
                CONF_MONITOR_IP_BAN,
                default=defaults.get(CONF_MONITOR_IP_BAN, True),
            ): selector.BooleanSelector(),
        }
    )

class HaBuddyConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        if user_input is not None:
            buddy_name = user_input.get(CONF_NAME, DEFAULT_NAME).strip() or DEFAULT_NAME
            return self.async_create_entry(title=buddy_name, data=user_input)

        return self.async_show_form(
            step_id="user", data_schema=_build_schema({})
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return HaBuddyOptionsFlow(config_entry)

class HaBuddyOptionsFlow(config_entries.OptionsFlow):
    def __init__(self, config_entry):
        self.config_entry = config_entry

    async def async_step_init(self, user_input=None):
        if user_input is not None:
            buddy_name = user_input.get(CONF_NAME, self.config_entry.title).strip() or DEFAULT_NAME
            self.hass.config_entries.async_update_entry(
                self.config_entry, title=buddy_name, data=user_input
            )
            return self.async_create_entry(title="", data={})

        current = {**self.config_entry.data, CONF_NAME: self.config_entry.title}
        return self.async_show_form(
            step_id="init", data_schema=_build_schema(current)
        )
