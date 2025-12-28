import React, { useState } from 'react';
import MainMenu from './screens/MainMenu';
import LevelSelectScreen from './screens/LevelSelectScreen';
import GameScreen from './screens/GameScreen';
import SettingsScreen from './screens/SettingsScreen';
import EditorScreen from './screens/EditorScreen';
import { SAMPLE_BEATMAP } from './engine/Beatmap';

function App() {
  const [screen, setScreen] = useState('menu');
  const [currentLevel, setCurrentLevel] = useState(null);
  const [gameState, setGameState] = useState({
    score: 0,
    combo: 0,
    maxCombo: 0,
    currentTime: 0,
    isPlaying: false,
    beatmap: SAMPLE_BEATMAP,
    activeNotes: [],
    hitResults: [],
    shields: { up: false, down: false, left: false, right: false },
    colors: {
      player: '#000000',
      shieldUp: '#000000',
      shieldDown: '#000000',
      shieldLeft: '#000000',
      shieldRight: '#000000',
      background: '#f5f5f5',
      projectile: '#000000'
    }
  });

  const handleSelectLevel = (level) => {
    // Convert level format to game state format
    const beatmap = {
      metadata: level.metadata,
      audioFile: level.audioFile,
      notes: level.notes
    };

    setCurrentLevel(level);
    setGameState({
      score: 0,
      combo: 0,
      maxCombo: 0,
      currentTime: 0,
      isPlaying: true,
      beatmap: beatmap,
      activeNotes: [],
      hitResults: [],
      shields: { up: false, down: false, left: false, right: false },
      colors: level.colors || {
        player: '#000000',
        shieldUp: '#000000',
        shieldDown: '#000000',
        shieldLeft: '#000000',
        shieldRight: '#000000',
        background: '#f5f5f5',
        projectile: '#000000'
      },
      videoFile: level.videoFile
    });
    setScreen('game');
  };

  const startGame = () => {
    setScreen('levelSelect');
  };

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      background: '#2a2a2a',
      display: 'flex',
      fontFamily: 'Arial, sans-serif',
      overflow: 'hidden'
    }}>
      {screen === 'menu' && (
        <MainMenu 
          onPlay={startGame} 
          onSettings={() => setScreen('settings')} 
          onEditor={() => setScreen('editor')} 
        />
      )}
      {screen === 'levelSelect' && (
        <LevelSelectScreen
          onBack={() => setScreen('menu')}
          onSelectLevel={handleSelectLevel}
        />
      )}
      {screen === 'game' && (
        <GameScreen 
          gameState={gameState} 
          setGameState={setGameState}
          onBack={() => setScreen('levelSelect')} 
        />
      )}
      {screen === 'settings' && (
        <SettingsScreen onBack={() => setScreen('menu')} />
      )}
      {screen === 'editor' && (
        <EditorScreen onBack={() => setScreen('menu')} />
      )}
    </div>
  );
}

export default App;