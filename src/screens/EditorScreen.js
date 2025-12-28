// screens/EditorScreen.js
import React, { useState, useRef, useEffect, useCallback } from 'react';
import JSZip from 'jszip';

const EditorScreen = ({ onBack }) => {
  const [levelData, setLevelData] = useState({
    metadata: { title: "Untitled Level", artist: "Unknown", creator: "", difficulty: "Normal", bpm: 120, offset: 0 },
    colors: { player: '#000000', shieldUp: '#00ff00', shieldDown: '#ff6600', shieldLeft: '#ff00ff', shieldRight: '#00ffff', background: '#1a1a2e', projectile: '#ffffff' },
    audioFile: null, audioFileName: "", audioBlob: null, backgroundVideo: null, backgroundVideoName: "", videoBlob: null, notes: []
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [selectedDirection, setSelectedDirection] = useState('up');
  const [randomizeDirection, setRandomizeDirection] = useState(true);
  const [activeTab, setActiveTab] = useState('metadata');
  const [waveformData, setWaveformData] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [hoveredTime, setHoveredTime] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  
  const audioRef = useRef(null);
  const fileInputAudioRef = useRef(null);
  const fileInputVideoRef = useRef(null);
  const fileInputImportRef = useRef(null);
  const canvasRef = useRef(null);
  const timelineContainerRef = useRef(null);
  const animationFrameRef = useRef(null);

  const directionColors = { up: '#00ff00', down: '#ff6600', left: '#ff00ff', right: '#00ffff' };

  const getRandomDirection = () => ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)];

  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor((ms % 1000) / 10);
    return `${minutes}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
  };

  const generateWaveform = async (audioUrl) => {
    try {
      const response = await fetch(audioUrl);
      const arrayBuffer = await response.arrayBuffer();
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      setDuration(audioBuffer.duration * 1000);
      const channelData = audioBuffer.getChannelData(0);
      const samples = 2000;
      const blockSize = Math.floor(channelData.length / samples);
      const peaks = [];
      for (let i = 0; i < samples; i++) {
        const start = blockSize * i;
        let max = 0, min = 0;
        for (let j = 0; j < blockSize; j++) {
          const value = channelData[start + j];
          if (value > max) max = value;
          if (value < min) min = value;
        }
        peaks.push({ max, min });
      }
      setWaveformData(peaks);
      audioContext.close();
    } catch (error) {
      console.error('Error generating waveform:', error);
    }
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      const arrayBuffer = await file.arrayBuffer();
      setLevelData(prev => ({ 
        ...prev, 
        audioFile: url, 
        audioFileName: file.name, 
        audioBlob: new Blob([arrayBuffer], { type: file.type }) 
      }));
      generateWaveform(url);
      setTimeout(() => setActiveTab('beatmap'), 100);
    }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      const arrayBuffer = await file.arrayBuffer();
      setLevelData(prev => ({ 
        ...prev, 
        backgroundVideo: url, 
        backgroundVideoName: file.name, 
        videoBlob: new Blob([arrayBuffer], { type: file.type }) 
      }));
    }
  };

  const seekBy = useCallback((deltaMs) => {
    if (audioRef.current && duration > 0) {
      const newTime = Math.max(0, Math.min(duration, currentTime + deltaMs));
      audioRef.current.currentTime = newTime / 1000;
      setCurrentTime(newTime);
    }
  }, [currentTime, duration]);

  const addBeatAtTime = useCallback((time) => {
    const direction = randomizeDirection ? getRandomDirection() : selectedDirection;
    const newNote = { time: Math.round(time), direction };
    setLevelData(prev => ({ 
      ...prev, 
      notes: [...prev.notes, newNote].sort((a, b) => a.time - b.time) 
    }));
  }, [randomizeDirection, selectedDirection]);

  const handleMarkBeat = useCallback(() => { 
    if (audioRef.current) addBeatAtTime(currentTime); 
  }, [addBeatAtTime, currentTime]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          if (levelData.audioFile) {
            setIsPlaying(prev => !prev);
          }
          break;
        case 'b':
          e.preventDefault();
          if (levelData.audioFile) {
            handleMarkBeat();
          }
          break;
        case 'arrowleft':
          e.preventDefault();
          seekBy(e.shiftKey ? -5000 : -1000);
          break;
        case 'arrowright':
          e.preventDefault();
          seekBy(e.shiftKey ? 5000 : 1000);
          break;
        case '1':
          e.preventDefault();
          setSelectedDirection('up');
          setRandomizeDirection(false);
          break;
        case '2':
          e.preventDefault();
          setSelectedDirection('right');
          setRandomizeDirection(false);
          break;
        case '3':
          e.preventDefault();
          setSelectedDirection('down');
          setRandomizeDirection(false);
          break;
        case '4':
          e.preventDefault();
          setSelectedDirection('left');
          setRandomizeDirection(false);
          break;
        case 'r':
          e.preventDefault();
          setRandomizeDirection(prev => !prev);
          break;
        case '?':
          e.preventDefault();
          setShowHelp(prev => !prev);
          break;
        case 'escape':
          setShowHelp(false);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [levelData.audioFile, handleMarkBeat, seekBy]);

  // Audio playback sync
  useEffect(() => {
    const updateTime = () => {
      if (audioRef.current && isPlaying && !isDraggingPlayhead) {
        setCurrentTime(audioRef.current.currentTime * 1000);
        animationFrameRef.current = requestAnimationFrame(updateTime);
      }
    };
    if (isPlaying) {
      audioRef.current?.play();
      animationFrameRef.current = requestAnimationFrame(updateTime);
    } else {
      audioRef.current?.pause();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
    return () => { 
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current); 
    };
  }, [isPlaying, isDraggingPlayhead]);

  // Canvas rendering
  useEffect(() => {
    if (!canvasRef.current || waveformData.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const centerY = height / 2;
    
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, width, height);
    
    ctx.strokeStyle = '#1a1a2a';
    ctx.lineWidth = 1;
    for (let time = 0; time < duration; time += 1000) {
      const x = (time / duration) * width * zoom;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
      ctx.fillStyle = '#444';
      ctx.font = '10px monospace';
      ctx.fillText(formatTime(time), x + 2, 12);
    }
    
    const barWidth = (width * zoom) / waveformData.length;
    waveformData.forEach((peak, i) => {
      const x = i * barWidth;
      const maxHeight = peak.max * centerY * 0.85;
      const minHeight = Math.abs(peak.min) * centerY * 0.85;
      const gradient = ctx.createLinearGradient(x, centerY - maxHeight, x, centerY + minHeight);
      gradient.addColorStop(0, '#4a9eff');
      gradient.addColorStop(0.5, '#2a5a9f');
      gradient.addColorStop(1, '#4a9eff');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, centerY - maxHeight, Math.max(1, barWidth - 0.5), maxHeight + minHeight);
    });
    
    levelData.notes.forEach((note) => {
      const x = (note.time / duration) * width * zoom;
      const color = directionColors[note.direction];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, 5);
      ctx.lineTo(x + 8, 15);
      ctx.lineTo(x, 25);
      ctx.lineTo(x - 8, 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(note.direction[0].toUpperCase(), x, 18);
    });
    
    if (hoveredTime !== null && !isDraggingPlayhead) {
      const x = (hoveredTime / duration) * width * zoom;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    const playheadX = (currentTime / duration) * width * zoom;
    ctx.strokeStyle = isDraggingPlayhead ? '#ffff00' : '#ff3333';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, height);
    ctx.stroke();
    
    ctx.fillStyle = isDraggingPlayhead ? '#ffff00' : '#ff3333';
    ctx.beginPath();
    ctx.arc(playheadX, height / 2, 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(playheadX - 10, 0);
    ctx.lineTo(playheadX + 10, 0);
    ctx.lineTo(playheadX, 15);
    ctx.closePath();
    ctx.fill();
  }, [waveformData, levelData.notes, currentTime, duration, zoom, hoveredTime, isDraggingPlayhead]);

  // Auto-scroll timeline
  useEffect(() => {
    if (timelineContainerRef.current && isPlaying && duration > 0 && !isDraggingPlayhead) {
      const container = timelineContainerRef.current;
      const playheadPosition = (currentTime / duration) * container.scrollWidth;
      const containerWidth = container.clientWidth;
      if (playheadPosition > container.scrollLeft + containerWidth * 0.8 || playheadPosition < container.scrollLeft) {
        container.scrollLeft = playheadPosition - containerWidth * 0.3;
      }
    }
  }, [currentTime, duration, isPlaying, isDraggingPlayhead]);

  const getTimeFromPosition = (clientX) => {
    if (!duration || !canvasRef.current) return 0;
    const rect = canvasRef.current.getBoundingClientRect();
    const container = timelineContainerRef.current;
    const x = clientX - rect.left + container.scrollLeft;
    const time = (x / (rect.width * zoom)) * duration;
    return Math.max(0, Math.min(duration, time));
  };

  const handleTimelineMouseDown = (e) => {
    if (!duration) return;
    const clickTime = getTimeFromPosition(e.clientX);
    const playheadX = (currentTime / duration) * canvasRef.current.getBoundingClientRect().width * zoom;
    const clickX = e.clientX - canvasRef.current.getBoundingClientRect().left + timelineContainerRef.current.scrollLeft;
    
    if (Math.abs(clickX - playheadX) < 15) {
      setIsDraggingPlayhead(true);
      const wasPlaying = isPlaying;
      setIsPlaying(false);
      
      const handleMouseMove = (moveEvent) => {
        const newTime = getTimeFromPosition(moveEvent.clientX);
        setCurrentTime(newTime);
        if (audioRef.current) audioRef.current.currentTime = newTime / 1000;
      };
      
      const handleMouseUp = () => {
        setIsDraggingPlayhead(false);
        if (wasPlaying) setIsPlaying(true);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
      
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    } else {
      addBeatAtTime(clickTime);
    }
  };

  const handleTimelineMouseMove = (e) => {
    if (!duration || !canvasRef.current || isDraggingPlayhead) return;
    setHoveredTime(getTimeFromPosition(e.clientX));
  };

  const handleDeleteNote = (index) => { 
    setLevelData(prev => ({ ...prev, notes: prev.notes.filter((_, i) => i !== index) })); 
  };

  const handleTimelineRightClick = (e) => {
    e.preventDefault();
    if (!duration || !canvasRef.current) return;
    const clickTime = getTimeFromPosition(e.clientX);
    const nearestIndex = levelData.notes.findIndex(note => Math.abs(note.time - clickTime) < 100);
    if (nearestIndex !== -1) handleDeleteNote(nearestIndex);
  };

  const handleClearAllNotes = () => { 
    if (window.confirm('Delete all notes?')) setLevelData(prev => ({ ...prev, notes: [] })); 
  };

  const handleRandomizeAllDirections = () => {
    setLevelData(prev => ({ 
      ...prev, 
      notes: prev.notes.map(note => ({ ...note, direction: getRandomDirection() })) 
    }));
  };

  const handleChangeNoteDirection = (index, newDirection) => {
    setLevelData(prev => ({
      ...prev,
      notes: prev.notes.map((note, i) => i === index ? { ...note, direction: newDirection } : note)
    }));
  };

  const handleExportDFL = async () => {
    if (!levelData.audioBlob) { alert('Please upload an audio file first.'); return; }
    setIsExporting(true);
    setExportProgress(0);
    try {
      const zip = new JSZip();
      const levelJson = {
        version: "1.0", 
        metadata: levelData.metadata, 
        colors: levelData.colors,
        audio: { filename: levelData.audioFileName, duration },
        video: levelData.backgroundVideoName ? { filename: levelData.backgroundVideoName } : null,
        notes: levelData.notes,
        stats: {
          totalNotes: levelData.notes.length,
          notesPerDirection: {
            up: levelData.notes.filter(n => n.direction === 'up').length,
            down: levelData.notes.filter(n => n.direction === 'down').length,
            left: levelData.notes.filter(n => n.direction === 'left').length,
            right: levelData.notes.filter(n => n.direction === 'right').length
          }
        },
        createdAt: new Date().toISOString()
      };
      setExportProgress(20);
      zip.file('level.json', JSON.stringify(levelJson, null, 2));
      setExportProgress(40);
      zip.file(`audio/${levelData.audioFileName}`, levelData.audioBlob);
      setExportProgress(60);
      if (levelData.videoBlob && levelData.backgroundVideoName) {
        zip.file(`video/${levelData.backgroundVideoName}`, levelData.videoBlob);
      }
      setExportProgress(80);
      const content = await zip.generateAsync({ 
        type: 'blob', 
        compression: 'DEFLATE', 
        compressionOptions: { level: 6 } 
      });
      setExportProgress(100);
      const filename = `${levelData.metadata.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.dfl`;
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setTimeout(() => { setIsExporting(false); setExportProgress(0); }, 500);
    } catch (error) {
      console.error('Export error:', error);
      alert('Export failed. Please try again.');
      setIsExporting(false);
    }
  };

  const handleImportDFL = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      const zip = await JSZip.loadAsync(file);
      const levelJsonFile = zip.file('level.json');
      if (!levelJsonFile) {
        alert('Invalid DFL file: missing level.json');
        return;
      }
      
      const levelJsonText = await levelJsonFile.async('string');
      const levelJson = JSON.parse(levelJsonText);
      
      const audioFolder = zip.folder('audio');
      const audioFiles = [];
      audioFolder.forEach((relativePath, file) => {
        audioFiles.push({ path: relativePath, file });
      });
      
      if (audioFiles.length > 0) {
        const audioBlob = await audioFiles[0].file.async('blob');
        const audioUrl = URL.createObjectURL(audioBlob);
        
        setLevelData(prev => ({
          ...prev,
          metadata: levelJson.metadata || prev.metadata,
          colors: levelJson.colors || prev.colors,
          notes: levelJson.notes || [],
          audioFile: audioUrl,
          audioFileName: levelJson.audio?.filename || audioFiles[0].path,
          audioBlob: audioBlob
        }));
        
        generateWaveform(audioUrl);
        setDuration(levelJson.audio?.duration || 0);
      }
      
      const videoFolder = zip.folder('video');
      const videoFiles = [];
      videoFolder.forEach((relativePath, file) => {
        videoFiles.push({ path: relativePath, file });
      });
      
      if (videoFiles.length > 0) {
        const videoBlob = await videoFiles[0].file.async('blob');
        const videoUrl = URL.createObjectURL(videoBlob);
        setLevelData(prev => ({
          ...prev,
          backgroundVideo: videoUrl,
          backgroundVideoName: levelJson.video?.filename || videoFiles[0].path,
          videoBlob: videoBlob
        }));
      }
      
      setActiveTab('beatmap');
      alert('Level imported successfully!');
    } catch (error) {
      console.error('Import error:', error);
      alert('Failed to import DFL file.');
    }
  };

  return (
    <>
      {/* Global styles to ensure full screen */}
      <style>{`
        html, body, #root {
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
        }
        * {
          box-sizing: border-box;
        }
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        ::-webkit-scrollbar-track {
          background: #1a1a2e;
        }
        ::-webkit-scrollbar-thumb {
          background: #4a4a6a;
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #5a5a7a;
        }
      `}</style>
      
      <div style={styles.container}>
        {/* Export Modal */}
        {isExporting && (
          <div style={styles.modalOverlay}>
            <div style={styles.modal}>
              <h3 style={{ margin: '0 0 20px 0' }}>📦 Exporting DFL...</h3>
              <div style={styles.progressBar}>
                <div style={{ ...styles.progressFill, width: `${exportProgress}%` }} />
              </div>
              <p style={{ margin: '10px 0 0 0' }}>{Math.round(exportProgress)}%</p>
            </div>
          </div>
        )}

        {/* Help Modal */}
        {showHelp && (
          <div style={styles.modalOverlay} onClick={() => setShowHelp(false)}>
            <div style={styles.helpModal} onClick={(e) => e.stopPropagation()}>
              <h2 style={{ margin: '0 0 20px 0' }}>⌨️ Keyboard Shortcuts</h2>
              <div style={styles.helpGrid}>
                <div><kbd style={styles.kbd}>Space</kbd></div><div>Play / Pause</div>
                <div><kbd style={styles.kbd}>B</kbd></div><div>Add Beat at Playhead</div>
                <div><kbd style={styles.kbd}>←</kbd></div><div>Seek Backward 1s</div>
                <div><kbd style={styles.kbd}>→</kbd></div><div>Seek Forward 1s</div>
                <div><kbd style={styles.kbd}>Shift + ←</kbd></div><div>Seek Backward 5s</div>
                <div><kbd style={styles.kbd}>Shift + →</kbd></div><div>Seek Forward 5s</div>
                <div><kbd style={styles.kbd}>1-4</kbd></div><div>Select Direction</div>
                <div><kbd style={styles.kbd}>R</kbd></div><div>Toggle Random</div>
                <div><kbd style={styles.kbd}>?</kbd></div><div>Show Help</div>
                <div><kbd style={styles.kbd}>Esc</kbd></div><div>Close Help</div>
              </div>
              <h3 style={{ margin: '25px 0 15px 0' }}>🖱️ Mouse Controls</h3>
              <div style={styles.helpGrid}>
                <div><strong>Click Timeline</strong></div><div>Add Beat</div>
                <div><strong>Drag Playhead</strong></div><div>Scrub Audio</div>
                <div><strong>Right Click</strong></div><div>Delete Beat</div>
              </div>
              <button onClick={() => setShowHelp(false)} style={{ ...styles.button, marginTop: '25px', width: '100%' }}>
                Got It!
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>🎮 LEVEL EDITOR</h1>
            <p style={styles.subtitle}>{levelData.metadata.title} • {levelData.notes.length} beats</p>
          </div>
          <div style={styles.headerButtons}>
            <input 
              ref={fileInputImportRef}
              type="file" 
              accept=".dfl" 
              onChange={handleImportDFL} 
              style={{ display: 'none' }} 
            />
            <button 
              onClick={() => fileInputImportRef.current?.click()} 
              style={styles.button}
            >
              📥 IMPORT
            </button>
            <button 
              onClick={() => setShowHelp(true)} 
              style={styles.helpButton} 
              title="Keyboard Shortcuts (?)"
            >
              ❓
            </button>
            <button 
              onClick={handleExportDFL} 
              style={{ 
                ...styles.button, 
                background: levelData.audioBlob ? '#00aa55' : '#555',
                cursor: levelData.audioBlob ? 'pointer' : 'not-allowed'
              }} 
              disabled={!levelData.audioBlob || isExporting}
            >
              📦 EXPORT .DFL
            </button>
            <button onClick={onBack} style={styles.button}>← BACK</button>
          </div>
        </div>

        {/* Tab Bar */}
        <div style={styles.tabBar}>
          {['metadata', 'colors', 'beatmap', 'preview'].map(tab => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab)} 
              style={{ 
                ...styles.tab, 
                background: activeTab === tab ? '#2a2a4a' : 'transparent', 
                borderBottom: activeTab === tab ? '3px solid #4a9eff' : '3px solid transparent',
                color: activeTab === tab ? '#fff' : '#888'
              }}
            >
              {tab === 'metadata' && '📝 '}
              {tab === 'colors' && '🎨 '}
              {tab === 'beatmap' && '🎵 '}
              {tab === 'preview' && '👁️ '}
              {tab.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={styles.content}>
          {/* Metadata Tab */}
          {activeTab === 'metadata' && (
            <div style={styles.panel}>
              <h2 style={styles.panelTitle}>📝 Level Info</h2>
              <div style={styles.formGrid}>
                {['title', 'artist', 'creator'].map(field => (
                  <div key={field} style={styles.field}>
                    <label style={styles.label}>{field.toUpperCase()}</label>
                    <input 
                      style={styles.input} 
                      value={levelData.metadata[field]} 
                      onChange={(e) => setLevelData(prev => ({ 
                        ...prev, 
                        metadata: { ...prev.metadata, [field]: e.target.value } 
                      }))} 
                      placeholder={`Enter ${field}...`}
                    />
                  </div>
                ))}
                <div style={styles.field}>
                  <label style={styles.label}>DIFFICULTY</label>
                  <select 
                    style={styles.input} 
                    value={levelData.metadata.difficulty} 
                    onChange={(e) => setLevelData(prev => ({ 
                      ...prev, 
                      metadata: { ...prev.metadata, difficulty: e.target.value } 
                    }))}
                  >
                    {['Easy', 'Normal', 'Hard', 'Expert', 'Master'].map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>BPM</label>
                  <input 
                    type="number" 
                    style={styles.input} 
                    value={levelData.metadata.bpm} 
                    onChange={(e) => setLevelData(prev => ({ 
                      ...prev, 
                      metadata: { ...prev.metadata, bpm: parseInt(e.target.value) || 120 } 
                    }))} 
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>OFFSET (ms)</label>
                  <input 
                    type="number" 
                    style={styles.input} 
                    value={levelData.metadata.offset} 
                    onChange={(e) => setLevelData(prev => ({ 
                      ...prev, 
                      metadata: { ...prev.metadata, offset: parseInt(e.target.value) || 0 } 
                    }))} 
                  />
                </div>
              </div>
              
              <h3 style={{ marginTop: '30px', marginBottom: '20px' }}>🎵 Files</h3>
              <div style={styles.uploadGrid}>
                <div style={styles.uploadCard}>
                  <input 
                    ref={fileInputAudioRef} 
                    type="file" 
                    accept="audio/*" 
                    onChange={handleAudioUpload} 
                    style={{ display: 'none' }} 
                  />
                  <div style={{ fontSize: '48px' }}>🎵</div>
                  <div style={{ fontWeight: 'bold', marginTop: '10px' }}>Audio File *</div>
                  <div style={{ fontSize: '12px', color: '#666', margin: '5px 0 15px' }}>
                    MP3, WAV, OGG
                  </div>
                  <button 
                    onClick={() => fileInputAudioRef.current?.click()} 
                    style={{ 
                      ...styles.smallButton, 
                      background: levelData.audioFileName ? '#00aa55' : '#4a4a6a',
                      maxWidth: '200px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {levelData.audioFileName || 'Choose File'}
                  </button>
                </div>
                <div style={styles.uploadCard}>
                  <input 
                    ref={fileInputVideoRef} 
                    type="file" 
                    accept="video/*" 
                    onChange={handleVideoUpload} 
                    style={{ display: 'none' }} 
                  />
                  <div style={{ fontSize: '48px' }}>🎬</div>
                  <div style={{ fontWeight: 'bold', marginTop: '10px' }}>Background Video</div>
                  <div style={{ fontSize: '12px', color: '#666', margin: '5px 0 15px' }}>
                    Optional - MP4, WebM
                  </div>
                  <button 
                    onClick={() => fileInputVideoRef.current?.click()} 
                    style={{ 
                      ...styles.smallButton, 
                      background: levelData.backgroundVideoName ? '#00aa55' : '#4a4a6a',
                      maxWidth: '200px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {levelData.backgroundVideoName || 'Choose File'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Colors Tab */}
          {activeTab === 'colors' && (
            <div style={styles.panel}>
              <h2 style={styles.panelTitle}>🎨 Colors</h2>
              <p style={{ color: '#888', marginBottom: '25px' }}>
                Customize the visual appearance of your level
              </p>
              <div style={styles.colorGrid}>
                {Object.keys(levelData.colors).map(colorKey => (
                  <div key={colorKey} style={styles.colorField}>
                    <label style={styles.label}>
                      {colorKey.replace(/([A-Z])/g, ' $1').toUpperCase()}
                    </label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input 
                        type="color" 
                        value={levelData.colors[colorKey]} 
                        onChange={(e) => setLevelData(prev => ({ 
                          ...prev, 
                          colors: { ...prev.colors, [colorKey]: e.target.value } 
                        }))} 
                        style={styles.colorPicker}
                      />
                      <input 
                        type="text" 
                        value={levelData.colors[colorKey]} 
                        onChange={(e) => setLevelData(prev => ({ 
                          ...prev, 
                          colors: { ...prev.colors, [colorKey]: e.target.value } 
                        }))} 
                        style={{ ...styles.input, flex: 1, fontFamily: 'monospace' }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
              
              <div style={styles.colorPreview}>
                <h3 style={{ marginBottom: '15px' }}>Preview</h3>
                <div style={{ 
                  background: levelData.colors.background, 
                  padding: '40px', 
                  borderRadius: '12px',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '30px'
                }}>
                  <div style={{ 
                    width: '80px', 
                    height: '80px', 
                    background: levelData.colors.player,
                    borderRadius: '50%',
                    border: `6px solid ${levelData.colors.shieldUp}`,
                    boxShadow: '0 0 20px rgba(0,0,0,0.5)'
                  }} />
                  <div style={{ display: 'flex', gap: '15px' }}>
                    {['shieldUp', 'shieldDown', 'shieldLeft', 'shieldRight'].map(shield => (
                      <div 
                        key={shield}
                        style={{ 
                          width: '30px', 
                          height: '30px', 
                          background: levelData.colors[shield],
                          borderRadius: '50%',
                          boxShadow: `0 0 10px ${levelData.colors[shield]}`
                        }} 
                        title={shield}
                      />
                    ))}
                  </div>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    background: levelData.colors.projectile,
                    borderRadius: '50%',
                    boxShadow: `0 0 10px ${levelData.colors.projectile}`
                  }} title="Projectile" />
                </div>
              </div>
            </div>
          )}

          {/* Beatmap Tab */}
          {activeTab === 'beatmap' && (
            <div style={styles.beatmapContainer}>
              {!levelData.audioFile ? (
                <div style={styles.emptyState}>
                  <div style={{ fontSize: '80px', marginBottom: '20px' }}>🎵</div>
                  <h3 style={{ fontSize: '24px', marginBottom: '10px' }}>No Audio Loaded</h3>
                  <p style={{ color: '#888', marginBottom: '25px' }}>Upload audio in Metadata tab first</p>
                  <button onClick={() => setActiveTab('metadata')} style={{ ...styles.button, fontSize: '16px', padding: '15px 30px' }}>
                    Go to Metadata →
                  </button>
                </div>
              ) : (
                <>
                  {/* Playback Controls */}
                  <div style={styles.controlsBar}>
                    <div style={styles.controlsLeft}>
                      <button 
                        onClick={() => setIsPlaying(!isPlaying)} 
                        style={{ 
                          ...styles.playButton, 
                          background: isPlaying ? '#ff4444' : '#00cc00'
                        }}
                      >
                        {isPlaying ? '⏸ PAUSE' : '▶ PLAY'}
                      </button>
                      <button 
                        onClick={() => { 
                          if (audioRef.current) { 
                            audioRef.current.currentTime = 0; 
                            setCurrentTime(0); 
                          } 
                        }} 
                        style={styles.controlButton}
                      >
                        ⏮ RESET
                      </button>
                      <button onClick={handleMarkBeat} style={styles.addBeatBtn} title="Shortcut: B">
                        ➕ ADD BEAT
                      </button>
                      <div style={styles.timeDisplay}>
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </div>
                    </div>
                    <div style={styles.controlsRight}>
                      <span style={{ color: '#888' }}>🔍 Zoom:</span>
                      <input 
                        type="range" 
                        min="1" 
                        max="10" 
                        step="0.5" 
                        value={zoom} 
                        onChange={(e) => setZoom(parseFloat(e.target.value))} 
                        style={styles.zoomSlider}
                      />
                      <span style={{ fontFamily: 'monospace', minWidth: '35px' }}>{zoom}x</span>
                    </div>
                  </div>

                  {/* Beat Options */}
                  <div style={styles.beatOptions}>
                    <label style={{ 
                      ...styles.randomToggle,
                      background: randomizeDirection ? '#2a4a2a' : '#2a2a3a'
                    }}>
                      <input 
                        type="checkbox" 
                        checked={randomizeDirection} 
                        onChange={(e) => setRandomizeDirection(e.target.checked)} 
                        style={{ marginRight: '8px' }}
                      />
                      🎲 Random Direction <kbd style={styles.kbdSmall}>R</kbd>
                    </label>
                    {!randomizeDirection && (
                      <div style={styles.directionButtons}>
                        {[
                          { dir: 'up', key: '1', arrow: '↑' }, 
                          { dir: 'right', key: '2', arrow: '→' }, 
                          { dir: 'down', key: '3', arrow: '↓' }, 
                          { dir: 'left', key: '4', arrow: '←' }
                        ].map(({ dir, key, arrow }) => (
                          <button 
                            key={dir} 
                            onClick={() => setSelectedDirection(dir)} 
                            style={{ 
                              ...styles.directionBtn, 
                              background: selectedDirection === dir ? directionColors[dir] : '#333', 
                              color: selectedDirection === dir ? '#000' : '#fff',
                              transform: selectedDirection === dir ? 'scale(1.1)' : 'scale(1)',
                              boxShadow: selectedDirection === dir ? `0 0 15px ${directionColors[dir]}` : 'none'
                            }} 
                            title={`Shortcut: ${key}`}
                          >
                            {arrow} <span style={{ fontSize: '10px', opacity: 0.7 }}>({key})</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div style={{ marginLeft: 'auto', color: '#666', fontSize: '12px' }}>
                      Press <kbd style={styles.kbdSmall}>?</kbd> for all shortcuts
                    </div>
                  </div>

                  {/* Timeline */}
                  <div style={styles.timelineSection}>
                    <div style={styles.timelineHeader}>
                      <h3 style={{ margin: 0 }}>🎵 Timeline</h3>
                      <span style={{ fontSize: '12px', color: '#666' }}>
                        Click = Add | Drag Playhead = Scrub | Right-Click = Delete
                      </span>
                    </div>
                    <div ref={timelineContainerRef} style={styles.timelineContainer}>
                      <audio 
                        ref={audioRef} 
                        src={levelData.audioFile} 
                        onLoadedMetadata={(e) => { 
                          if (!duration) setDuration(e.target.duration * 1000); 
                        }} 
                        onEnded={() => setIsPlaying(false)} 
                      />
                      <canvas 
                        ref={canvasRef} 
                        width={2000 * zoom} 
                        height={150} 
                        style={{ 
                          display: 'block', 
                          cursor: isDraggingPlayhead ? 'grabbing' : 'crosshair'
                        }} 
                        onMouseDown={handleTimelineMouseDown} 
                        onContextMenu={handleTimelineRightClick} 
                        onMouseMove={handleTimelineMouseMove} 
                        onMouseLeave={() => setHoveredTime(null)} 
                      />
                    </div>
                    {hoveredTime !== null && !isDraggingPlayhead && (
                      <div style={styles.hoverTime}>
                        Hover: {formatTime(hoveredTime)}
                      </div>
                    )}
                  </div>

                  {/* Notes List */}
                  <div style={styles.notesPanel}>
                    <div style={styles.notesPanelHeader}>
                      <h3 style={{ margin: 0 }}>📋 Beats ({levelData.notes.length})</h3>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button 
                          onClick={handleRandomizeAllDirections} 
                          style={{ ...styles.smallButton, opacity: levelData.notes.length === 0 ? 0.5 : 1 }}
                          disabled={levelData.notes.length === 0}
                        >
                          🎲 Randomize All
                        </button>
                        <button 
                          onClick={handleClearAllNotes} 
                          style={{ 
                            ...styles.smallButton, 
                            background: '#aa3333',
                            opacity: levelData.notes.length === 0 ? 0.5 : 1 
                          }} 
                          disabled={levelData.notes.length === 0}
                        >
                          🗑️ Clear All
                        </button>
                      </div>
                    </div>
                    
                    {levelData.notes.length === 0 ? (
                      <div style={styles.emptyNotes}>
                        <div style={{ fontSize: '48px', marginBottom: '15px' }}>🎯</div>
                        No beats yet. Click timeline or press <kbd style={styles.kbd}>B</kbd> to add!
                      </div>
                    ) : (
                      <div style={styles.notesList}>
                        {levelData.notes.map((note, index) => (
                          <div 
                            key={index} 
                            style={styles.noteItem} 
                            onClick={() => { 
                              if (audioRef.current) { 
                                audioRef.current.currentTime = note.time / 1000; 
                                setCurrentTime(note.time); 
                              } 
                            }}
                          >
                            <span style={styles.noteIndex}>#{index + 1}</span>
                            <span style={styles.noteTime}>{formatTime(note.time)}</span>
                            <div style={styles.noteDirections}>
                              {['up', 'right', 'down', 'left'].map(dir => (
                                <button
                                  key={dir}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleChangeNoteDirection(index, dir);
                                  }}
                                  style={{
                                    ...styles.noteDirBtn,
                                    background: note.direction === dir ? directionColors[dir] : '#333',
                                    color: note.direction === dir ? '#000' : '#666'
                                  }}
                                >
                                  {dir === 'up' ? '↑' : dir === 'down' ? '↓' : dir === 'left' ? '←' : '→'}
                                </button>
                              ))}
                            </div>
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                handleDeleteNote(index); 
                              }}
                              style={styles.deleteBtn}
                              title="Delete beat"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Preview Tab */}
          {activeTab === 'preview' && (
            <div style={styles.panel}>
              <h2 style={styles.panelTitle}>👁️ Level Preview</h2>
              {!levelData.audioFile ? (
                <div style={styles.emptyState}>
                  <div style={{ fontSize: '80px', marginBottom: '20px' }}>🎮</div>
                  <h3 style={{ fontSize: '24px', marginBottom: '10px' }}>No Level to Preview</h3>
                  <p style={{ color: '#888', marginBottom: '25px' }}>Create a beatmap first</p>
                  <button onClick={() => setActiveTab('metadata')} style={{ ...styles.button, fontSize: '16px', padding: '15px 30px' }}>
                    Get Started →
                  </button>
                </div>
              ) : (
                <div style={styles.previewContainer}>
                  <div style={styles.previewStats}>
                    <div style={styles.statCard}>
                      <div style={{ fontSize: '36px' }}>🎵</div>
                      <div style={styles.statValue}>{levelData.notes.length}</div>
                      <div style={styles.statLabel}>Total Beats</div>
                    </div>
                    <div style={styles.statCard}>
                      <div style={{ fontSize: '36px' }}>⏱️</div>
                      <div style={styles.statValue}>{formatTime(duration)}</div>
                      <div style={styles.statLabel}>Duration</div>
                    </div>
                    <div style={styles.statCard}>
                      <div style={{ fontSize: '36px' }}>📊</div>
                      <div style={styles.statValue}>
                        {duration > 0 ? ((levelData.notes.length / (duration / 60000)).toFixed(1)) : '0'}
                      </div>
                      <div style={styles.statLabel}>Beats/Min</div>
                    </div>
                    <div style={styles.statCard}>
                      <div style={{ fontSize: '36px' }}>🎯</div>
                      <div style={styles.statValue}>{levelData.metadata.difficulty}</div>
                      <div style={styles.statLabel}>Difficulty</div>
                    </div>
                  </div>

                  <div style={styles.directionStats}>
                    <h3 style={{ marginBottom: '20px' }}>Direction Distribution</h3>
                    <div style={styles.directionBars}>
                      {['up', 'down', 'left', 'right'].map(dir => {
                        const count = levelData.notes.filter(n => n.direction === dir).length;
                        const percent = levelData.notes.length > 0 
                          ? (count / levelData.notes.length * 100).toFixed(1) 
                          : 0;
                        return (
                          <div key={dir} style={styles.directionBar}>
                            <div style={styles.dirLabel}>
                              {dir === 'up' ? '↑' : dir === 'down' ? '↓' : dir === 'left' ? '←' : '→'} {dir}
                            </div>
                            <div style={styles.barContainer}>
                              <div style={{ 
                                ...styles.barFill, 
                                width: `${percent}%`,
                                background: directionColors[dir]
                              }} />
                            </div>
                            <div style={styles.dirCount}>{count} ({percent}%)</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div style={styles.previewInfo}>
                    <h3 style={{ marginBottom: '20px' }}>Level Info</h3>
                    <div style={styles.infoGrid}>
                      <div style={styles.infoLabel}>Title:</div>
                      <div style={styles.infoValue}>{levelData.metadata.title}</div>
                      <div style={styles.infoLabel}>Artist:</div>
                      <div style={styles.infoValue}>{levelData.metadata.artist}</div>
                      <div style={styles.infoLabel}>Creator:</div>
                      <div style={styles.infoValue}>{levelData.metadata.creator || 'Unknown'}</div>
                      <div style={styles.infoLabel}>BPM:</div>
                      <div style={styles.infoValue}>{levelData.metadata.bpm}</div>
                      <div style={styles.infoLabel}>Audio:</div>
                      <div style={styles.infoValue}>{levelData.audioFileName}</div>
                      <div style={styles.infoLabel}>Video:</div>
                      <div style={styles.infoValue}>{levelData.backgroundVideoName || 'None'}</div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'center', marginTop: '30px' }}>
                    <button 
                      onClick={handleExportDFL}
                      style={styles.exportButton}
                      disabled={!levelData.audioBlob}
                    >
                      📦 Export Level (.dfl)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

const styles = {
  container: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%)',
    color: '#fff',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    background: 'linear-gradient(135deg, #1a1a2e 0%, #2a2a4e 100%)',
    padding: '40px',
    borderRadius: '16px',
    textAlign: 'center',
    minWidth: '300px',
    border: '1px solid #3a3a5a'
  },
  helpModal: {
    background: 'linear-gradient(135deg, #1a1a2e 0%, #2a2a4e 100%)',
    padding: '30px 40px',
    borderRadius: '16px',
    maxWidth: '500px',
    maxHeight: '80vh',
    overflowY: 'auto',
    border: '1px solid #3a3a5a'
  },
  helpGrid: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    gap: '12px 25px',
    alignItems: 'center'
  },
  kbd: {
    background: '#333',
    padding: '5px 12px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '13px',
    border: '1px solid #555',
    boxShadow: '0 2px 0 #222'
  },
  kbdSmall: {
    background: '#333',
    padding: '2px 6px',
    borderRadius: '3px',
    fontFamily: 'monospace',
    fontSize: '11px',
    border: '1px solid #444'
  },
  progressBar: {
    width: '100%',
    height: '20px',
    background: '#333',
    borderRadius: '10px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #4a9eff, #00ff88)',
    transition: 'width 0.3s ease'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 25px',
    borderBottom: '1px solid #2a2a4a',
    background: 'rgba(0,0,0,0.3)',
    flexShrink: 0
  },
  title: {
    margin: 0,
    fontSize: '24px',
    background: 'linear-gradient(90deg, #4a9eff, #00ff88)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text'
  },
  subtitle: {
    margin: '5px 0 0',
    color: '#888',
    fontSize: '13px'
  },
  headerButtons: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center'
  },
  helpButton: {
    background: '#333',
    border: 'none',
    color: '#fff',
    padding: '10px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    transition: 'all 0.2s'
  },
  button: {
    background: '#3a3a5a',
    border: 'none',
    color: '#fff',
    padding: '10px 18px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold',
    transition: 'all 0.2s'
  },
  smallButton: {
    background: '#4a4a6a',
    border: 'none',
    color: '#fff',
    padding: '8px 14px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
    transition: 'all 0.2s'
  },
  tabBar: {
    display: 'flex',
    gap: '0',
    padding: '0 25px',
    borderBottom: '1px solid #2a2a4a',
    background: 'rgba(0,0,0,0.2)',
    flexShrink: 0
  },
  tab: {
    background: 'transparent',
    border: 'none',
    color: '#888',
    padding: '15px 25px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold',
    transition: 'all 0.2s',
    borderBottom: '3px solid transparent'
  },
  content: {
    flex: 1,
    padding: '20px 25px',
    overflowY: 'auto',
    overflowX: 'hidden'
  },
  panel: {
    background: 'rgba(15, 15, 25, 0.8)',
    borderRadius: '12px',
    padding: '25px',
    border: '1px solid #2a2a4a'
  },
  panelTitle: {
    margin: '0 0 20px 0',
    fontSize: '20px'
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '20px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  label: {
    fontSize: '11px',
    color: '#888',
    fontWeight: 'bold',
    letterSpacing: '1px'
  },
  input: {
    background: '#1a1a2e',
    border: '1px solid #3a3a5a',
    borderRadius: '6px',
    padding: '12px 14px',
    color: '#fff',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.2s'
  },
  uploadGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px'
  },
  uploadCard: {
    background: '#1a1a2e',
    border: '2px dashed #3a3a5a',
    borderRadius: '12px',
    padding: '30px 20px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    transition: 'border-color 0.2s'
  },
  colorGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px'
  },
  colorField: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  colorPicker: {
    width: '50px',
    height: '40px',
    border: 'none',
    cursor: 'pointer',
    borderRadius: '6px',
    padding: 0
  },
  colorPreview: {
    marginTop: '30px',
    background: '#1a1a2e',
    padding: '20px',
    borderRadius: '12px',
    border: '1px solid #2a2a4a'
  },
  beatmapContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    height: '100%'
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '80px 20px',
    textAlign: 'center',
    background: 'rgba(15, 15, 25, 0.8)',
    borderRadius: '12px',
    border: '1px solid #2a2a4a'
  },
  controlsBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(15, 15, 25, 0.8)',
    padding: '12px 18px',
    borderRadius: '12px',
    border: '1px solid #2a2a4a',
    flexWrap: 'wrap',
    gap: '10px'
  },
  controlsLeft: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    flexWrap: 'wrap'
  },
  controlsRight: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center'
  },
  playButton: {
    border: 'none',
    color: '#fff',
    padding: '12px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    minWidth: '110px',
    transition: 'all 0.2s'
  },
  controlButton: {
    background: '#3a3a5a',
    border: 'none',
    color: '#fff',
    padding: '12px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold'
  },
  addBeatBtn: {
    background: 'linear-gradient(135deg, #ff6600, #ff9933)',
    border: 'none',
    color: '#fff',
    padding: '12px 18px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold'
  },
  timeDisplay: {
    fontFamily: 'monospace',
    fontSize: '18px',
    color: '#4a9eff',
    background: '#1a1a2e',
    padding: '10px 16px',
    borderRadius: '6px',
    border: '1px solid #2a2a4a'
  },
  zoomSlider: {
    width: '100px',
    cursor: 'pointer'
  },
  beatOptions: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    background: 'rgba(15, 15, 25, 0.8)',
    padding: '12px 18px',
    borderRadius: '12px',
    border: '1px solid #2a2a4a',
    flexWrap: 'wrap'
  },
  randomToggle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
    padding: '10px 14px',
    borderRadius: '6px',
    transition: 'background 0.2s'
  },
  directionButtons: {
    display: 'flex',
    gap: '6px'
  },
  directionBtn: {
    border: 'none',
    padding: '10px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    transition: 'all 0.2s'
  },
  timelineSection: {
    background: 'rgba(15, 15, 25, 0.8)',
    padding: '18px',
    borderRadius: '12px',
    border: '1px solid #2a2a4a'
  },
  timelineHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '12px',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px'
  },
  timelineContainer: {
    overflowX: 'auto',
    overflowY: 'hidden',
    borderRadius: '8px',
    border: '1px solid #3a3a5a'
  },
  hoverTime: {
    textAlign: 'center',
    color: '#888',
    fontSize: '12px',
    marginTop: '8px'
  },
  notesPanel: {
    background: 'rgba(15, 15, 25, 0.8)',
    padding: '18px',
    borderRadius: '12px',
    border: '1px solid #2a2a4a',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: '200px',
    maxHeight: '300px'
  },
  notesPanelHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '15px',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px'
  },
  emptyNotes: {
    textAlign: 'center',
    padding: '40px 20px',
    color: '#666',
    background: '#1a1a2e',
    borderRadius: '8px',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  },
  notesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    overflowY: 'auto',
    flex: 1
  },
  noteItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: '#1a1a2e',
    padding: '10px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    border: '1px solid transparent'
  },
  noteIndex: {
    color: '#666',
    fontSize: '11px',
    width: '35px'
  },
  noteTime: {
    fontFamily: 'monospace',
    flex: 1,
    fontSize: '14px'
  },
  noteDirections: {
    display: 'flex',
    gap: '4px'
  },
  noteDirBtn: {
    width: '26px',
    height: '26px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '12px',
    transition: 'all 0.2s'
  },
  deleteBtn: {
    background: '#aa3333',
    border: 'none',
    color: '#fff',
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s'
  },
  previewContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '25px'
  },
  previewStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: '15px'
  },
  statCard: {
    background: '#1a1a2e',
    padding: '25px 15px',
    borderRadius: '12px',
    textAlign: 'center',
    border: '1px solid #2a2a4a'
  },
  statValue: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#4a9eff',
    margin: '10px 0 5px'
  },
  statLabel: {
    fontSize: '11px',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: '1px'
  },
  directionStats: {
    background: '#1a1a2e',
    padding: '25px',
    borderRadius: '12px',
    border: '1px solid #2a2a4a'
  },
  directionBars: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  directionBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  },
  dirLabel: {
    width: '60px',
    textAlign: 'right',
    fontSize: '14px'
  },
  barContainer: {
    flex: 1,
    height: '24px',
    background: '#0a0a0f',
    borderRadius: '12px',
    overflow: 'hidden'
  },
  barFill: {
    height: '100%',
    borderRadius: '12px',
    transition: 'width 0.3s ease'
  },
  dirCount: {
    width: '90px',
    fontSize: '13px',
    color: '#888'
  },
  previewInfo: {
    background: '#1a1a2e',
    padding: '25px',
    borderRadius: '12px',
    border: '1px solid #2a2a4a'
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    gap: '12px 25px'
  },
  infoLabel: {
    color: '#888',
    fontSize: '14px'
  },
  infoValue: {
    fontSize: '14px'
  },
  exportButton: {
    background: 'linear-gradient(135deg, #00aa55, #00dd77)',
    border: 'none',
    color: '#fff',
    fontSize: '18px',
    padding: '18px 50px',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'all 0.2s',
    boxShadow: '0 4px 20px rgba(0, 170, 85, 0.3)'
  }
};

export default EditorScreen;