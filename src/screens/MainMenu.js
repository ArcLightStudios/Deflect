// src/screens/MainMenu.js
import React, { useEffect, useRef, useState } from 'react';
import useDiscord from '../hooks/useDiscord';

const buttonStyle = {
  padding: '15px 40px',
  fontSize: '24px',
  fontWeight: 'bold',
  letterSpacing: '2px',
  background: '#000',
  color: '#fff',
  border: 'none',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  minWidth: '280px',
  position: 'relative',
  zIndex: 10
};

const MainMenu = ({ onPlay, onSettings, onEditor }) => {
  const canvasRef = useRef(null);
  const dotsRef = useRef([]);
  const mouseRef = useRef({ x: 0, y: 0 });
  const animationRef = useRef(null);
  
  // Discord integration
  const { 
    user, 
    isConnected, 
    isLoading, 
    hasLoggedInBefore, 
    isElectron,
    login, 
    logout,
    setMainMenuActivity 
  } = useDiscord();

  const [showUserMenu, setShowUserMenu] = useState(false);

  // Set Discord activity when on main menu
  useEffect(() => {
    if (isConnected) {
      setMainMenuActivity();
    }
  }, [isConnected, setMainMenuActivity]);

  // Get welcome message
  const getWelcomeMessage = () => {
    if (isLoading) return '';
    
    if (user) {
      const name = user.displayName || user.username;
      if (hasLoggedInBefore) {
        return `Welcome Back, ${name}!`;
      } else {
        return `Welcome, ${name}!`;
      }
    }
    return '';
  };

  // Get user avatar URL
  const getAvatarUrl = () => {
    if (!user || !user.avatar) return null;
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64`;
  };

  // Background animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const createDots = () => {
      const dots = [];
      const numDots = 80;

      for (let i = 0; i < numDots; i++) {
        dots.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          baseX: 0,
          baseY: 0,
          size: Math.random() * 4 + 1,
          speedX: (Math.random() - 0.5) * 0.5,
          speedY: (Math.random() - 0.5) * 0.5,
          opacity: Math.random() * 0.5 + 0.1,
          parallaxFactor: Math.random() * 0.5 + 0.5
        });
        dots[i].baseX = dots[i].x;
        dots[i].baseY = dots[i].y;
      }

      for (let i = 0; i < 15; i++) {
        dots.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          baseX: 0,
          baseY: 0,
          size: Math.random() * 8 + 4,
          speedX: (Math.random() - 0.5) * 0.3,
          speedY: (Math.random() - 0.5) * 0.3,
          opacity: Math.random() * 0.15 + 0.05,
          parallaxFactor: Math.random() * 0.3 + 0.2
        });
        dots[dots.length - 1].baseX = dots[dots.length - 1].x;
        dots[dots.length - 1].baseY = dots[dots.length - 1].y;
      }

      return dots;
    };

    dotsRef.current = createDots();

    const handleMouseMove = (e) => {
      mouseRef.current = {
        x: (e.clientX - canvas.width / 2) / 50,
        y: (e.clientY - canvas.height / 2) / 50
      };
    };
    window.addEventListener('mousemove', handleMouseMove);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      dotsRef.current.forEach((dot) => {
        dot.x += dot.speedX;
        dot.y += dot.speedY;

        if (dot.x < -20) dot.x = canvas.width + 20;
        if (dot.x > canvas.width + 20) dot.x = -20;
        if (dot.y < -20) dot.y = canvas.height + 20;
        if (dot.y > canvas.height + 20) dot.y = -20;

        const parallaxX = mouseRef.current.x * dot.parallaxFactor;
        const parallaxY = mouseRef.current.y * dot.parallaxFactor;

        ctx.beginPath();
        ctx.arc(dot.x + parallaxX, dot.y + parallaxY, dot.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 0, 0, ${dot.opacity})`;
        ctx.fill();
      });

      dotsRef.current.forEach((dot, i) => {
        dotsRef.current.slice(i + 1).forEach((otherDot) => {
          const dx = dot.x - otherDot.x;
          const dy = dot.y - otherDot.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 120) {
            ctx.beginPath();
            ctx.moveTo(
              dot.x + mouseRef.current.x * dot.parallaxFactor,
              dot.y + mouseRef.current.y * dot.parallaxFactor
            );
            ctx.lineTo(
              otherDot.x + mouseRef.current.x * otherDot.parallaxFactor,
              otherDot.y + mouseRef.current.y * otherDot.parallaxFactor
            );
            const lineOpacity = (1 - distance / 120) * 0.1;
            ctx.strokeStyle = `rgba(0, 0, 0, ${lineOpacity})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        });
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const handleButtonHover = (e, isHovering) => {
    if (isHovering) {
      e.target.style.transform = 'scale(1.05)';
      e.target.style.boxShadow = '0 10px 40px rgba(0,0,0,0.3)';
    } else {
      e.target.style.transform = 'scale(1)';
      e.target.style.boxShadow = 'none';
    }
  };

  return (
    <div style={styles.container}>
      {/* Animated Background */}
      <canvas ref={canvasRef} style={styles.canvas} />

      {/* Gradient overlay */}
      <div style={styles.gradientOverlay} />

      {/* Discord User Section - Top Right */}
      {isElectron && (
        <div style={styles.discordSection}>
          {isLoading ? (
            <div style={styles.loadingContainer}>
              <div style={styles.loadingSpinner} />
            </div>
          ) : user ? (
            <div style={styles.userContainer}>
              {/* Welcome Message */}
              <div style={styles.welcomeMessage}>
                {getWelcomeMessage()}
              </div>
              
              {/* User Avatar & Menu */}
              <div 
                style={styles.avatarContainer}
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                {getAvatarUrl() ? (
                  <img 
                    src={getAvatarUrl()} 
                    alt={user.username}
                    style={styles.avatarImage}
                  />
                ) : (
                  <div style={styles.avatarPlaceholder}>
                    {(user.displayName || user.username)[0].toUpperCase()}
                  </div>
                )}
                
                {/* Connection indicator */}
                <div style={{
                  ...styles.connectionDot,
                  background: isConnected ? '#43b581' : '#747f8d'
                }} />
              </div>

              {/* Dropdown Menu */}
              {showUserMenu && (
                <div style={styles.userMenu}>
                  <div style={styles.userMenuHeader}>
                    <strong style={{ fontSize: '15px' }}>
                      {user.displayName || user.username}
                    </strong>
                    <span style={styles.userHandle}>
                      @{user.username}
                      {user.discriminator && user.discriminator !== '0' && `#${user.discriminator}`}
                    </span>
                  </div>
                  <div style={styles.menuDivider} />
                  <div style={styles.statusRow}>
                    <span style={{
                      ...styles.statusDot,
                      background: isConnected ? '#43b581' : '#747f8d'
                    }} />
                    {isConnected ? 'Discord Connected' : 'Discord Disconnected'}
                  </div>
                  <div style={styles.menuDivider} />
                  <button 
                    onClick={() => { 
                      logout(); 
                      setShowUserMenu(false); 
                    }}
                    style={styles.logoutButton}
                    onMouseOver={(e) => e.target.style.background = '#fee2e2'}
                    onMouseOut={(e) => e.target.style.background = 'transparent'}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : isConnected ? (
            // Discord is connected but no user data stored yet
            <button 
              onClick={login} 
              style={styles.connectButton}
              onMouseOver={(e) => {
                e.target.style.transform = 'scale(1.05)';
                e.target.style.boxShadow = '0 6px 20px rgba(88, 101, 242, 0.4)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = '0 4px 15px rgba(88, 101, 242, 0.3)';
              }}
            >
              <DiscordIcon />
              Connect Discord
            </button>
          ) : (
            // Discord not connected
            <div style={styles.discordStatus}>
              <DiscordIcon color="#747f8d" />
              <span style={{ color: '#747f8d', fontSize: '13px' }}>
                Discord not detected
              </span>
            </div>
          )}
        </div>
      )}

      {/* Title */}
      <h1 style={styles.title}>DEFLECT</h1>
      
      {/* Subtitle */}
      <p style={styles.subtitle}>RHYTHM DEFENSE</p>

      {/* Menu Buttons */}
      <div style={styles.buttonContainer}>
        <button 
          onClick={onPlay} 
          style={buttonStyle}
          onMouseOver={(e) => handleButtonHover(e, true)}
          onMouseOut={(e) => handleButtonHover(e, false)}
        >
          PLAY
        </button>
        <button 
          onClick={onSettings} 
          style={buttonStyle}
          onMouseOver={(e) => handleButtonHover(e, true)}
          onMouseOut={(e) => handleButtonHover(e, false)}
        >
          SETTINGS
        </button>
        <button 
          onClick={onEditor} 
          style={buttonStyle}
          onMouseOver={(e) => handleButtonHover(e, true)}
          onMouseOut={(e) => handleButtonHover(e, false)}
        >
          LEVEL EDITOR
        </button>
      </div>

      {/* Version */}
      <div style={styles.version}>BETA 1.0</div>

      {/* Controls hint */}
      <div style={styles.controlsHint}>
        USE ↑↓←→ OR WASD TO PLAY
      </div>

      {/* Click outside to close user menu */}
      {showUserMenu && (
        <div 
          style={styles.menuOverlay}
          onClick={() => setShowUserMenu(false)}
        />
      )}
    </div>
  );
};

