// Beatmap format for Deflect
// This can be easily exported/imported as JSON

export const TIMING_WINDOWS = {
  PERFECT: 50,   // ms
  GOOD: 100,     // ms
  MISS: 150      // ms
};

export const APPROACH_TIME = 1500; // Time for triangle to reach center (ms)

export const SAMPLE_BEATMAP = {
  metadata: {
    title: "Tutorial Pattern",
    artist: "Deflect",
    bpm: 120,
    difficulty: "Normal",
    creator: "System"
  },
  audioFile: null, // Path to audio file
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
    { time: 6400, direction: 'up' },
    { time: 6700, direction: 'left' },
    { time: 7000, direction: 'right' },
    { time: 7300, direction: 'down' },
    { time: 7600, direction: 'up' },
    { time: 7750, direction: 'right' },
    { time: 7900, direction: 'down' },
    { time: 8050, direction: 'left' },
    { time: 8200, direction: 'up' },
    { time: 8350, direction: 'down' },
    { time: 8500, direction: 'right' },
    { time: 8650, direction: 'left' },
  ]
};

// Export beatmap to JSON
export function exportBeatmap(beatmap) {
  return JSON.stringify(beatmap, null, 2);
}

// Import beatmap from JSON
export function importBeatmap(jsonString) {
  try {
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('Failed to parse beatmap:', error);
    return null;
  }
}

// Load beatmap from file path (for Electron)
export async function loadBeatmapFromFile(filePath) {
  // This will be implemented when we add file system access
  console.log('Loading beatmap from:', filePath);
  return SAMPLE_BEATMAP;
}