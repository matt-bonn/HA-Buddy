const COLOR_THEMES = {
  classic: {
    label: 'Classic Cyan',
    idle: '#00c8ff',
    listening: '#00ff78',
    problem: '#ffa000',
    bg: '#000000'
  },
  ha_theme: {
    label: 'Home Assistant Theme (Auto)',
    idle: 'var(--primary-color, #03a9f4)',
    listening: 'var(--success-color, #4caf50)',
    problem: 'var(--warning-color, #ff9800)',
    bg: 'var(--card-background-color, #000000)'
  },
  security: {
    label: 'Security (Emerald & Red Alert)',
    idle: '#10b981',
    listening: '#34d399',
    problem: '#ef4444',
    bg: '#050b08'
  },
  network: {
    label: 'Network & Mesh (Cyber Violet)',
    idle: '#a855f7',
    listening: '#38bdf8',
    problem: '#f59e0b',
    bg: '#090512'
  },
  solar: {
    label: 'Energy & Solar (Amber Gold)',
    idle: '#f59e0b',
    listening: '#84cc16',
    problem: '#ef4444',
    bg: '#0c0904'
  },
  monochrome: {
    label: 'Monochrome (Minimal White)',
    idle: '#e2e8f0',
    listening: '#ffffff',
    problem: '#f97316',
    bg: '#0a0a0a'
  }
};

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
      title: '',
      theme: 'classic',
      assist_entity: 'sensor.ha_buddy_assist_status',
      issue_entity: 'binary_sensor.ha_buddy_problem',
      reason_entity: 'sensor.ha_buddy_problem_reason',
      ack_button_entity: 'button.ha_buddy_acknowledge_alert',
      show_status: true,
      show_assist_pill: true,
      size: 200
    };
  }

  setConfig(config) {
    this._config = {
      title: config.title || '',
      theme: config.theme || 'classic',
      custom_idle_color: config.custom_idle_color || '#00c8ff',
      custom_listening_color: config.custom_listening_color || '#00ff78',
      custom_problem_color: config.custom_problem_color || '#ffa000',
      custom_bg_color: config.custom_bg_color || '#000000',
      assist_entity: config.assist_entity || 'sensor.ha_buddy_assist_status',
      issue_entity: config.issue_entity || 'binary_sensor.ha_buddy_problem',
      reason_entity: config.reason_entity || 'sensor.ha_buddy_problem_reason',
      ack_button_entity: config.ack_button_entity || 'button.ha_buddy_acknowledge_alert',
      show_status: config.show_status !== undefined ? config.show_status : true,
      show_assist_pill: config.show_assist_pill !== undefined ? config.show_assist_pill : true,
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

  _getPalette() {
    if (this._config.theme === 'custom') {
      return {
        idle: this._config.custom_idle_color,
        listening: this._config.custom_listening_color,
        problem: this._config.custom_problem_color,
        bg: this._config.custom_bg_color
      };
    }
    return COLOR_THEMES[this._config.theme] || COLOR_THEMES.classic;
  }
  _render() {
    if (!this._config) return;

    const assist = this._hass?.states[this._config.assist_entity]?.state || 'idle';
    const issue = this._hass?.states[this._config.issue_entity]?.state || 'off';
    const reason = this._hass?.states[this._config.reason_entity]?.state || '';
    const hasProblem = (issue === 'on' || issue === 'problem' || issue === 'true');
    const size = this._config.size;
    const palette = this._getPalette();

    let color = palette.idle;
    if (hasProblem) color = palette.problem;
    else if (assist === 'listening') color = palette.listening;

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

    const titleHtml = this._config.title ? `<div class="title">${this._config.title}</div>` : '';
    const statusLabel = hasProblem ? 'problem' : 'ok';
    const assistPill = this._config.show_assist_pill
      ? `<span class="pill">Assist: <b>${assist}</b></span>`
      : '';

    const statusHtml = this._config.show_status ? `
      <div class="status">
        ${assistPill}
        <span class="pill" style="border: 1px solid ${hasProblem ? color : 'transparent'};">
          Status: <b>${statusLabel}</b>
        </span>
      </div>
      ${hasProblem && reason ? `<div class="reason" style="color: ${color};">⚠️ ${reason}</div>` : ''}
    ` : '';

    if (!this._initialized) {
      this.shadowRoot.innerHTML = `
        <style>
          :host { display: block; }
          .wrapper {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 12px;
            padding: 14px 0 8px 0;
            user-select: none;
          }
          .title {
            font-size: 14px;
            font-weight: 600;
            letter-spacing: 0.5px;
            opacity: 0.9;
          }
          .face {
            border-radius: 50%;
            border: 4px solid;
            box-shadow: 0 0 20px rgba(0,0,0,0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            cursor: pointer;
            transition: border-color 0.3s ease, transform 0.15s ease;
          }
          .face:active { transform: scale(0.97); }
          .status {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
            justify-content: center;
            align-items: center;
            font-size: 13px;
            opacity: 0.9;
          }
          .pill {
            background: rgba(128,128,128,0.14);
            padding: 4px 10px;
            border-radius: 12px;
          }
          .reason {
            font-size: 12px;
            text-align: center;
            max-width: 260px;
          }
        </style>
        <div class="wrapper">
          <div id="title-box"></div>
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

    this.shadowRoot.getElementById('title-box').innerHTML = titleHtml;

    const faceEl = this.shadowRoot.getElementById('face-btn');
    faceEl.style.width = `${size}px`;
    faceEl.style.height = `${size}px`;
    faceEl.style.background = palette.bg;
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

    const titleLabel = document.createElement('label');
    titleLabel.innerHTML = '<div>Card Title / Role (optional, e.g. Security):</div>';
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.value = this._config.title || '';
    titleInput.style.cssText = 'width: 100%; padding: 6px; box-sizing: border-box;';
    titleInput.addEventListener('change', (e) => this._valueChanged('title', e.target.value));
    titleLabel.appendChild(titleInput);
    container.appendChild(titleLabel);

    const themeLabel = document.createElement('label');
    themeLabel.innerHTML = '<div>Color Scheme:</div>';
    const themeSelect = document.createElement('select');
    themeSelect.style.cssText = 'width: 100%; padding: 6px; box-sizing: border-box;';

    Object.entries(COLOR_THEMES).forEach(([key, val]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = val.label;
      if ((this._config.theme || 'classic') === key) opt.selected = true;
      themeSelect.appendChild(opt);
    });

    const customOpt = document.createElement('option');
    customOpt.value = 'custom';
    customOpt.textContent = 'Custom Colors';
    if (this._config.theme === 'custom') customOpt.selected = true;
    themeSelect.appendChild(customOpt);

    themeSelect.addEventListener('change', (e) => {
      this._valueChanged('theme', e.target.value);
      this._render();
    });
    themeLabel.appendChild(themeSelect);
    container.appendChild(themeLabel);

    if (this._config.theme === 'custom') {
      const colorRow = document.createElement('div');
      colorRow.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px; border: 1px solid rgba(128,128,128,0.3); border-radius: 6px;';

      const colorFields = [
        { key: 'custom_idle_color', label: 'Idle Color', def: '#00c8ff' },
        { key: 'custom_listening_color', label: 'Listening Color', def: '#00ff78' },
        { key: 'custom_problem_color', label: 'Problem Color', def: '#ffa000' },
        { key: 'custom_bg_color', label: 'Background Color', def: '#000000' }
      ];

      colorFields.forEach(cf => {
        const cLabel = document.createElement('label');
        cLabel.style.cssText = 'display: flex; align-items: center; justify-content: space-between; font-size: 12px;';
        cLabel.textContent = cf.label + ': ';
        const cInput = document.createElement('input');
        cInput.type = 'color';
        cInput.value = this._config[cf.key] || cf.def;
        cInput.addEventListener('change', (e) => this._valueChanged(cf.key, e.target.value));
        cLabel.appendChild(cInput);
        colorRow.appendChild(cLabel);
      });

      container.appendChild(colorRow);
    }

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

    const checks = [
      { key: 'show_status', label: 'Show status pills below face', def: true },
      { key: 'show_assist_pill', label: 'Show Assist pill (disable for Security/Network Buddys)', def: true }
    ];

    checks.forEach(ch => {
      const checkLabel = document.createElement('label');
      checkLabel.style.cssText = 'display: flex; align-items: center; gap: 8px;';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = this._config[ch.key] !== undefined ? this._config[ch.key] : ch.def;
      checkbox.addEventListener('change', (e) => this._valueChanged(ch.key, e.target.checked));
      const checkText = document.createElement('span');
      checkText.textContent = ch.label;
      checkLabel.appendChild(checkbox);
      checkLabel.appendChild(checkText);
      container.appendChild(checkLabel);
    });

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
