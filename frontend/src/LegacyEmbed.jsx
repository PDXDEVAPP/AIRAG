import React from 'react';

export default function LegacyEmbed() {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 8, background: '#fff', borderBottom: '1px solid #eee' }}>
        <strong>Legacy UI (embedded)</strong>
        <span style={{ marginLeft: 12, color: '#666' }}>Runs inside an iframe to avoid globals conflicts.</span>
      </div>
      <iframe
        title="Legacy UI"
        src="/legacy.html"
        style={{ flex: 1, border: 'none', width: '100%' }}
      />
    </div>
  );
}
