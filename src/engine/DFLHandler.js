// src/engine/DFLHandler.js
import JSZip from 'jszip';

export class DFLHandler {
  constructor() {
    this.levels = [];
  }

  // Parse a DFL file from base64 data
  async parseDFLFromBase64(base64Data, fileName, isPreinstalled = false) {
    try {
      // Convert base64 to array buffer
      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      const zip = new JSZip();
      const contents = await zip.loadAsync(bytes);
      
      return await this.parseDFLContents(contents, fileName, isPreinstalled);
    } catch (error) {
      console.error('Failed to parse DFL from base64:', error);
      throw error;
    }
  }

  // Parse a DFL file from a File object (for browser file input)
  async parseDFLFromFile(file) {
    try {
      const zip = new JSZip();
      const contents = await zip.loadAsync(file);
      
      return await this.parseDFLContents(contents, file.name, false);
    } catch (error) {
      console.error('Failed to parse DFL from file:', error);
      throw error;
    }
  }

  // Parse DFL contents from JSZip
  async parseDFLContents(contents, fileName, isPreinstalled) {
    // Find and parse level.json
    const levelJsonFile = contents.file('level.json');
    if (!levelJsonFile) {
      throw new Error('Invalid DFL: Missing level.json');
    }
    
    const levelJsonText = await levelJsonFile.async('text');
    const levelData = JSON.parse(levelJsonText);
    
    // Validate
    const validation = this.validateDFL(levelData);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Find audio file
    let audioFile = null;
    let audioFileName = null;
    const audioExtensions = ['.mp3', '.ogg', '.wav', '.m4a', '.flac'];
    
    for (const [filename, zipEntry] of Object.entries(contents.files)) {
      if (zipEntry.dir) continue;
      
      const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
      if (audioExtensions.includes(ext)) {
        const audioBlob = await zipEntry.async('blob');
        const mimeType = this.getAudioMimeType(ext);
        const audioWithType = new Blob([audioBlob], { type: mimeType });
        audioFile = URL.createObjectURL(audioWithType);
        audioFileName = filename;
        break;
      }
    }

    // Find video file (optional)
    let videoFile = null;
    let videoFileName = null;
    const videoExtensions = ['.mp4', '.webm', '.mov'];
    
    for (const [filename, zipEntry] of Object.entries(contents.files)) {
      if (zipEntry.dir) continue;
      
      const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
      if (videoExtensions.includes(ext)) {
        const videoBlob = await zipEntry.async('blob');
        const mimeType = this.getVideoMimeType(ext);
        const videoWithType = new Blob([videoBlob], { type: mimeType });
        videoFile = URL.createObjectURL(videoWithType);
        videoFileName = filename;
        break;
      }
    }

    // Find cover image (optional)
    let coverImage = null;
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    
    for (const [filename, zipEntry] of Object.entries(contents.files)) {
      if (zipEntry.dir) continue;
      if (filename.toLowerCase().includes('cover')) {
        const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
        if (imageExtensions.includes(ext)) {
          const imageBlob = await zipEntry.async('blob');
          coverImage = URL.createObjectURL(imageBlob);
          break;
        }
      }
    }

    const level = {
      id: `level-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fileName: fileName,
      metadata: levelData.metadata,
      colors: levelData.colors || this.getDefaultColors(),
      notes: levelData.notes,
      audioFile,
      audioFileName,
      videoFile,
      videoFileName,
      coverImage,
      isPreinstalled,
      version: levelData.version || '1.0'
    };

    return level;
  }

  // Convert a File to base64 for saving
  async fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Get MIME type for audio files
  getAudioMimeType(ext) {
    const mimeTypes = {
      '.mp3': 'audio/mpeg',
      '.ogg': 'audio/ogg',
      '.wav': 'audio/wav',
      '.m4a': 'audio/mp4',
      '.flac': 'audio/flac'
    };
    return mimeTypes[ext] || 'audio/mpeg';
  }

  // Get MIME type for video files
  getVideoMimeType(ext) {
    const mimeTypes = {
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime'
    };
    return mimeTypes[ext] || 'video/mp4';
  }

  // Get default colors
  getDefaultColors() {
    return {
      player: '#000000',
      shieldUp: '#000000',
      shieldDown: '#000000',
      shieldLeft: '#000000',
      shieldRight: '#000000',
      background: '#f5f5f5',
      projectile: '#000000'
    };
  }

  // Validate DFL structure
  validateDFL(jsonData) {
    if (!jsonData.metadata) {
      return { valid: false, error: 'Missing metadata' };
    }
    if (!jsonData.metadata.title) {
      return { valid: false, error: 'Missing metadata.title' };
    }
    if (!jsonData.notes) {
      return { valid: false, error: 'Missing notes' };
    }
    if (!Array.isArray(jsonData.notes)) {
      return { valid: false, error: 'Notes must be an array' };
    }

    // Validate note structure
    for (let i = 0; i < jsonData.notes.length; i++) {
      const note = jsonData.notes[i];
      if (typeof note.time !== 'number') {
        return { valid: false, error: `Note ${i}: missing or invalid 'time'` };
      }
      if (!['up', 'down', 'left', 'right'].includes(note.direction)) {
        return { valid: false, error: `Note ${i}: invalid direction '${note.direction}'` };
      }
    }

    return { valid: true };
  }

  // Clean up blob URLs
  cleanupLevel(level) {
    if (level.audioFile) URL.revokeObjectURL(level.audioFile);
    if (level.videoFile) URL.revokeObjectURL(level.videoFile);
    if (level.coverImage) URL.revokeObjectURL(level.coverImage);
  }
}

// Built-in tutorial level (fallback if no preinstalled levels)
export const TUTORIAL_LEVEL = {
  id: 'tutorial',
  fileName: 'tutorial.dfl',
  metadata: {
    title: "Tutorial",
    artist: "Deflect",
    creator: "System",
    difficulty: "Easy"
  },
  colors: {
    player: '#000000',
    shieldUp: '#000000',
    shieldDown: '#000000',
    shieldLeft: '#000000',
    shieldRight: '#000000',
    background: '#f5f5f5',
    projectile: '#000000'
  },
  audioFile: null,
  videoFile: null,
  isPreinstalled: true,
  notes: [
    { time: 2000, direction: 'up' },
    { time: 2500, direction: 'right' },
    { time: 3000, direction: 'down' },
    { time: 3500, direction: 'left' },
    { time: 4000, direction: 'up' },
    { time: 4300, direction: 'right' },
    { time: 4600, direction: 'down' },
    { time: 4900, direction: 'left' },
    { time: 5200, direction: 'up' },
    { time: 5500, direction: 'right' },
    { time: 5800, direction: 'left' },
    { time: 6100, direction: 'down' },
  ]
};

export default DFLHandler;