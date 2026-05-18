// Account — profile, API keys, and monthly usage.

export default function Account() {
  return (
    <section className="page">
      <header className="page-header">
        <h1 className="page-title">Account</h1>
        <p className="page-subhead">Your profile and API connections.</p>
      </header>

      <div className="profile-card">
        <div className="avatar">A</div>
        <div className="profile-info">
          <div className="profile-name">Antonio Milane</div>
          <div className="profile-email">antonio.milane.personal@gmail.com</div>
        </div>
        <button type="button" className="btn-secondary">Sign out</button>
      </div>

      <div className="settings-section">
        <h2 className="section-h">API keys</h2>
        <p className="section-desc">
          Voice connects directly to these providers. Keys stay on this device.
        </p>
        <div className="key-row">
          <div className="key-info">
            <div className="key-name">
              <span className="key-dot" />
              Deepgram
            </div>
            <div className="key-desc">Speech-to-text · Nova-3 model</div>
          </div>
          <div className="key-value">sk-d••••••••a7c2</div>
          <button type="button" className="btn-secondary">Update</button>
        </div>
        <div className="key-row">
          <div className="key-info">
            <div className="key-name">
              <span className="key-dot" />
              Anthropic
            </div>
            <div className="key-desc">Code generation · Claude Sonnet 4.6</div>
          </div>
          <div className="key-value">sk-ant-••••••e8f3</div>
          <button type="button" className="btn-secondary">Update</button>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-h">Usage this month</h2>
        <div className="usage-grid">
          <div className="usage-card">
            <div className="usage-label">Minutes transcribed</div>
            <div className="usage-value">421</div>
            <div className="usage-meta">Deepgram · ~$1.81</div>
          </div>
          <div className="usage-card">
            <div className="usage-label">Words inserted</div>
            <div className="usage-value">47,328</div>
            <div className="usage-meta">≈ 13 hours saved</div>
          </div>
          <div className="usage-card">
            <div className="usage-label">Code transcriptions</div>
            <div className="usage-value">312</div>
            <div className="usage-meta">Claude · ~$2.40</div>
          </div>
        </div>
      </div>
    </section>
  );
}
