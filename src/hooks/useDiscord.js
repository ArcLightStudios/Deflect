// src/hooks/useDiscord.js
import { useState, useEffect, useCallback } from 'react';

const useDiscord = () => {
  const [user, setUser] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoggedInBefore, setHasLoggedInBefore] = useState(false);

  // Check if we're in Electron
  const isElectron = !!(window.electron?.isElectron);

  // Initialize - load stored user data
  useEffect(() => {
    const init = async () => {
      if (!isElectron || !window.discord) {
        setIsLoading(false);
        return;
      }

      try {
        // Check RPC connection
        const connected = await window.discord.isConnected();
        setIsConnected(connected);

        // Get stored user
        const storedUser = await window.discord.getUser();
        if (storedUser) {
          setUser(storedUser);
        }

        // Check if logged in before
        const loggedInBefore = await window.discord.hasLoggedInBefore();
        setHasLoggedInBefore(loggedInBefore);
      } catch (error) {
        console.error('Discord init error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    init();

    // Listen for RPC ready
    if (isElectron && window.discord) {
      const unsubscribeRpc = window.discord.onRpcReady(() => {
        setIsConnected(true);
      });

      // Listen for user update (after login)
      const unsubscribeUser = window.discord.onUserUpdate((userData) => {
        if (userData) {
          setUser(userData);
          setHasLoggedInBefore(true);
        }
      });

      return () => {
        if (unsubscribeRpc) unsubscribeRpc();
        if (unsubscribeUser) unsubscribeUser();
      };
    }
  }, [isElectron]);

  // Login with Discord
  const login = useCallback(async () => {
    if (!isElectron || !window.discord) return false;
    
    try {
      const userData = await window.discord.login();
      if (userData) {
        setUser(userData);
        setHasLoggedInBefore(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Discord login error:', error);
      return false;
    }
  }, [isElectron]);

  // Logout
  const logout = useCallback(async () => {
    if (!isElectron || !window.discord) return;
    
    await window.discord.logout();
    setUser(null);
  }, [isElectron]);

  // Update Discord Rich Presence
  const updateActivity = useCallback(async (activity) => {
    if (!isElectron || !window.discord) return;
    
    try {
      await window.discord.updateActivity(activity);
    } catch (error) {
      console.error('Update activity error:', error);
    }
  }, [isElectron]);

  // Preset activities
  const setMainMenuActivity = useCallback(() => {
    updateActivity({
      state: 'In Main Menu',
      details: 'Browsing levels',
      largeImageKey: 'deflect_logo',
      largeImageText: 'Deflect'
    });
  }, [updateActivity]);

  const setPlayingActivity = useCallback((levelName, difficulty) => {
    updateActivity({
      state: `Playing: ${levelName}`,
      details: `Difficulty: ${difficulty}`,
      largeImageKey: 'deflect_logo',
      largeImageText: 'Deflect',
      smallImageKey: 'playing',
      smallImageText: 'In Game',
      showTime: true
    });
  }, [updateActivity]);

  const setEditorActivity = useCallback((levelName) => {
    updateActivity({
      state: 'In Level Editor',
      details: levelName ? `Editing: ${levelName}` : 'Creating a new level',
      largeImageKey: 'deflect_logo',
      largeImageText: 'Deflect',
      smallImageKey: 'editing',
      smallImageText: 'Editing'
    });
  }, [updateActivity]);

  const setLevelSelectActivity = useCallback(() => {
    updateActivity({
      state: 'Selecting a Level',
      details: 'Deflect - Rhythm Defense',
      largeImageKey: 'deflect_logo',
      largeImageText: 'Deflect'
    });
  }, [updateActivity]);

  const setIdleActivity = useCallback(() => {
    updateActivity({
      state: 'Idle',
      details: 'Deflect - Rhythm Defense',
      largeImageKey: 'deflect_logo',
      largeImageText: 'Deflect'
    });
  }, [updateActivity]);

  return {
    user,
    isConnected,
    isLoading,
    hasLoggedInBefore,
    isElectron,
    login,
    logout,
    updateActivity,
    setMainMenuActivity,
    setPlayingActivity,
    setEditorActivity,
    setLevelSelectActivity,
    setIdleActivity
  };
};

export default useDiscord;