// Discord Icon Component
const DiscordIcon = ({ color = 'currentColor', size = 20 }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 71 55" 
    fill={color}
    style={{ marginRight: '8px' }}
  >
    <path d="M60.1045 4.8978C55.5792 2.8214 50.7265 1.2916 45.6527 0.41542C45.5603 0.39851 45.468 0.440769 45.4204 0.525289C44.7963 1.6353 44.105 3.0834 43.6209 4.2216C38.1637 3.4046 32.7345 3.4046 27.3892 4.2216C26.905 3.0581 26.1886 1.6353 25.5617 0.525289C25.5141 0.443589 25.4218 0.40133 25.3294 0.41542C20.2584 1.2888 15.4057 2.8186 10.8776 4.8978C10.8384 4.9147 10.8048 4.9429 10.7825 4.9795C1.57795 18.7309 -0.943561 32.1443 0.293408 45.3914C0.299005 45.4562 0.335386 45.5182 0.385761 45.5576C6.45866 50.0174 12.3413 52.7249 18.1147 54.5195C18.2071 54.5477 18.305 54.5139 18.3638 54.4378C19.7295 52.5728 20.9469 50.6063 21.9907 48.5383C22.0523 48.4172 21.9935 48.2735 21.8676 48.2256C19.9366 47.4931 18.0979 46.6 16.3292 45.5858C16.1893 45.5041 16.1781 45.304 16.3068 45.2082C16.679 44.9293 17.0513 44.6391 17.4067 44.3461C17.471 44.2926 17.5606 44.2813 17.6362 44.3151C29.2558 49.6202 41.8354 49.6202 53.3179 44.3151C53.3935 44.2785 53.4831 44.2898 53.5502 44.3433C53.9057 44.6363 54.2779 44.9293 54.6529 45.2082C54.7816 45.304 54.7732 45.5041 54.6333 45.5858C52.8646 46.6197 51.0259 47.4931 49.0921 48.2228C48.9662 48.2707 48.9102 48.4172 48.9718 48.5383C50.0384 50.6034 51.2558 52.5699 52.5959 54.435C52.6519 54.5139 52.7526 54.5477 52.845 54.5195C58.6464 52.7249 64.529 50.0174 70.6019 45.5576C70.6551 45.5182 70.6887 45.459 70.6943 45.3942C72.1747 30.0791 68.2147 16.7757 60.1968 4.9823C60.1772 4.9429 60.1437 4.9147 60.1045 4.8978ZM23.7259 37.3253C20.2276 37.3253 17.3451 34.1136 17.3451 30.1693C17.3451 26.225 20.1717 23.0133 23.7259 23.0133C27.308 23.0133 30.1626 26.2532 30.1099 30.1693C30.1099 34.1136 27.2680 37.3253 23.7259 37.3253ZM47.3178 37.3253C43.8196 37.3253 40.9370 34.1136 40.9370 30.1693C40.9370 26.225 43.7636 23.0133 47.3178 23.0133C50.8999 23.0133 53.7545 26.2532 53.7017 30.1693C53.7017 34.1136 50.8999 37.3253 47.3178 37.3253Z"/>
  </svg>
);

