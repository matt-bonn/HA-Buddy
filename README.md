<p align="center">
  <img src="custom_components/ha_buddy/icon.svg?raw=true" width="140" alt="HA-Buddy Logo" />
</p>


# 🤖 HA-Buddy – Home Assistant Desk Companion

**HA-Buddy** is an all-in-one companion ecosystem for Home Assistant that gives your smart home an expressive face — both on your desk via ESPHome displays and on your Lovelace dashboard.

## ✨ Features
- **GUI-Driven Custom Integration:** Select your `assist_satellite` entities, critical `binary_sensor` services/pings, and health score sensors directly via the Home Assistant UI — no manual helpers or YAML automations required.
- **Built-in Lovelace Card (`custom:ha-buddy-card`):** Automatically registered by the integration, featuring a visual card editor, blinking animations, hold-to-pet reaction, and double-click alert acknowledgment.
- **Modular ESPHome Support:** Ready-to-use YAML configurations for ESPHome displays (starting with the *Seeed Studio Round Display + XIAO ESP32S3*), designed to easily expand to additional displays in the future.
<p align="center"><img width="240" height="250" alt="Buddy" src="https://github.com/user-attachments/assets/3b634a8d-4c9c-4de2-ad99-79bc55723dee" /></p>

---

## 📦 Installation via HACS

1. Open **HACS** in Home Assistant → **Integrations** → Three-dots menu (top right) → **Custom repositories**.
2. Add `https://github.com/matt-bonn/HA-Buddy` with category **Integration**.
3. Click **Download** on **HA-Buddy** and restart Home Assistant.
4. Go to **Settings → Devices & Services → Add Integration** and search for **HA-Buddy**.
5. Select the Voice Assist satellites and system health entities you want to monitor (you can change them anytime via **Configure**).

---

## 🖥️ Dashboard Card Usage

Once the integration is set up, add a new card to your dashboard and search for **HA-Buddy Card**, or use YAML:

```yaml
type: custom:ha-buddy-card
assist_entity: sensor.ha_buddy_assist_status
issue_entity: binary_sensor.ha_buddy_problem
reason_entity: sensor.ha_buddy_problem_reason
ack_button_entity: button.ha_buddy_acknowledge_alert
show_status: true
size: 200
```

- **Hold the face** to pet HA-Buddy.
- **Double-click the face** during an alert to acknowledge persistent warnings (such as IP bans).

---

## 🔧 Supported ESPHome Displays

| Display / Board | Folder | Features |
| :--- | :--- | :--- |
| **Seeed Studio Round Display + XIAO ESP32S3** (240×240 GC9A01 + CHSC6X Touch) | [`esphome/seeed-round-display-xiao-s3`](./esphome/seeed-round-display-xiao-s3/ha-buddy.yaml) | Animated face, auto-blinking, hold-to-pet reaction, touch-to-view issue details |

> **Hardware Tip (Seeed Round Display):** Make sure both tiny DIP switches (`ON KE`) on the back of the display board are switched to **ON** so the backlight (`GPIO43`) works properly.
