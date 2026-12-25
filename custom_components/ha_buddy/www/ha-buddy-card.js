class HaBuddyCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._isBlinking = false;
    this._isPetted = false;
    this._blinkInterval = null;
  }

  static getConfigElement() {
    return document.createElement('ha-buddy-card-editor');
  }

  static getStubConfig() {
    return {
      assist_entity: 'sensor.ha_buddy_assist_status',
      issue_entity: 'binary_sensor.ha_buddy_problem',
      reason_entity: 'sensor.ha_buddy_problem_reason',
      ack_button_entity: 'button.ha_buddy_acknowledge_alert',
      show_status: true,
      size: 200
    };
  }

  setConfig(config) {
    this._config = {
      assist_entity: config.assist_entity || 'sensor.ha_buddy_assist_status',
      issue_entity: config.issue_entity || 'binary_sensor.ha_buddy_problem',
      reason_entity: config.reason_entity || 'sensor.ha_buddy_problem_reason',
      ack_button_entity: config.ack_button_entity || 'button.ha_buddy_acknowledge_alert',
      show_status: config.show_status !== undefined ? config.show_status : true,
      size: config.size || 200
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  connectedCallback() {
    if (!this._blinkInterval) {
      this._blinkInterval = setInterval(() => {
        if (!this._isPetted) {
          this._isBlinking = true;
          this._render();
          setTimeout(() => {
            this._isBlinking = false;
            this._render();
          }, 180);
        }
      }, 4000);
    }
  }

  disconnectedCallback() {
    if (this._blinkInterval) {
      clearInterval(this._blinkInterval);
      this._blinkInterval = null;
    }
  }

  _handlePointerDown() {
    this._isPetted = true;
    this._render();
  }

  _handlePointerUp() {
    if (!this._isPetted) return;
    this._isPetted = false;
    this._render();
  }

  _handleDoubleClick() {
    if (!this._hass || !this._config.ack_button_entity) return;
    this._hass.callService('button', 'press', {
      entity_id: this._config.ack_button_entity
    });
  }

  _render() {
    if (!this._config) return;

    const assist = this._hass?.states[this._config.assist_entity]?.state || 'idle';
    const issue = this._hass?.states[this._config.issue_entity]?.state || 'off';
    const reason = this._hass?.states[this._config.reason_entity]?.state || '';
    const hasProblem = (issue === 'on' || issue === 'problem' || issue === 'true');
    const size = this._config.size;

    let color = 'rgb(0, 200, 255)';
    if (hasProblem) color = 'rgb(255, 160, 0)';
    else if (assist === 'listening') color = 'rgb(0, 255, 120)';

    let eyes = '';
    let brows = '';
    let mouth = '';

    if (this._isPetted && !hasProblem) {
      eyes = `
        <path d="M 50 83 A 20 15 0 0 0 90 83" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" />
        <path d="M 110 83 A 20 15 0 0 0 150 83" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" />
      `;
      mouth = `<polyline points="80,135 90,145 110,145 120,135" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" />`;
    } else {
      if (this._isBlinking) {
        eyes = `
          <rect x="52" y="83" width="36" height="5" rx="2.5" fill="${color}" />
          <rect x="112" y="83" width="36" height="5" rx="2.5" fill="${color}" />
        `;
      } else {
        const eyeR = (assist === 'listening' && !hasProblem) ? 20 : 16;
        eyes = `
          <circle cx="70" cy="85" r="${eyeR}" fill="${color}" />
          <circle cx="130" cy="85" r="${eyeR}" fill="${color}" />
          <circle cx="65" cy="80" r="4.5" fill="#FFFFFF" />
          <circle cx="125" cy="80" r="4.5" fill="#FFFFFF" />
        `;
      }

      if (hasProblem) {
        brows = `
          <line x1="50" y1="63" x2="85" y2="53" stroke="${color}" stroke-width="3" stroke-linecap="round" />
          <line x1="115" y1="53" x2="150" y2="63" stroke="${color}" stroke-width="3" stroke-linecap="round" />
        `;
      } else if (assist === 'thinking') {
        brows = `
          <line x1="55" y1="58" x2="85" y2="58" stroke="${color}" stroke-width="3" stroke-linecap="round" />
          <line x1="115" y1="51" x2="145" y2="56" stroke="${color}" stroke-width="3" stroke-linecap="round" />
        `;
      }

      if (hasProblem) {
        mouth = `<polyline points="80,145 93,138 107,142 120,135" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" />`;
      } else if (assist === 'listening') {
        mouth = `<circle cx="100" cy="140" r="9" fill="none" stroke="${color}" stroke-width="3" />`;
      } else if (assist === 'thinking') {
        mouth = `<rect x="88" y="138" width="24" height="4" rx="2" fill="${color}" />`;
      } else if (assist === 'speaking') {
        mouth = `<circle cx="100" cy="140" r="12" fill="${color}" />`;
      } else {
        mouth = `<polyline points="80,135 90,145 110,145 120,135" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" />`;
      }
    }

    const statusLabel = hasProblem ? 'problem' : 'ok';
    const statusHtml = this._config.show_status ? `
      <div class="status">
        <span class="pill">Assist: <b>${assist}</b></span>
        <span class="pill" style="border: 1px solid ${hasProblem ? color : 'transparent'};">
          Status: <b>${statusLabel}</b>
        </span>
      </div>
      ${hasProblem && reason ? `<div class="reason">⚠️ ${reason}</div>` : ''}
    ` : '';

    if (!this._initialized) {
      this.shadowRoot.innerHTML = `
        <style>
          :host { display: block; }
          .wrapper {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 14px;
            padding: 16px 0 8px 0;
            user-select: none;
          }
          .face {
            border-radius: 50%;
            background: #000000;
            border: 4px solid;
            box-shadow: 0 0 20px rgba(0,0,0,0.6);
            display: flex;
            justify-content: center;
            align-items: center;
            cursor: pointer;
            transition: border-color 0.3s ease, transform 0.15s ease;
          }
          .face:active { transform: scale(0.97); }
          .status {
            display: flex;
            gap: 10px;
            justify-content: center;
            align-items: center;
            font-size: 13px;
            opacity: 0.9;
          }
          .pill {
            background: rgba(255,255,255,0.08);
            padding: 4px 10px;
            border-radius: 12px;
          }
          .reason {
            font-size: 12px;
            color: rgb(255, 160, 0);
            text-align: center;
            max-width: 260px;
          }
        </style>
        <div class="wrapper">
          <div class="face" id="face-btn" title="Hold to pet | Double-click to acknowledge alert"></div>
          <div id="status-box"></div>
        </div>
      `;

      const faceBtn = this.shadowRoot.getElementById('face-btn');
      faceBtn.addEventListener('pointerdown', () => this._handlePointerDown());
      faceBtn.addEventListener('pointerup', () => this._handlePointerUp());
      faceBtn.addEventListener('pointerleave', () => this._handlePointerUp());
      faceBtn.addEventListener('dblclick', () => this._handleDoubleClick());
      this._initialized = true;
    }

    const faceEl = this.shadowRoot.getElementById('face-btn');
    faceEl.style.width = `${size}px`;
    faceEl.style.height = `${size}px`;
    faceEl.style.borderColor = color;
    faceEl.innerHTML = `<svg viewBox="0 0 200 200" width="${size}" height="${size}">${brows}${eyes}${mouth}</svg>`;

    this.shadowRoot.getElementById('status-box').innerHTML = statusHtml;
  }

  getCardSize() {
    return 4;
  }
}

class HaBuddyCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._render();
  }

  _valueChanged(key, value) {
    if (!this._config) return;
    const newConfig = { ...this._config, [key]: value };
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: newConfig },
      bubbles: true,
      composed: true
    }));
  }

  _render() {
    if (!this._config) return;
    this.innerHTML = '';

    const container = document.createElement('div');
    container.style.cssText = 'display: flex; flex-direction: column; gap: 12px; padding: 8px 0;';

    const fields = [
      { key: 'assist_entity', label: 'Assist Status Entity', type: 'text' },
      { key: 'issue_entity', label: 'Problem Binary Sensor Entity', type: 'text' },
      { key: 'reason_entity', label: 'Problem Reason Sensor Entity', type: 'text' },
      { key: 'ack_button_entity', label: 'Acknowledge Button Entity', type: 'text' },
      { key: 'size', label: 'Face Diameter (px)', type: 'number' }
    ];

    fields.forEach(f => {
      const label = document.createElement('label');
      const title = document.createElement('div');
      title.textContent = f.label + ':';
      const input = document.createElement('input');
      input.type = f.type;
      input.value = this._config[f.key] || '';
      input.style.cssText = 'width: 100%; padding: 6px; box-sizing: border-box;';
      input.addEventListener('change', (e) => {
        this._valueChanged(f.key, f.type === 'number' ? Number(e.target.value) : e.target.value);
      });
      label.appendChild(title);
      label.appendChild(input);
      container.appendChild(label);
    });

        const checkLabel = document.createElement('label');
    checkLabel.style.cssText = 'display: flex; align-items: center; gap: 8px;';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = this._config.show_status !== false;
    checkbox.addEventListener('change', (e) => {
      this._valueChanged('show_status', e.target.checked);
    });
    const checkText = document.createElement('span');
    checkText.textContent = 'Show status pills below face';

    checkLabel.appendChild(checkbox);
    checkLabel.appendChild(checkText);
    container.appendChild(checkLabel);

    this.appendChild(container);
  }
}

customElements.define('ha-buddy-card', HaBuddyCard);
customElements.define('ha-buddy-card-editor', HaBuddyCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'ha-buddy-card',
  name: 'HA-Buddy Card',
  description: 'Animated Voice Assist & System Health Face for Home Assistant',
  preview: true
});