const styles = {
  container: {
    flex: 1,
    background: '#f5f5f5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    height: '100%',
    minHeight: '100vh'
  },
  canvas: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none'
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'radial-gradient(circle at center, transparent 0%, rgba(245,245,245,0.8) 70%)',
    pointerEvents: 'none'
  },
  discordSection: {
    position: 'absolute',
    top: '20px',
    right: '25px',
    zIndex: 20
  },
  loadingContainer: {
    width: '48px',
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  loadingSpinner: {
    width: '28px',
    height: '28px',
    border: '3px solid #e0e0e0',
    borderTopColor: '#5865F2',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite'
  },
  userContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    position: 'relative'
  },
  welcomeMessage: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#1a1a1a',
    letterSpacing: '0.3px',
    background: 'rgba(255,255,255,0.85)',
    padding: '10px 18px',
    borderRadius: '25px',
    backdropFilter: 'blur(10px)',
    boxShadow: '0 2px 15px rgba(0,0,0,0.08)',
    border: '1px solid rgba(0,0,0,0.05)'
  },
  avatarContainer: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    cursor: 'pointer',
    position: 'relative',
    transition: 'transform 0.2s, box-shadow 0.2s',
    boxShadow: '0 4px 15px rgba(0,0,0,0.15)'
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '3px solid #fff'
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #5865F2, #7289DA)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '22px',
    fontWeight: 'bold',
    border: '3px solid #fff'
  },
  connectionDot: {
    position: 'absolute',
    bottom: '2px',
    right: '2px',
    width: '14px',
    height: '14px',
    borderRadius: '50%',
    border: '3px solid #f5f5f5'
  },
  userMenu: {
    position: 'absolute',
    top: '65px',
    right: '0',
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
    minWidth: '240px',
    overflow: 'hidden',
    zIndex: 100,
    border: '1px solid rgba(0,0,0,0.08)'
  },
  userMenuHeader: {
    padding: '16px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    background: 'linear-gradient(135deg, #f8f9fa, #fff)'
  },
  userHandle: {
    fontSize: '13px',
    color: '#666'
  },
  menuDivider: {
    height: '1px',
    background: '#eee'
  },
  statusRow: {
    padding: '12px 18px',
    fontSize: '13px',
    color: '#555',
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  statusDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%'
  },
  logoutButton: {
    width: '100%',
    padding: '14px 18px',
    border: 'none',
    background: 'transparent',
    textAlign: 'left',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#dc2626',
    fontWeight: '500',
    transition: 'background 0.2s'
  },
  connectButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '12px 22px',
    background: '#5865F2',
    color: '#fff',
    border: 'none',
    borderRadius: '25px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
    boxShadow: '0 4px 15px rgba(88, 101, 242, 0.3)'
  },
  discordStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    background: 'rgba(255,255,255,0.8)',
    borderRadius: '20px',
    backdropFilter: 'blur(10px)'
  },
  title: {
    fontSize: '72px',
    fontWeight: 900,
    letterSpacing: '8px',
    margin: '0 0 60px 0',
    color: '#000',
    position: 'relative',
    zIndex: 10,
    textShadow: '0 0 60px rgba(0,0,0,0.1)'
  },
  subtitle: {
    fontSize: '14px',
    letterSpacing: '6px',
    color: 'rgba(0,0,0,0.4)',
    marginTop: '-50px',
    marginBottom: '50px',
    position: 'relative',
    zIndex: 10
  },
  buttonContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    position: 'relative',
    zIndex: 10
  },
  version: {
    position: 'absolute',
    bottom: '20px',
    right: '25px',
    fontSize: '12px',
    color: 'rgba(0,0,0,0.25)',
    letterSpacing: '2px',
    zIndex: 10
  },
  controlsHint: {
    position: 'absolute',
    bottom: '20px',
    left: '25px',
    fontSize: '11px',
    color: 'rgba(0,0,0,0.25)',
    letterSpacing: '1px',
    zIndex: 10
  },
  menuOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 15
  }
};

// Add CSS keyframes for spinner
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = `
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `;
  if (!document.querySelector('#discord-spinner-styles')) {
    styleSheet.id = 'discord-spinner-styles';
    document.head.appendChild(styleSheet);
  }
}

export default MainMenu;