import React, { useEffect, useRef, useState, useCallback } from 'react';

// Constants
const APPROACH_TIME = 1200;
const HIT_ZONE_START = -120;
const HIT_ZONE_END = 120;

const TIMING_WINDOWS = {
  PERFECT: 60,
  GOOD: 120
};

const GameScreen = ({ gameState, setGameState, onBack }) => {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const animationRef = useRef(null);
  const gameLoopRef = useRef(null);
  const startTimeRef = useRef(null);
  const keysPressed = useRef(new Set());
  const particlesRef = useRef([]);
  const shockwavesRef = useRef([]);
  const impactFlashesRef = useRef([]);
  const screenShakeRef = useRef({ x: 0, y: 0, intensity: 0 });
  const screenFlashRef = useRef({ active: false, color: '#fff', alpha: 0 });
  const lastHitResultRef = useRef(null);
  const pulseRef = useRef(1);
  const shieldsRef = useRef({ up: false, down: false, left: false, right: false });
  const shieldGlowRef = useRef({ up: 0, down: 0, left: 0, right: 0 });
  
  const hitCountsRef = useRef({ perfect: 0, good: 0, miss: 0 });

  const [isPaused, setIsPaused] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [resultsAnimationStep, setResultsAnimationStep] = useState(0);

  const colors = gameState.colors || {
    player: '#000000',
    shieldUp: '#000000',
    shieldDown: '#000000',
    shieldLeft: '#000000',
    shieldRight: '#000000',
    background: '#f5f5f5',
    projectile: '#000000'
  };

  // Animate results screen
  useEffect(() => {
    if (showResults && resultsAnimationStep < 5) {
      const timer = setTimeout(() => {
        setResultsAnimationStep(prev => prev + 1);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [showResults, resultsAnimationStep]);

  useEffect(() => {
    if (gameState.isPlaying && gameState.currentTime < 100) {
      hitCountsRef.current = { perfect: 0, good: 0, miss: 0 };
      setResultsAnimationStep(0);
    }
  }, [gameState.isPlaying, gameState.currentTime]);

  useEffect(() => {
    shieldsRef.current = gameState.shields;
  }, [gameState.shields]);

  const getCanvasCenter = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return { centerX: 600, centerY: 400 };
    return { centerX: canvas.width / 2, centerY: canvas.height / 2 };
  }, []);

  const createExplosion = useCallback((x, y, color, intensity = 1) => {
    const newParticles = [];
    const particleCount = Math.floor(25 * intensity);
    
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.4;
      const speed = (5 + Math.random() * 10) * intensity;
      const size = (4 + Math.random() * 8) * intensity;
      
      newParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.015 + Math.random() * 0.01,
        size,
        color,
        type: 'explosion'
      });
    }

    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6;
      newParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.04,
        size: 3 + Math.random() * 4,
        color: '#ffffff',
        type: 'core'
      });
    }

    for (let i = 0; i < 15 * intensity; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 8 + Math.random() * 15;
      newParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.03 + Math.random() * 0.02,
        size: 1 + Math.random() * 2,
        color: '#ffffff',
        type: 'spark',
        trail: []
      });
    }

    particlesRef.current.push(...newParticles);
  }, []);

  const createDirectionalBurst = useCallback((x, y, direction, color, intensity = 1) => {
    const newParticles = [];
    let baseAngle;
    
    switch (direction) {
      case 'up': baseAngle = -Math.PI / 2; break;
      case 'down': baseAngle = Math.PI / 2; break;
      case 'left': baseAngle = Math.PI; break;
      case 'right': baseAngle = 0; break;
      default: baseAngle = 0;
    }

    for (let i = 0; i < 20 * intensity; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * Math.PI * 0.8;
      const speed = 10 + Math.random() * 15;
      newParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.02,
        size: 5 + Math.random() * 8,
        color,
        type: 'burst'
      });
    }

    particlesRef.current.push(...newParticles);
  }, []);

  const createShockwave = useCallback((x, y, color, maxRadius = 150) => {
    shockwavesRef.current.push({
      x, y,
      radius: 20,
      maxRadius,
      color,
      life: 1,
      lineWidth: 8
    });
  }, []);

  const createImpactFlash = useCallback((x, y, direction, color) => {
    impactFlashesRef.current.push({
      x, y,
      direction,
      color,
      life: 1,
      size: 100
    });
  }, []);

  const triggerScreenFlash = useCallback((color, intensity = 0.3) => {
    screenFlashRef.current = { active: true, color, alpha: intensity };
  }, []);

  const triggerScreenShake = useCallback((intensity) => {
    screenShakeRef.current.intensity = Math.max(screenShakeRef.current.intensity, intensity);
  }, []);

  const triggerShieldGlow = useCallback((direction) => {
    shieldGlowRef.current[direction] = 1;
  }, []);

  const handleShieldActivate = useCallback((direction) => {
    shieldsRef.current[direction] = true;
    setGameState(prev => ({
      ...prev,
      shields: { ...prev.shields, [direction]: true }
    }));
  }, [setGameState]);

  const handleShieldDeactivate = useCallback((direction) => {
    shieldsRef.current[direction] = false;
    setGameState(prev => ({
      ...prev,
      shields: { ...prev.shields, [direction]: false }
    }));
  }, [setGameState]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsPaused(prev => !prev);
        return;
      }

      if ((e.key === ' ' || e.key === 'Enter') && showResults) {
        onBack();
        return;
      }

      if (keysPressed.current.has(e.key)) return;
      keysPressed.current.add(e.key);

      const keyMap = {
        'ArrowUp': 'up', 'w': 'up', 'W': 'up',
        'ArrowDown': 'down', 's': 'down', 'S': 'down',
        'ArrowLeft': 'left', 'a': 'left', 'A': 'left',
        'ArrowRight': 'right', 'd': 'right', 'D': 'right'
      };

      const direction = keyMap[e.key];
      if (direction && !isPaused) {
        handleShieldActivate(direction);
      }
    };

    const handleKeyUp = (e) => {
      keysPressed.current.delete(e.key);
      
      const keyMap = {
        'ArrowUp': 'up', 'w': 'up', 'W': 'up',
        'ArrowDown': 'down', 's': 'down', 'S': 'down',
        'ArrowLeft': 'left', 'a': 'left', 'A': 'left',
        'ArrowRight': 'right', 'd': 'right', 'D': 'right'
      };

      const direction = keyMap[e.key];
      if (direction) {
        handleShieldDeactivate(direction);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleShieldActivate, handleShieldDeactivate, isPaused, showResults, onBack]);

  useEffect(() => {
    if (audioRef.current) {
      if (gameState.isPlaying && !isPaused) {
        audioRef.current.play().catch(e => console.log('Audio play failed:', e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [gameState.isPlaying, isPaused]);

  useEffect(() => {
    if (!gameState.isPlaying || isPaused || showResults) {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
      return;
    }

    if (!startTimeRef.current) {
      startTimeRef.current = performance.now() - (gameState.currentTime || 0);
    }

    const { centerX, centerY } = getCanvasCenter();
    let noteIdCounter = Date.now();

    const gameLoop = () => {
      const currentTime = performance.now() - startTimeRef.current;

      setGameState(prev => {
        const beatmapNotes = prev.beatmap?.notes || [];
        
        const notesToSpawn = beatmapNotes.filter(note => {
          const spawnTime = note.time - APPROACH_TIME;
          const alreadySpawned = prev.activeNotes.some(
            n => n.originalTime === note.time && n.direction === note.direction
          );
          return spawnTime <= currentTime && 
                 spawnTime > currentTime - 50 && 
                 !alreadySpawned;
        });

        let newActiveNotes = [...prev.activeNotes];
        
        notesToSpawn.forEach(note => {
          newActiveNotes.push({
            ...note,
            id: `note-${noteIdCounter++}-${Math.random()}`,
            originalTime: note.time,
            hit: false,
            missed: false,
            deflected: false
          });
        });

        let newScore = prev.score;
        let newCombo = prev.combo;
        let newMaxCombo = prev.maxCombo;
        let newHealth = prev.health ?? 100;

        newActiveNotes = newActiveNotes.map(note => {
          if (note.hit || note.missed || note.deflected) {
            return note;
          }

          const timeDiff = currentTime - note.time;

          if (timeDiff >= HIT_ZONE_START && timeDiff <= HIT_ZONE_END) {
            if (shieldsRef.current[note.direction]) {
              const absTimeDiff = Math.abs(timeDiff);
              let hitType, baseScore, particleColor, intensity;

              if (absTimeDiff <= TIMING_WINDOWS.PERFECT) {
                hitType = 'PERFECT';
                baseScore = 300;
                particleColor = '#00ff88';
                intensity = 1.5;
                hitCountsRef.current.perfect++;
              } else {
                hitType = 'GOOD';
                baseScore = 100;
                particleColor = '#ffcc00';
                intensity = 1.0;
                hitCountsRef.current.good++;
              }

              const progress = (currentTime - (note.time - APPROACH_TIME)) / APPROACH_TIME;
              const distance = 300 * (1 - Math.min(1, Math.max(0, progress)));
              
              let noteX = centerX, noteY = centerY;
              switch (note.direction) {
                case 'up': noteY = centerY - distance; break;
                case 'down': noteY = centerY + distance; break;
                case 'left': noteX = centerX - distance; break;
                case 'right': noteX = centerX + distance; break;
              }

              newCombo += 1;
              const comboMultiplier = 1 + Math.floor(newCombo / 10) * 0.1;
              newScore += Math.floor(baseScore * comboMultiplier);
              newMaxCombo = Math.max(newMaxCombo, newCombo);

              if (hitType === 'PERFECT' && newCombo >= 10) {
                newHealth = Math.min(100, newHealth + 1);
              }

              createExplosion(noteX, noteY, particleColor, intensity);
              createDirectionalBurst(noteX, noteY, note.direction, particleColor, intensity);
              createShockwave(noteX, noteY, particleColor, 120 * intensity);
              
              if (hitType === 'PERFECT') {
                setTimeout(() => createShockwave(noteX, noteY, '#ffffff', 80), 50);
                triggerScreenFlash(particleColor, 0.12);
              }
              
              createImpactFlash(noteX, noteY, note.direction, particleColor);
              triggerShieldGlow(note.direction);
              triggerScreenShake(hitType === 'PERFECT' ? 6 : 3);
              pulseRef.current = hitType === 'PERFECT' ? 1.4 : 1.2;
              lastHitResultRef.current = { type: hitType, time: performance.now(), combo: newCombo };

              return {
                ...note,
                hit: true,
                deflected: true,
                deflectTime: currentTime,
                deflectX: noteX,
                deflectY: noteY,
                exploded: true
              };
            }
          }

          if (timeDiff > HIT_ZONE_END && !note.hit && !note.deflected) {
            newCombo = 0;
            newHealth = Math.max(0, newHealth - 12);
            hitCountsRef.current.miss++;

            createExplosion(centerX, centerY, '#ff0000', 0.8);
            triggerScreenShake(15);
            triggerScreenFlash('#ff0000', 0.15);
            lastHitResultRef.current = { type: 'MISS', time: performance.now(), combo: 0 };

            return { ...note, missed: true };
          }

          return note;
        });

        newActiveNotes = newActiveNotes.filter(note => !note.exploded && !note.missed);

        const lastNoteTime = beatmapNotes.length > 0 
          ? Math.max(...beatmapNotes.map(n => n.time))
          : 0;
        const isComplete = currentTime > lastNoteTime + 2000;
        const isDead = newHealth <= 0;

        if ((isComplete || isDead) && !showResults) {
          setShowResults(true);
        }

        return {
          ...prev,
          currentTime,
          activeNotes: newActiveNotes,
          score: newScore,
          combo: newCombo,
          maxCombo: newMaxCombo,
          health: newHealth,
          isPlaying: !isComplete && !isDead
        };
      });

      gameLoopRef.current = requestAnimationFrame(gameLoop);
    };

    gameLoopRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [
    gameState.isPlaying, isPaused, showResults, getCanvasCenter, 
    createExplosion, createDirectionalBurst, createShockwave, 
    createImpactFlash, triggerShieldGlow, triggerScreenFlash, 
    triggerScreenShake, setGameState
  ]);

  // Rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const { centerX, centerY } = getCanvasCenter();
    const playerRadius = 35;
    const shieldRadius = 75;
    const shieldThickness = 18;

    const render = () => {
      if (screenShakeRef.current.intensity > 0) {
        screenShakeRef.current.x = (Math.random() - 0.5) * screenShakeRef.current.intensity;
        screenShakeRef.current.y = (Math.random() - 0.5) * screenShakeRef.current.intensity;
        screenShakeRef.current.intensity *= 0.88;
        if (screenShakeRef.current.intensity < 0.5) {
          screenShakeRef.current = { x: 0, y: 0, intensity: 0 };
        }
      }

      if (screenFlashRef.current.active) {
        screenFlashRef.current.alpha *= 0.85;
        if (screenFlashRef.current.alpha < 0.01) screenFlashRef.current.active = false;
      }

      pulseRef.current += (1 - pulseRef.current) * 0.1;

      ['up', 'down', 'left', 'right'].forEach(dir => {
        shieldGlowRef.current[dir] *= 0.9;
      });

      particlesRef.current = particlesRef.current.filter(p => {
        if (p.type === 'spark' && p.trail) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 5) p.trail.shift();
        }
        p.x += p.vx;
        p.y += p.vy;
        if (p.type === 'ember') { p.vy += 0.05; p.vx *= 0.99; }
        else if (p.type === 'spark') { p.vx *= 0.95; p.vy *= 0.95; }
        else { p.vx *= 0.96; p.vy *= 0.96; }
        p.life -= p.decay;
        return p.life > 0;
      });

      shockwavesRef.current = shockwavesRef.current.filter(s => {
        s.radius += (s.maxRadius - s.radius) * 0.15;
        s.life -= 0.04;
        s.lineWidth *= 0.95;
        return s.life > 0;
      });

      impactFlashesRef.current = impactFlashesRef.current.filter(f => {
        f.life -= 0.08;
        f.size += 15;
        return f.life > 0;
      });

      ctx.save();
      ctx.translate(screenShakeRef.current.x, screenShakeRef.current.y);
      ctx.clearRect(-50, -50, canvas.width + 100, canvas.height + 100);

      // Guide circles
      ctx.strokeStyle = 'rgba(0,0,0,0.05)';
      ctx.lineWidth = 1;
      [150, 250, 350].forEach(r => {
        ctx.beginPath();
        ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Hit zone
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, shieldRadius + 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Shockwaves
      shockwavesRef.current.forEach(s => {
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.lineWidth * s.life;
        ctx.globalAlpha = s.life * 0.6;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Impact flashes
      impactFlashesRef.current.forEach(f => {
        ctx.save();
        ctx.translate(f.x, f.y);
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, f.size);
        gradient.addColorStop(0, `rgba(255,255,255,${f.life * 0.8})`);
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, f.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Arc shields
      const drawArcShield = (direction, isActive) => {
        const shieldKey = `shield${direction.charAt(0).toUpperCase() + direction.slice(1)}`;
        const shieldColor = colors[shieldKey] || '#000000';
        const glowIntensity = shieldGlowRef.current[direction];
        
        let startAngle, endAngle;
        switch (direction) {
          case 'up': startAngle = -Math.PI * 0.8; endAngle = -Math.PI * 0.2; break;
          case 'down': startAngle = Math.PI * 0.2; endAngle = Math.PI * 0.8; break;
          case 'left': startAngle = Math.PI * 0.7; endAngle = Math.PI * 1.3; break;
          case 'right': startAngle = -Math.PI * 0.3; endAngle = Math.PI * 0.3; break;
          default: return;
        }

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.lineCap = 'round';

        if (glowIntensity > 0.1) {
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur = 50 * glowIntensity;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = shieldThickness + 20 * glowIntensity;
          ctx.globalAlpha = glowIntensity * 0.5;
          ctx.beginPath();
          ctx.arc(0, 0, shieldRadius, startAngle, endAngle);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        if (isActive) {
          ctx.shadowColor = shieldColor;
          ctx.shadowBlur = 30 + glowIntensity * 30;
          ctx.strokeStyle = shieldColor;
          ctx.lineWidth = shieldThickness;
          ctx.beginPath();
          ctx.arc(0, 0, shieldRadius, startAngle, endAngle);
          ctx.stroke();

          ctx.shadowBlur = 0;
          ctx.strokeStyle = `rgba(255,255,255,${0.7 + glowIntensity * 0.3})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, shieldRadius, startAngle, endAngle);
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(0,0,0,0.08)';
          ctx.lineWidth = shieldThickness - 6;
          ctx.beginPath();
          ctx.arc(0, 0, shieldRadius, startAngle, endAngle);
          ctx.stroke();
        }
        ctx.restore();
      };

      ['up', 'down', 'left', 'right'].forEach(dir => drawArcShield(dir, shieldsRef.current[dir]));

      // Player
      const currentPulse = pulseRef.current;
      const pulsedRadius = playerRadius * currentPulse;
      
      ctx.save();
      ctx.translate(centerX, centerY);
      
      if (currentPulse > 1.05) {
        ctx.shadowColor = colors.player;
        ctx.shadowBlur = 50 * (currentPulse - 1);
        ctx.strokeStyle = colors.player;
        ctx.lineWidth = 2;
        ctx.globalAlpha = (currentPulse - 1) * 2;
        ctx.beginPath();
        ctx.arc(0, 0, pulsedRadius + 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      
      ctx.fillStyle = colors.player;
      ctx.beginPath();
      ctx.arc(0, 0, pulsedRadius, 0, Math.PI * 2);
      ctx.fill();

      const gradient = ctx.createRadialGradient(-pulsedRadius * 0.3, -pulsedRadius * 0.3, 0, 0, 0, pulsedRadius);
      gradient.addColorStop(0, 'rgba(255,255,255,0.4)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, pulsedRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Projectiles
      const currentTime = gameState.currentTime || 0;
      gameState.activeNotes.forEach(note => {
        if (note.exploded) return;
        const progress = (currentTime - (note.time - APPROACH_TIME)) / APPROACH_TIME;
        if (progress < 0 || progress > 1.5) return;
        
        const distance = 350 * (1 - progress);
        let x = centerX, y = centerY;
        switch (note.direction) {
          case 'up': y = centerY - distance; break;
          case 'down': y = centerY + distance; break;
          case 'left': x = centerX - distance; break;
          case 'right': x = centerX + distance; break;
        }

        const scale = 0.6 + progress * 0.4;
        const alpha = progress < 0.1 ? progress * 10 : 1;

        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = alpha;
        ctx.scale(scale, scale);

        let rotation = 0;
        switch (note.direction) {
          case 'up': rotation = Math.PI; break;
          case 'down': rotation = 0; break;
          case 'left': rotation = Math.PI / 2; break;
          case 'right': rotation = -Math.PI / 2; break;
        }
        ctx.rotate(rotation);

        // Trail
        const trailGradient = ctx.createLinearGradient(0, 0, 0, -100);
        trailGradient.addColorStop(0, colors.projectile);
        trailGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = trailGradient;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-4, -100);
        ctx.lineTo(4, -100);
        ctx.lineTo(8, 0);
        ctx.closePath();
        ctx.fill();

        // Arrow
        ctx.shadowColor = colors.projectile;
        ctx.shadowBlur = 15;
        ctx.fillStyle = colors.projectile;
        ctx.beginPath();
        ctx.moveTo(0, 24);
        ctx.lineTo(-18, -4);
        ctx.lineTo(-8, -4);
        ctx.lineTo(-8, -24);
        ctx.lineTo(8, -24);
        ctx.lineTo(8, -4);
        ctx.lineTo(18, -4);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      });

      // Particles
      particlesRef.current.forEach(p => {
        ctx.save();
        if (p.type === 'spark' && p.trail && p.trail.length > 1) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * p.life;
          ctx.globalAlpha = p.life * 0.5;
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          p.trail.forEach(point => ctx.lineTo(point.x, point.y));
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        if (p.type === 'core' || p.type === 'explosion' || p.type === 'burst') {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 15;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.type === 'ember' ? 1 : p.life), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();

      // Screen flash
      if (screenFlashRef.current.active) {
        ctx.save();
        ctx.fillStyle = screenFlashRef.current.color;
        ctx.globalAlpha = screenFlashRef.current.alpha;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
  }, [colors, getCanvasCenter, gameState.currentTime, gameState.activeNotes, gameState.shields]);

  // Stats calculations
  const getHitCounts = () => hitCountsRef.current;
  
  const calculateAccuracy = () => {
    const counts = getHitCounts();
    const totalHits = counts.perfect + counts.good + counts.miss;
    if (totalHits === 0) return 100;
    const earnedPoints = (counts.perfect * 100) + (counts.good * 50);
    const maxPoints = totalHits * 100;
    return Math.round((earnedPoints / maxPoints) * 100);
  };

  // Star calculation (0-5 stars)
  const calculateStars = (accuracy, maxCombo, totalNotes, misses) => {
    const fullCombo = misses === 0;
    const allPerfect = hitCountsRef.current.good === 0 && misses === 0;
    
    if (allPerfect && fullCombo) return 5;
    if (fullCombo && accuracy >= 90) return 5;
    if (accuracy >= 95) return 4.5;
    if (accuracy >= 90 || fullCombo) return 4;
    if (accuracy >= 80) return 3.5;
    if (accuracy >= 70) return 3;
    if (accuracy >= 60) return 2.5;
    if (accuracy >= 50) return 2;
    if (accuracy >= 40) return 1.5;
    if (accuracy >= 30) return 1;
    return 0.5;
  };

  // Title based on performance
  const getTitle = (accuracy, maxCombo, totalNotes, misses) => {
    const fullCombo = misses === 0;
    const allPerfect = hitCountsRef.current.good === 0 && misses === 0;
    const perfectRatio = hitCountsRef.current.perfect / totalNotes;
    
    if (allPerfect && fullCombo) return { text: "FLAWLESS", sub: "Absolute Perfection!", color: '#00ffff' };
    if (fullCombo && accuracy >= 95) return { text: "LEGENDARY", sub: "Full Combo Master!", color: '#ff00ff' };
    if (fullCombo) return { text: "UNSTOPPABLE", sub: "Full Combo!", color: '#ffd700' };
    if (accuracy >= 95) return { text: "INCREDIBLE", sub: "So close to perfection!", color: '#00ff88' };
    if (accuracy >= 90) return { text: "AMAZING", sub: "You're on fire!", color: '#00ff00' };
    if (accuracy >= 80) return { text: "GREAT", sub: "Solid performance!", color: '#88ff00' };
    if (accuracy >= 70) return { text: "GOOD", sub: "Nice work!", color: '#ffcc00' };
    if (accuracy >= 60) return { text: "NOT BAD", sub: "Keep practicing!", color: '#ffaa00' };
    if (accuracy >= 50) return { text: "OKAY", sub: "You can do better!", color: '#ff8800' };
    if ((gameState.health ?? 100) <= 0) return { text: "FAILED", sub: "Try again!", color: '#ff0000' };
    return { text: "TRY AGAIN", sub: "Practice makes perfect!", color: '#ff4444' };
  };

  const hitResultDisplay = lastHitResultRef.current;
  const hitResultAge = hitResultDisplay ? performance.now() - hitResultDisplay.time : 1000;
  const hitCounts = getHitCounts();
  const accuracy = calculateAccuracy();
  const totalNotes = gameState.beatmap?.notes?.length || 0;
  const stars = calculateStars(accuracy, gameState.maxCombo, totalNotes, hitCounts.miss);
  const titleInfo = getTitle(accuracy, gameState.maxCombo, totalNotes, hitCounts.miss);

  // Star component
  const Star = ({ filled, half, index, delay }) => (
    <div style={{
      display: 'inline-block',
      fontSize: '50px',
      color: filled ? '#ffd700' : half ? '#ffd700' : 'rgba(255,255,255,0.2)',
      textShadow: filled || half ? '0 0 20px rgba(255,215,0,0.8)' : 'none',
      transform: resultsAnimationStep >= 2 ? 'scale(1) rotate(0deg)' : 'scale(0) rotate(-180deg)',
      opacity: resultsAnimationStep >= 2 ? 1 : 0,
      transition: `all 0.4s ease-out ${delay}s`,
      position: 'relative'
    }}>
      {half ? (
        <span style={{ position: 'relative' }}>
          <span style={{ color: 'rgba(255,255,255,0.2)' }}>★</span>
          <span style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: '50%',
            overflow: 'hidden',
            color: '#ffd700',
            textShadow: '0 0 20px rgba(255,215,0,0.8)'
          }}>★</span>
        </span>
      ) : (
        '★'
      )}
    </div>
  );

  return (
    <div style={{ 
      flex: 1, 
      background: colors.background, 
      position: 'relative',
      overflow: 'hidden',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      {gameState.videoFile && (
        <video
          src={gameState.videoFile}
          style={{
            position: 'absolute',
            top: 0, left: 0,
            width: '100%', height: '100%',
            objectFit: 'cover',
            zIndex: 0,
            opacity: 0.15,
            filter: 'blur(8px)'
          }}
          muted loop autoPlay
        />
      )}

      {gameState.beatmap?.audioFile && (
        <audio ref={audioRef} src={gameState.beatmap.audioFile} preload="auto" />
      )}

      {/* Top UI */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0,
        padding: '20px 30px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        zIndex: 10,
        pointerEvents: 'none'
      }}>
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center', pointerEvents: 'auto' }}>
          <button onClick={onBack} style={{
            padding: '12px 20px',
            background: '#000', color: '#fff',
            border: 'none', cursor: 'pointer',
            fontSize: '14px', fontWeight: 'bold', letterSpacing: '1px'
          }}>✕ EXIT</button>
          
          <div style={{
            background: 'rgba(255,255,255,0.95)',
            padding: '12px 20px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
          }}>
            <div style={{ fontWeight: 'bold', fontSize: '16px' }}>
              {gameState.beatmap?.metadata?.title || 'Unknown'}
            </div>
            <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>
              {gameState.beatmap?.metadata?.artist || 'Unknown Artist'}
            </div>
          </div>
        </div>

        <div style={{
          background: '#000', color: '#fff',
          padding: '15px 25px',
          minWidth: '200px', textAlign: 'right'
        }}>
          <div style={{
            fontSize: '36px', fontWeight: 'bold',
            fontVariantNumeric: 'tabular-nums', letterSpacing: '1px'
          }}>{gameState.score.toLocaleString()}</div>
          <div style={{
            fontSize: '12px', opacity: 0.6, marginTop: '4px',
            display: 'flex', justifyContent: 'flex-end', gap: '15px'
          }}>
            <span>COMBO {gameState.combo}x</span>
            <span>{accuracy}%</span>
          </div>
        </div>
      </div>

      {/* Health Bar */}
      <div style={{ position: 'absolute', top: '100px', right: '30px', width: '200px', zIndex: 10 }}>
        <div style={{ height: '8px', background: 'rgba(0,0,0,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${gameState.health ?? 100}%`,
            background: (gameState.health ?? 100) > 50 
              ? 'linear-gradient(90deg, #00cc00, #00ff00)' 
              : (gameState.health ?? 100) > 25
                ? 'linear-gradient(90deg, #ffaa00, #ffcc00)'
                : 'linear-gradient(90deg, #ff0000, #ff4400)',
            transition: 'width 0.15s ease-out',
            borderRadius: '4px'
          }} />
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={1200}
        height={800}
        style={{
          position: 'absolute',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          maxWidth: '100%', maxHeight: '100%',
          zIndex: 1
        }}
      />

      {/* Hit Result */}
      {hitResultAge < 400 && hitResultDisplay && (
        <div style={{
          position: 'absolute',
          top: '40%', left: '50%',
          transform: `translate(-50%, -50%) scale(${1 + (1 - hitResultAge / 400) * 0.5})`,
          zIndex: 10, pointerEvents: 'none',
          opacity: Math.max(0, 1 - hitResultAge / 400),
          textAlign: 'center'
        }}>
          <div style={{
            fontSize: '42px', fontWeight: 900, letterSpacing: '6px',
            color: { 'PERFECT': '#00ff88', 'GOOD': '#ffcc00', 'MISS': '#ff0000' }[hitResultDisplay.type],
            textShadow: `0 0 30px ${{ 'PERFECT': 'rgba(0,255,136,0.8)', 'GOOD': 'rgba(255,204,0,0.8)', 'MISS': 'rgba(255,0,0,0.8)' }[hitResultDisplay.type]}`
          }}>{hitResultDisplay.type}</div>
        </div>
      )}

      {/* Combo */}
      {gameState.combo > 0 && (
        <div style={{
          position: 'absolute',
          bottom: '80px', left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10, textAlign: 'center', pointerEvents: 'none'
        }}>
          <div style={{
            fontSize: gameState.combo >= 100 ? '100px' : gameState.combo >= 50 ? '85px' : gameState.combo >= 20 ? '70px' : '60px',
            fontWeight: 900,
            color: gameState.combo >= 100 ? '#ff00ff' : gameState.combo >= 50 ? '#ffd700' : gameState.combo >= 20 ? '#00ff88' : gameState.combo >= 10 ? '#00ccff' : '#000',
            textShadow: gameState.combo >= 10 ? `0 0 30px ${gameState.combo >= 100 ? 'rgba(255,0,255,0.8)' : gameState.combo >= 50 ? 'rgba(255,215,0,0.8)' : 'rgba(0,255,136,0.6)'}` : 'none',
            transition: 'all 0.1s ease-out'
          }}>{gameState.combo}</div>
          <div style={{ fontSize: '14px', fontWeight: 'bold', letterSpacing: '8px', color: 'rgba(0,0,0,0.4)', marginTop: '-5px' }}>COMBO</div>
        </div>
      )}

      <div style={{
        position: 'absolute',
        bottom: '20px', left: '20px',
        fontSize: '11px', color: 'rgba(0,0,0,0.25)', zIndex: 10, letterSpacing: '1px'
      }}>HOLD ↑↓←→ or WASD to block • ESC to pause</div>

      {/* Pause Screen */}
      {isPaused && !showResults && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'rgba(0,0,0,0.9)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 100, backdropFilter: 'blur(15px)'
        }}>
          <h1 style={{
            fontSize: '100px', fontWeight: 900, color: '#fff',
            letterSpacing: '15px', marginBottom: '60px',
            textShadow: '0 0 50px rgba(255,255,255,0.3)'
          }}>PAUSED</h1>
          
          <div style={{ display: 'flex', gap: '25px' }}>
            <button onClick={() => setIsPaused(false)} style={{
              padding: '20px 60px', fontSize: '18px', fontWeight: 'bold',
              background: '#fff', color: '#000', border: 'none', cursor: 'pointer', letterSpacing: '3px'
            }}>RESUME</button>
            <button onClick={onBack} style={{
              padding: '20px 60px', fontSize: '18px', fontWeight: 'bold',
              background: 'transparent', color: '#fff', border: '2px solid #fff', cursor: 'pointer', letterSpacing: '3px'
            }}>QUIT</button>
          </div>
        </div>
      )}

      {/* ========== NEW RESULTS SCREEN ========== */}
      {showResults && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(20,20,30,0.98) 100%)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 100, backdropFilter: 'blur(25px)'
        }}>
          {/* Title */}
          <div style={{
            transform: resultsAnimationStep >= 1 ? 'translateY(0) scale(1)' : 'translateY(-50px) scale(0.8)',
            opacity: resultsAnimationStep >= 1 ? 1 : 0,
            transition: 'all 0.5s ease-out',
            textAlign: 'center',
            marginBottom: '20px'
          }}>
            <div style={{
              fontSize: '72px',
              fontWeight: 900,
              color: titleInfo.color,
              letterSpacing: '8px',
              textShadow: `0 0 60px ${titleInfo.color}80, 0 0 100px ${titleInfo.color}40`
            }}>{titleInfo.text}</div>
            <div style={{
              fontSize: '18px',
              color: 'rgba(255,255,255,0.6)',
              letterSpacing: '3px',
              marginTop: '10px'
            }}>{titleInfo.sub}</div>
          </div>

          {/* Stars */}
          <div style={{ marginBottom: '40px', display: 'flex', gap: '10px' }}>
            {[1, 2, 3, 4, 5].map(i => (
              <Star 
                key={i}
                filled={i <= Math.floor(stars)}
                half={i === Math.ceil(stars) && stars % 1 !== 0}
                index={i}
                delay={i * 0.1}
              />
            ))}
          </div>

          {/* Song Info */}
          <div style={{
            transform: resultsAnimationStep >= 3 ? 'translateY(0)' : 'translateY(20px)',
            opacity: resultsAnimationStep >= 3 ? 1 : 0,
            transition: 'all 0.4s ease-out 0.2s',
            fontSize: '16px',
            color: 'rgba(255,255,255,0.5)',
            letterSpacing: '2px',
            marginBottom: '40px'
          }}>
            {gameState.beatmap?.metadata?.title} — {gameState.beatmap?.metadata?.artist}
          </div>

          {/* Stats Cards */}
          <div style={{
            display: 'flex',
            gap: '20px',
            marginBottom: '40px',
            transform: resultsAnimationStep >= 3 ? 'translateY(0)' : 'translateY(30px)',
            opacity: resultsAnimationStep >= 3 ? 1 : 0,
            transition: 'all 0.5s ease-out 0.3s'
          }}>
            {[
              { label: 'SCORE', value: gameState.score.toLocaleString(), color: '#fff' },
              { label: 'MAX COMBO', value: `${gameState.maxCombo}x`, color: hitCounts.miss === 0 ? '#ffd700' : '#fff' },
              { label: 'ACCURACY', value: `${accuracy}%`, color: accuracy >= 90 ? '#00ff88' : '#fff' }
            ].map((stat, i) => (
              <div key={stat.label} style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '12px',
                padding: '25px 40px',
                textAlign: 'center',
                border: '1px solid rgba(255,255,255,0.1)',
                minWidth: '160px'
              }}>
                <div style={{ fontSize: '36px', fontWeight: 'bold', color: stat.color }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', letterSpacing: '2px', marginTop: '8px' }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Hit Breakdown */}
          <div style={{
            display: 'flex',
            gap: '50px',
            marginBottom: '50px',
            transform: resultsAnimationStep >= 4 ? 'translateY(0)' : 'translateY(20px)',
            opacity: resultsAnimationStep >= 4 ? 1 : 0,
            transition: 'all 0.4s ease-out 0.4s'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#00ff88' }}>{hitCounts.perfect}</div>
              <div style={{ fontSize: '11px', color: '#00ff88', letterSpacing: '2px' }}>PERFECT</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ffcc00' }}>{hitCounts.good}</div>
              <div style={{ fontSize: '11px', color: '#ffcc00', letterSpacing: '2px' }}>GOOD</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ff4444' }}>{hitCounts.miss}</div>
              <div style={{ fontSize: '11px', color: '#ff4444', letterSpacing: '2px' }}>MISS</div>
            </div>
          </div>

          {/* Progress Visualization */}
          <div style={{
            width: '450px',
            marginBottom: '40px',
            transform: resultsAnimationStep >= 4 ? 'scaleX(1)' : 'scaleX(0)',
            opacity: resultsAnimationStep >= 4 ? 1 : 0,
            transition: 'all 0.6s ease-out 0.5s'
          }}>
            <div style={{
              height: '12px',
              background: 'rgba(255,255,255,0.1)',
              borderRadius: '6px',
              overflow: 'hidden',
              display: 'flex'
            }}>
              <div style={{ width: `${(hitCounts.perfect / totalNotes) * 100}%`, background: 'linear-gradient(90deg, #00cc88, #00ff88)', transition: 'width 0.8s ease-out 0.6s' }} />
              <div style={{ width: `${(hitCounts.good / totalNotes) * 100}%`, background: 'linear-gradient(90deg, #ccaa00, #ffcc00)', transition: 'width 0.8s ease-out 0.7s' }} />
              <div style={{ width: `${(hitCounts.miss / totalNotes) * 100}%`, background: 'linear-gradient(90deg, #cc4444, #ff4444)', transition: 'width 0.8s ease-out 0.8s' }} />
            </div>
          </div>

          {/* Continue Button */}
          <button
            onClick={onBack}
            style={{
              padding: '20px 80px',
              fontSize: '18px',
              fontWeight: 'bold',
              background: '#fff',
              color: '#000',
              border: 'none',
              cursor: 'pointer',
              letterSpacing: '3px',
              borderRadius: '4px',
              transform: resultsAnimationStep >= 5 ? 'translateY(0)' : 'translateY(20px)',
              opacity: resultsAnimationStep >= 5 ? 1 : 0,
              transition: 'all 0.4s ease-out 0.6s'
            }}
          >
            CONTINUE
          </button>
          
          <div style={{
            marginTop: '20px',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.3)',
            letterSpacing: '2px',
            transform: resultsAnimationStep >= 5 ? 'translateY(0)' : 'translateY(10px)',
            opacity: resultsAnimationStep >= 5 ? 0.5 : 0,
            transition: 'all 0.4s ease-out 0.7s'
          }}>
            PRESS SPACE OR ENTER
          </div>
        </div>
      )}
    </div>
  );
};

export default GameScreen;