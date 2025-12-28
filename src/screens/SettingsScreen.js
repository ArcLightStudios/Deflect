import React, { useState, useEffect, useRef } from 'react';

const SettingsScreen = ({ onBack, settings, onSettingsChange }) => {
  // Default settings
  const defaultSettings = {
    // Audio
    masterVolume: 80,
    musicVolume: 100,
    sfxVolume: 100,
    
    // Gameplay
    noteSpeed: 100,
    timingOffset: 0,
    showHitFeedback: true,
    screenShake: true,
    particles: true,
    
    // Display
    fullscreen: false,
    showFPS: false,
    backgroundDim: 30,
    
    // Controls
    keybinds: {
      up: ['ArrowUp', 'KeyW'],
      down: ['ArrowDown', 'KeyS'],
      left: ['ArrowLeft', 'KeyA'],
      right: ['ArrowRight', 'KeyD'],
      pause: ['Escape']
    }
  };

  const [currentSettings, setCurrentSettings] = useState(() => {
    // Load from localStorage or use defaults
    const saved = localStorage.getItem('deflect-settings');
    if (saved) {
      try {
        return { ...defaultSettings, ...JSON.parse(saved) };
      } catch {
        return defaultSettings;
      }
    }
    return defaultSettings;
  });

  const [activeTab, setActiveTab] = useState('audio');
  const [rebindingKey, setRebindingKey] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Save settings whenever they change
  useEffect(() => {
    localStorage.setItem('deflect-settings', JSON.stringify(currentSettings));
    if (onSettingsChange) {
      onSettingsChange(currentSettings);
    }
  }, [currentSettings, onSettingsChange]);

  // Handle keybind rebinding
  useEffect(() => {
    if (!rebindingKey) return;

    const handleKeyDown = (e) => {
      e.preventDefault();
      
      // Don't allow certain keys
      if (['Tab', 'CapsLock', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
        return;
      }

      const keyCode = e.code;
      
      setCurrentSettings(prev => ({
        ...prev,
        keybinds: {
          ...prev.keybinds,
          [rebindingKey.action]: rebindingKey.index === 0 
            ? [keyCode, prev.keybinds[rebindingKey.action][1]]
            : [prev.keybinds[rebindingKey.action][0], keyCode]
        }
      }));
      
      setRebindingKey(null);
      setHasChanges(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rebindingKey]);

  const updateSetting = (key, value) => {
    setCurrentSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const resetToDefaults = () => {
    if (window.confirm('Reset all settings to defaults?')) {
      setCurrentSettings(defaultSettings);
      setHasChanges(true);
    }
  };

  const formatKeyName = (code) => {
    if (!code) return '---';
    return code
      .replace('Key', '')
      .replace('Arrow', '↑↓←→'.includes(code.replace('Arrow', '')) ? '' : '')
      .replace('ArrowUp', '↑')
      .replace('ArrowDown', '↓')
      .replace('ArrowLeft', '←')
      .replace('ArrowRight', '→')
      .replace('Space', 'SPACE')
      .replace('Escape', 'ESC')
      .replace('Enter', 'ENTER')
      .replace('Backspace', 'BACK')
      .replace('ShiftLeft', 'L-SHIFT')
      .replace('ShiftRight', 'R-SHIFT');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      updateSetting('fullscreen', true);
    } else {
      document.exitFullscreen();
      updateSetting('fullscreen', false);
    }
  };

  const tabs = [
    { id: 'audio', label: '🔊 AUDIO', icon: '🔊' },
    { id: 'gameplay', label: '🎮 GAMEPLAY', icon: '🎮' },
    { id: 'display', label: '🖥️ DISPLAY', icon: '🖥️' },
    { id: 'controls', label: '⌨️ CONTROLS', icon: '⌨️' }
  ];

  return (
    <div style={{
      flex: 1,
      background: '#f5f5f5',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      {/* Header */}
      <div style={{
        padding: '25px 30px',
        background: '#fff',
        borderBottom: '3px solid #000',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{
          fontSize: '42px',
          fontWeight: 900,
          letterSpacing: '3px',
          margin: 0,
          color: '#000'
        }}>SETTINGS</h1>
        
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {hasChanges && (
            <span style={{
              fontSize: '14px',
              color: '#4a9eff',
              padding: '8px 15px',
              background: 'rgba(74, 158, 255, 0.1)',
              borderRadius: '4px'
            }}>
              ✓ Auto-saved
            </span>
          )}
          <button
            onClick={resetToDefaults}
            style={{
              padding: '14px 28px',
              fontSize: '14px',
              fontWeight: 'bold',
              letterSpacing: '1px',
              background: '#ff6b6b',
              color: '#fff',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            RESET ALL
          </button>
          <button 
            onClick={onBack}
            style={{
              padding: '14px 28px',
              fontSize: '14px',
              fontWeight: 'bold',
              letterSpacing: '1px',
              background: '#000',
              color: '#fff',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            ← BACK
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Sidebar Tabs */}
        <div style={{
          width: '220px',
          background: '#fff',
          borderRight: '3px solid #000',
          padding: '20px 0'
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                width: '100%',
                padding: '18px 25px',
                fontSize: '14px',
                fontWeight: 'bold',
                letterSpacing: '1px',
                background: activeTab === tab.id ? '#000' : 'transparent',
                color: activeTab === tab.id ? '#fff' : '#000',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s',
                borderLeft: activeTab === tab.id ? '4px solid #4a9eff' : '4px solid transparent'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Settings Panel */}
        <div style={{
          flex: 1,
          padding: '40px',
          overflow: 'auto'
        }}>
          {/* Audio Settings */}
          {activeTab === 'audio' && (
            <div>
              <h2 style={sectionTitleStyle}>Volume</h2>
              
              <SettingSlider
                label="Master Volume"
                value={currentSettings.masterVolume}
                onChange={(v) => updateSetting('masterVolume', v)}
                min={0}
                max={100}
                suffix="%"
              />
              
              <SettingSlider
                label="Music Volume"
                value={currentSettings.musicVolume}
                onChange={(v) => updateSetting('musicVolume', v)}
                min={0}
                max={100}
                suffix="%"
              />
              
              <SettingSlider
                label="Sound Effects"
                value={currentSettings.sfxVolume}
                onChange={(v) => updateSetting('sfxVolume', v)}
                min={0}
                max={100}
                suffix="%"
              />

              <div style={infoBoxStyle}>
                💡 Tip: Music volume is relative to master volume
              </div>
            </div>
          )}

          {/* Gameplay Settings */}
          {activeTab === 'gameplay' && (
            <div>
              <h2 style={sectionTitleStyle}>Timing</h2>
              
              <SettingSlider
                label="Note Speed"
                description="How fast notes approach the center"
                value={currentSettings.noteSpeed}
                onChange={(v) => updateSetting('noteSpeed', v)}
                min={50}
                max={200}
                suffix="%"
              />
              
              <SettingSlider
                label="Timing Offset"
                description="Adjust if notes feel early/late (-100ms to +100ms)"
                value={currentSettings.timingOffset}
                onChange={(v) => updateSetting('timingOffset', v)}
                min={-100}
                max={100}
                suffix="ms"
              />

              <h2 style={{ ...sectionTitleStyle, marginTop: '40px' }}>Visual Effects</h2>
              
              <SettingToggle
                label="Hit Feedback"
                description="Show PERFECT/GOOD/MISS text"
                value={currentSettings.showHitFeedback}
                onChange={(v) => updateSetting('showHitFeedback', v)}
              />
              
              <SettingToggle
                label="Screen Shake"
                description="Shake screen on miss"
                value={currentSettings.screenShake}
                onChange={(v) => updateSetting('screenShake', v)}
              />
              
              <SettingToggle
                label="Particles"
                description="Explosion effects when blocking"
                value={currentSettings.particles}
                onChange={(v) => updateSetting('particles', v)}
              />

              <div style={infoBoxStyle}>
                💡 Disable effects for better performance on slower devices
              </div>
            </div>
          )}

          {/* Display Settings */}
          {activeTab === 'display' && (
            <div>
              <h2 style={sectionTitleStyle}>Screen</h2>
              
              <SettingToggle
                label="Fullscreen"
                description="Play in fullscreen mode"
                value={currentSettings.fullscreen}
                onChange={toggleFullscreen}
              />
              
              <SettingToggle
                label="Show FPS"
                description="Display frames per second counter"
                value={currentSettings.showFPS}
                onChange={(v) => updateSetting('showFPS', v)}
              />

              <h2 style={{ ...sectionTitleStyle, marginTop: '40px' }}>Background</h2>
              
              <SettingSlider
                label="Background Dim"
                description="Darken background videos during gameplay"
                value={currentSettings.backgroundDim}
                onChange={(v) => updateSetting('backgroundDim', v)}
                min={0}
                max={100}
                suffix="%"
              />

              <div style={infoBoxStyle}>
                💡 Higher dim makes notes easier to see
              </div>
            </div>
          )}

          {/* Controls Settings */}
          {activeTab === 'controls' && (
            <div>
              <h2 style={sectionTitleStyle}>Keybinds</h2>
              <p style={{ color: '#666', marginBottom: '25px', fontSize: '14px' }}>
                Click on a key to rebind it. Each direction can have 2 keys.
              </p>
              
              {['up', 'down', 'left', 'right', 'pause'].map(action => (
                <div key={action} style={keybindRowStyle}>
                  <div style={{ width: '120px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    {action === 'up' && '↑ Up'}
                    {action === 'down' && '↓ Down'}
                    {action === 'left' && '← Left'}
                    {action === 'right' && '→ Right'}
                    {action === 'pause' && '⏸ Pause'}
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {[0, 1].map(index => (
                      <button
                        key={index}
                        onClick={() => setRebindingKey({ action, index })}
                        style={{
                          ...keybindButtonStyle,
                          background: rebindingKey?.action === action && rebindingKey?.index === index
                            ? '#4a9eff'
                            : '#000',
                          animation: rebindingKey?.action === action && rebindingKey?.index === index
                            ? 'pulse 1s infinite'
                            : 'none'
                        }}
                      >
                        {rebindingKey?.action === action && rebindingKey?.index === index
                          ? 'PRESS KEY...'
                          : formatKeyName(currentSettings.keybinds[action]?.[index])}
                      </button>
                    ))}
                    {action !== 'pause' && (
                      <button
                        onClick={() => {
                          setCurrentSettings(prev => ({
                            ...prev,
                            keybinds: {
                              ...prev.keybinds,
                              [action]: [prev.keybinds[action][0], null]
                            }
                          }));
                        }}
                        style={{
                          padding: '8px 12px',
                          background: 'transparent',
                          border: '1px solid #ddd',
                          cursor: 'pointer',
                          fontSize: '12px',
                          color: '#999'
                        }}
                        title="Clear secondary key"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div style={{ marginTop: '30px' }}>
                <button
                  onClick={() => {
                    setCurrentSettings(prev => ({
                      ...prev,
                      keybinds: defaultSettings.keybinds
                    }));
                  }}
                  style={{
                    padding: '12px 25px',
                    background: '#666',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 'bold'
                  }}
                >
                  RESET TO DEFAULT KEYS
                </button>
              </div>

              <div style={infoBoxStyle}>
                💡 Default: Arrow keys + WASD for movement, ESC for pause
              </div>

              <style>{`
                @keyframes pulse {
                  0%, 100% { opacity: 1; }
                  50% { opacity: 0.6; }
                }
              `}</style>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Slider Component
const SettingSlider = ({ label, description, value, onChange, min, max, suffix = '' }) => {
  const percentage = ((value - min) / (max - min)) * 100;
  
  return (
    <div style={settingRowStyle}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{label}</div>
        {description && (
          <div style={{ fontSize: '12px', color: '#888' }}>{description}</div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        <div style={{
          width: '200px',
          height: '8px',
          background: '#e0e0e0',
          borderRadius: '4px',
          position: 'relative',
          cursor: 'pointer'
        }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const newValue = Math.round((x / rect.width) * (max - min) + min);
            onChange(Math.max(min, Math.min(max, newValue)));
          }}
        >
          <div style={{
            position: 'absolute',
            left: 0,
            top: 0,
            height: '100%',
            width: `${percentage}%`,
            background: '#000',
            borderRadius: '4px',
            transition: 'width 0.1s'
          }} />
          <input
            type="range"
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              opacity: 0,
              cursor: 'pointer'
            }}
          />
        </div>
        <div style={{
          width: '60px',
          textAlign: 'right',
          fontWeight: 'bold',
          fontVariantNumeric: 'tabular-nums'
        }}>
          {value}{suffix}
        </div>
      </div>
    </div>
  );
};

// Toggle Component
const SettingToggle = ({ label, description, value, onChange }) => {
  return (
    <div 
      style={{ ...settingRowStyle, cursor: 'pointer' }}
      onClick={() => onChange(!value)}
    >
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{label}</div>
        {description && (
          <div style={{ fontSize: '12px', color: '#888' }}>{description}</div>
        )}
      </div>
      <div style={{
        width: '60px',
        height: '32px',
        background: value ? '#00cc00' : '#ccc',
        borderRadius: '16px',
        position: 'relative',
        transition: 'background 0.2s',
        cursor: 'pointer'
      }}>
        <div style={{
          position: 'absolute',
          top: '4px',
          left: value ? '32px' : '4px',
          width: '24px',
          height: '24px',
          background: '#fff',
          borderRadius: '50%',
          transition: 'left 0.2s',
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
        }} />
      </div>
    </div>
  );
};

// Styles
const sectionTitleStyle = {
  fontSize: '18px',
  fontWeight: 'bold',
  letterSpacing: '2px',
  marginBottom: '25px',
  paddingBottom: '10px',
  borderBottom: '2px solid #eee',
  color: '#333'
};

const settingRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '18px 20px',
  background: '#fff',
  marginBottom: '10px',
  borderRadius: '8px',
  border: '2px solid #eee'
};

const keybindRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '15px 20px',
  background: '#fff',
  marginBottom: '10px',
  borderRadius: '8px',
  border: '2px solid #eee'
};

const keybindButtonStyle = {
  padding: '10px 20px',
  minWidth: '100px',
  fontSize: '14px',
  fontWeight: 'bold',
  background: '#000',
  color: '#fff',
  border: 'none',
  cursor: 'pointer',
  letterSpacing: '1px'
};

const infoBoxStyle = {
  marginTop: '30px',
  padding: '15px 20px',
  background: 'rgba(74, 158, 255, 0.1)',
  borderRadius: '8px',
  fontSize: '14px',
  color: '#4a9eff',
  border: '1px solid rgba(74, 158, 255, 0.2)'
};

export default SettingsScreen;