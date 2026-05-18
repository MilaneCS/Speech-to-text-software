// Settings — five sections, each made of label/description/control rows.

import { useState } from "react";

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}

function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <label className="toggle" aria-label={label}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-slider" />
    </label>
  );
}

export default function Settings() {
  const [launchOnStartup, setLaunchOnStartup] = useState(true);
  const [trimSilence, setTrimSilence] = useState(true);
  const [noiseSuppression, setNoiseSuppression] = useState(true);
  const [autoDetectLang, setAutoDetectLang] = useState(true);
  const [saveAudio, setSaveAudio] = useState(false);
  const [analytics, setAnalytics] = useState(true);

  return (
    <section className="page">
      <header className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subhead">
          Configure how Voice listens, transcribes, and inserts.
        </p>
      </header>

      <div className="settings-section">
        <h2 className="section-h">General</h2>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Launch at startup</div>
            <div className="setting-desc">
              Open Voice automatically when Windows starts.
            </div>
          </div>
          <div className="setting-control">
            <Toggle checked={launchOnStartup} onChange={setLaunchOnStartup} label="Launch at startup" />
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Theme</div>
            <div className="setting-desc">Sunrise is the default warm theme.</div>
          </div>
          <div className="setting-control">
            <select className="select" defaultValue="sunrise">
              <option value="sunrise">Sunrise</option>
              <option value="dark">Dark</option>
              <option value="auto">Auto (match system)</option>
            </select>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Default language</div>
            <div className="setting-desc">
              What language Voice assumes unless detected otherwise.
            </div>
          </div>
          <div className="setting-control">
            <select className="select" defaultValue="en-us">
              <option value="en-us">English (US)</option>
              <option value="en-gb">English (UK)</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
            </select>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-h">Hotkeys</h2>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Push-to-talk</div>
            <div className="setting-desc">
              Hold to record. Release to transcribe and insert.
            </div>
          </div>
          <div className="setting-control">
            <button type="button" className="hotkey-btn">Right Alt</button>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Code mode</div>
            <div className="setting-desc">
              Double-tap to send the next dictation through Claude.
            </div>
          </div>
          <div className="setting-control">
            <button type="button" className="hotkey-btn">Right Alt · 2×</button>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Cancel current dictation</div>
            <div className="setting-desc">
              Discard audio captured since hold started.
            </div>
          </div>
          <div className="setting-control">
            <button type="button" className="hotkey-btn">Esc</button>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-h">Audio</h2>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Input device</div>
            <div className="setting-desc">Which microphone Voice records from.</div>
          </div>
          <div className="setting-control">
            <select className="select" defaultValue="default">
              <option value="default">Default — Realtek Audio</option>
              <option value="airpods">AirPods Pro</option>
              <option value="shure">Shure MV7</option>
            </select>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Trim silence</div>
            <div className="setting-desc">
              Cut leading and trailing silence before sending audio.
            </div>
          </div>
          <div className="setting-control">
            <Toggle checked={trimSilence} onChange={setTrimSilence} label="Trim silence" />
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Noise suppression</div>
            <div className="setting-desc">Filter background noise before transcription.</div>
          </div>
          <div className="setting-control">
            <Toggle checked={noiseSuppression} onChange={setNoiseSuppression} label="Noise suppression" />
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-h">Models</h2>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Speech-to-text</div>
            <div className="setting-desc">The model that transcribes your audio.</div>
          </div>
          <div className="setting-control">
            <select className="select" defaultValue="nova3">
              <option value="nova3">Deepgram Nova-3 (recommended)</option>
              <option value="gpt4o">OpenAI gpt-4o-transcribe</option>
            </select>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Code generation</div>
            <div className="setting-desc">
              The model that turns your transcript into code.
            </div>
          </div>
          <div className="setting-control">
            <select className="select" defaultValue="sonnet">
              <option value="sonnet">Claude Sonnet 4.6 (recommended)</option>
              <option value="haiku">Claude Haiku 4.5</option>
            </select>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Auto-detect code language</div>
            <div className="setting-desc">
              Let Claude infer the language from your active editor.
            </div>
          </div>
          <div className="setting-control">
            <Toggle checked={autoDetectLang} onChange={setAutoDetectLang} label="Auto-detect language" />
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-h">Privacy</h2>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">History retention</div>
            <div className="setting-desc">
              How long to keep transcriptions on this device.
            </div>
          </div>
          <div className="setting-control">
            <select className="select" defaultValue="forever">
              <option value="forever">Forever</option>
              <option value="90d">90 days</option>
              <option value="30d">30 days</option>
              <option value="off">Off (don't save)</option>
            </select>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Save audio recordings</div>
            <div className="setting-desc">
              Keep original audio alongside the transcript. Useful for debugging.
            </div>
          </div>
          <div className="setting-control">
            <Toggle checked={saveAudio} onChange={setSaveAudio} label="Save audio recordings" />
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-label">Anonymous usage analytics</div>
            <div className="setting-desc">
              Send error reports and usage stats. Never transcript content.
            </div>
          </div>
          <div className="setting-control">
            <Toggle checked={analytics} onChange={setAnalytics} label="Anonymous usage analytics" />
          </div>
        </div>
      </div>
    </section>
  );
}
