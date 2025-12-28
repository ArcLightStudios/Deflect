// src/screens/LevelSelectScreen.jsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import DFLHandler, { TUTORIAL_LEVEL } from '../engine/DFLHandler';

const LevelSelectScreen = ({ onBack, onSelectLevel }) => {
  const [preinstalledLevels, setPreinstalledLevels] = useState([]);
  const [customLevels, setCustomLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState(null);
  
  const fileInputRef = useRef(null);
  const dflHandler = useRef(new DFLHandler()).current;

  // Check if running in Electron
  const isElectron = window.electronAPI?.isElectron;

  // Load levels on mount
  useEffect(() => {
    loadAllLevels();
  }, []);

  const loadAllLevels = async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (isElectron) {
        // Load from Electron file system
        await loadLevelsFromElectron();
      } else {
        // Fallback for browser - just use tutorial
        setPreinstalledLevels([TUTORIAL_LEVEL]);
      }
    } catch (err) {
      console.error('Error loading levels:', err);
      setError('Failed to load levels');
      // Use tutorial as fallback
      setPreinstalledLevels([TUTORIAL_LEVEL]);
    }

    setIsLoading(false);
  };

  const loadLevelsFromElectron = async () => {
    // Load preinstalled levels
    const preinstalledData = await window.electronAPI.getPreinstalledLevels();
    console.log('📦 Received preinstalled data:', preinstalledData.length, 'files');
    
    const parsedPreinstalled = [];

    for (const levelData of preinstalledData) {
      try {
        console.log('🔧 Parsing:', levelData.fileName);
        const level = await dflHandler.parseDFLFromBase64(
          levelData.data,
          levelData.fileName,
          true
        );
        console.log('✅ Successfully parsed:', level.metadata.title);
        parsedPreinstalled.push(level);
      } catch (err) {
        console.error(`❌ Error parsing preinstalled level ${levelData.fileName}:`, err);
      }
    }

    console.log('📊 Total parsed preinstalled levels:', parsedPreinstalled.length);

    // Only use hardcoded tutorial if NO preinstalled levels were found
    // This allows tutorial.dfl to replace the hardcoded version
    if (parsedPreinstalled.length === 0) {
      console.log('⚠️ No preinstalled levels found, using hardcoded tutorial');
      parsedPreinstalled.push(TUTORIAL_LEVEL);
    }

    setPreinstalledLevels(parsedPreinstalled);

    // Load custom levels
    const customData = await window.electronAPI.getCustomLevels();
    const parsedCustom = [];

    for (const levelData of customData) {
      try {
        const level = await dflHandler.parseDFLFromBase64(
          levelData.data,
          levelData.fileName,
          false
        );
        parsedCustom.push(level);
      } catch (err) {
        console.error(`Error parsing custom level ${levelData.fileName}:`, err);
      }
    }

    setCustomLevels(parsedCustom);
  };

  // Import a level
  const handleImportDFL = async (e) => {
    const file = e?.target?.files?.[0];
    
    setIsImporting(true);
    setError(null);

    try {
      let levelData;
      let fileName;
      let base64Data;

      if (isElectron && !file) {
        // Use Electron's file dialog
        const result = await window.electronAPI.openLevelDialog();
        if (!result) {
          setIsImporting(false);
          return;
        }
        fileName = result.fileName;
        base64Data = result.data;
        levelData = await dflHandler.parseDFLFromBase64(base64Data, fileName, false);
      } else if (file) {
        // Use browser file input
        fileName = file.name;
        levelData = await dflHandler.parseDFLFromFile(file);
        
        // Convert to base64 for saving (if in Electron)
        if (isElectron) {
          base64Data = await dflHandler.fileToBase64(file);
        }
      } else {
        setIsImporting(false);
        return;
      }

      // Check for duplicates
      const existingIndex = customLevels.findIndex(
        l => l.metadata.title === levelData.metadata.title &&
             l.metadata.artist === levelData.metadata.artist
      );

      if (existingIndex !== -1) {
        const confirmReplace = window.confirm(
          `"${levelData.metadata.title}" already exists. Replace it?`
        );
        if (!confirmReplace) {
          setIsImporting(false);
          return;
        }
        
        // Clean up old level
        dflHandler.cleanupLevel(customLevels[existingIndex]);
        
        // Remove old level
        const newCustom = [...customLevels];
        newCustom.splice(existingIndex, 1);
        setCustomLevels(newCustom);

        // Delete old file if in Electron
        if (isElectron) {
          await window.electronAPI.deleteCustomLevel(customLevels[existingIndex].fileName);
        }
      }

      // Save to custom folder if in Electron
      if (isElectron && base64Data) {
        const saveResult = await window.electronAPI.saveCustomLevel(fileName, base64Data);
        if (!saveResult.success) {
          throw new Error(saveResult.error || 'Failed to save level');
        }
      }

      // Add to custom levels
      setCustomLevels(prev => [...prev, levelData]);
      setSelectedLevel(levelData);

    } catch (err) {
      console.error('Import failed:', err);
      setError(`Import failed: ${err.message}`);
    }

    setIsImporting(false);
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Delete a custom level
  const handleDeleteLevel = async (level) => {
    if (level.isPreinstalled) return;

    const confirmDelete = window.confirm(
      `Delete "${level.metadata.title}"?`
    );

    if (!confirmDelete) return;

    try {
      // Delete from file system if in Electron
      if (isElectron) {
        const result = await window.electronAPI.deleteCustomLevel(level.fileName);
        if (!result.success) {
          throw new Error(result.error || 'Failed to delete');
        }
      }

      // Clean up blob URLs
      dflHandler.cleanupLevel(level);

      // Remove from state
      setCustomLevels(prev => prev.filter(l => l.id !== level.id));
      
      if (selectedLevel?.id === level.id) {
        setSelectedLevel(null);
      }
    } catch (err) {
      console.error('Delete failed:', err);
      setError(`Delete failed: ${err.message}`);
    }
  };

  const handlePlayLevel = () => {
    if (selectedLevel) {
      onSelectLevel(selectedLevel);
    }
  };

  // Open native file dialog (Electron only)
  const handleImportClick = () => {
    if (isElectron) {
      handleImportDFL();
    } else {
      fileInputRef.current?.click();
    }
  };

  if (isLoading) {
    return (
      <div style={{
        flex: 1,
        background: '#f5f5f5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '20px'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid #000',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
        <div style={{ fontSize: '18px', fontWeight: 'bold' }}>
          Loading levels...
        </div>
      </div>
    );
  }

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
        }}>SELECT LEVEL</h1>
        
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {error && (
            <span style={{ 
              color: '#ff4444', 
              fontSize: '14px',
              padding: '8px 15px',
              background: 'rgba(255,68,68,0.1)',
              borderRadius: '4px'
            }}>
              ⚠️ {error}
            </span>
          )}
          
          {/* Hidden file input for browser */}
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleImportDFL}
            style={{ display: 'none' }}
            accept=".dfl,.zip"
          />
          
          <button
            onClick={handleImportClick}
            disabled={isImporting}
            style={{
              padding: '14px 28px',
              fontSize: '14px',
              fontWeight: 'bold',
              letterSpacing: '1px',
              background: isImporting ? '#666' : '#4a9eff',
              color: '#fff',
              border: 'none',
              cursor: isImporting ? 'wait' : 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {isImporting ? '⏳ IMPORTING...' : '📂 IMPORT .DFL'}
          </button>
          
          <button
            onClick={loadAllLevels}
            style={{
              padding: '14px 28px',
              fontSize: '14px',
              fontWeight: 'bold',
              letterSpacing: '1px',
              background: '#28a745',
              color: '#fff',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            🔄 REFRESH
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
      <div style={{
        flex: 1,
        display: 'flex',
        overflow: 'hidden'
      }}>
        {/* Level List */}
        <div style={{
          width: '380px',
          borderRight: '3px solid #000',
          overflow: 'auto',
          background: '#fff'
        }}>
          {/* Preinstalled Levels */}
          <div style={{ padding: '20px' }}>
            <h2 style={{
              fontSize: '14px',
              fontWeight: 'bold',
              marginBottom: '15px',
              color: '#666',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ color: '#ffd700' }}>⭐</span>
              Preinstalled ({preinstalledLevels.length})
            </h2>
            
            {preinstalledLevels.map((level) => (
              <LevelCard
                key={level.id}
                level={level}
                isSelected={selectedLevel?.id === level.id}
                onClick={() => setSelectedLevel(level)}
              />
            ))}
          </div>

          {/* Custom Levels */}
          <div style={{ padding: '20px', borderTop: '2px solid #eee' }}>
            <h2 style={{
              fontSize: '14px',
              fontWeight: 'bold',
              marginBottom: '15px',
              color: '#666',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>📦</span>
              Custom Levels ({customLevels.length})
            </h2>
            
            {customLevels.length > 0 ? (
              customLevels.map((level) => (
                <LevelCard
                  key={level.id}
                  level={level}
                  isSelected={selectedLevel?.id === level.id}
                  onClick={() => setSelectedLevel(level)}
                  onDelete={() => handleDeleteLevel(level)}
                />
              ))
            ) : (
              <div style={{
                padding: '30px',
                textAlign: 'center',
                border: '2px dashed #ddd',
                borderRadius: '8px',
                color: '#999'
              }}>
                <div style={{ fontSize: '32px', marginBottom: '10px' }}>📂</div>
                <p style={{ margin: 0, fontSize: '14px' }}>
                  No custom levels yet
                </p>
                <p style={{ margin: '5px 0 0 0', fontSize: '12px', opacity: 0.7 }}>
                  Import a .dfl file to get started!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Level Details */}
        <div style={{
          flex: 1,
          padding: '40px',
          overflow: 'auto',
          background: '#fafafa'
        }}>
          {selectedLevel ? (
            <LevelDetails 
              level={selectedLevel} 
              onPlay={handlePlayLevel}
              onDelete={() => handleDeleteLevel(selectedLevel)}
            />
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: '#999'
            }}>
              <div style={{ fontSize: '80px', marginBottom: '20px', opacity: 0.5 }}>🎮</div>
              <p style={{ fontSize: '20px', fontWeight: 'bold' }}>Select a level to view details</p>
              <p style={{ fontSize: '14px', opacity: 0.7, marginTop: '10px' }}>
                Choose from preinstalled levels or import your own!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Level Card Component
const LevelCard = ({ level, isSelected, onClick, onDelete }) => {
  return (
    <div
      onClick={onClick}
      style={{
        padding: '16px',
        marginBottom: '10px',
        background: isSelected ? '#000' : '#fff',
        color: isSelected ? '#fff' : '#000',
        border: '2px solid #000',
        cursor: 'pointer',
        transition: 'all 0.15s',
        borderRadius: '4px',
        position: 'relative'
      }}
    >
      <div style={{
        fontSize: '18px',
        fontWeight: 'bold',
        marginBottom: '4px',
        paddingRight: onDelete ? '30px' : '0'
      }}>
        {level.metadata.title}
      </div>
      <div style={{
        fontSize: '14px',
        opacity: 0.7,
        marginBottom: '10px'
      }}>
        {level.metadata.artist}
      </div>
      <div style={{
        display: 'flex',
        gap: '8px',
        fontSize: '11px',
        flexWrap: 'wrap'
      }}>
        <span style={{
          padding: '3px 10px',
          background: isSelected ? '#333' : '#f0f0f0',
          borderRadius: '3px'
        }}>
          {level.metadata.difficulty || 'Normal'}
        </span>
        <span style={{
          padding: '3px 10px',
          background: isSelected ? '#333' : '#f0f0f0',
          borderRadius: '3px'
        }}>
          {level.notes?.length || 0} notes
        </span>
        {level.isPreinstalled && (
          <span style={{
            padding: '3px 10px',
            background: '#ffd700',
            color: '#000',
            borderRadius: '3px'
          }}>
            ⭐
          </span>
        )}
        {level.audioFile && (
          <span style={{
            padding: '3px 10px',
            background: '#4a9eff',
            color: '#fff',
            borderRadius: '3px'
          }}>
            🎵
          </span>
        )}
      </div>
      
      {onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            fontSize: '18px',
            opacity: 0.4,
            padding: '4px',
            lineHeight: 1
          }}
          title="Delete level"
        >
          ✕
        </button>
      )}
    </div>
  );
};

// Level Details Component
const LevelDetails = ({ level, onPlay, onDelete }) => {
  return (
    <div>
      {/* Preview Box */}
      <div style={{
        background: level.colors?.background || '#f5f5f5',
        height: '280px',
        borderRadius: '8px',
        marginBottom: '30px',
        position: 'relative',
        overflow: 'hidden',
        border: '3px solid #000'
      }}>
        {level.coverImage ? (
          <img
            src={level.coverImage}
            alt="Cover"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
        ) : level.videoFile ? (
          <video
            src={level.videoFile}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
            muted
            loop
            autoPlay
          />
        ) : (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}>
            {/* Mini player preview */}
            <div style={{
              width: '50px',
              height: '50px',
              background: level.colors?.player || '#000',
              borderRadius: '50%',
              position: 'relative'
            }}>
              {['up', 'down', 'left', 'right'].map(dir => {
                const shieldKey = `shield${dir.charAt(0).toUpperCase() + dir.slice(1)}`;
                const style = {
                  position: 'absolute',
                  background: level.colors?.[shieldKey] || '#000',
                  borderRadius: '4px'
                };
                
                if (dir === 'up') Object.assign(style, { bottom: '100%', left: '50%', transform: 'translateX(-50%)', width: '40px', height: '15px', marginBottom: '5px' });
                if (dir === 'down') Object.assign(style, { top: '100%', left: '50%', transform: 'translateX(-50%)', width: '40px', height: '15px', marginTop: '5px' });
                if (dir === 'left') Object.assign(style, { right: '100%', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '40px', marginRight: '5px' });
                if (dir === 'right') Object.assign(style, { left: '100%', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '40px', marginLeft: '5px' });
                
                return <div key={dir} style={style} />;
              })}
            </div>
          </div>
        )}
      </div>

      <h2 style={{
        fontSize: '36px',
        fontWeight: 900,
        marginBottom: '8px',
        color: '#000'
      }}>
        {level.metadata.title}
      </h2>

      <div style={{
        fontSize: '18px',
        color: '#666',
        marginBottom: '25px'
      }}>
        by {level.metadata.artist}
      </div>

      {/* Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '15px',
        marginBottom: '25px'
      }}>
        {[
          { label: 'Difficulty', value: level.metadata.difficulty || 'Normal' },
          { label: 'Notes', value: level.notes?.length || 0 },
          { label: 'Creator', value: level.metadata.creator || 'Unknown' }
        ].map(stat => (
          <div key={stat.label} style={{
            padding: '18px',
            background: '#fff',
            border: '2px solid #000',
            borderRadius: '4px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '12px', color: '#666', letterSpacing: '1px', marginBottom: '5px' }}>
              {stat.label.toUpperCase()}
            </div>
            <div style={{ fontSize: '24px', fontWeight: 'bold' }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tags */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '25px', flexWrap: 'wrap' }}>
        {level.isPreinstalled && (
          <span style={{
            padding: '10px 18px',
            background: '#ffd700',
            color: '#000',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: 'bold'
          }}>
            ⭐ PREINSTALLED
          </span>
        )}
        {level.audioFile && (
          <span style={{
            padding: '10px 18px',
            background: '#4a9eff',
            color: '#fff',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: 'bold'
          }}>
            🎵 HAS AUDIO
          </span>
        )}
        {level.videoFile && (
          <span style={{
            padding: '10px 18px',
            background: '#9b59b6',
            color: '#fff',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: 'bold'
          }}>
            🎬 HAS VIDEO
          </span>
        )}
        {!level.audioFile && (
          <span style={{
            padding: '10px 18px',
            background: '#ff9800',
            color: '#fff',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: 'bold'
          }}>
            🔇 NO AUDIO
          </span>
        )}
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: '30px' }}>
        <button
          onClick={onPlay}
          style={{
            padding: '20px 60px',
            fontSize: '22px',
            fontWeight: 900,
            letterSpacing: '3px',
            background: '#00ff00',
            color: '#000',
            border: 'none',
            cursor: 'pointer',
            transition: 'transform 0.1s'
          }}
        >
          ▶ PLAY
        </button>
        
        {!level.isPreinstalled && (
          <button
            onClick={onDelete}
            style={{
              padding: '20px 30px',
              fontSize: '16px',
              fontWeight: 'bold',
              background: '#ff4444',
              color: '#fff',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            🗑️ DELETE
          </button>
        )}
      </div>

      {/* Color Palette */}
      {level.colors && (
        <div>
          <h3 style={{
            fontSize: '14px',
            fontWeight: 'bold',
            marginBottom: '12px',
            color: '#666',
            letterSpacing: '1px'
          }}>
            COLOR PALETTE
          </h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {Object.entries(level.colors).map(([key, color]) => (
              <div key={key} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                background: '#fff',
                borderRadius: '4px',
                border: '1px solid #ddd'
              }}>
                <div style={{
                  width: '22px',
                  height: '22px',
                  background: color,
                  border: '1px solid #000',
                  borderRadius: '3px'
                }} />
                <span style={{ fontSize: '11px', color: '#666' }}>
                  {key}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LevelSelectScreen;