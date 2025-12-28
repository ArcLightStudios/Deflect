import { TIMING_WINDOWS, APPROACH_TIME } from './Beatmap';

export class GameEngine {
  constructor(beatmap) {
    this.beatmap = beatmap;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.currentTime = 0;
    this.activeNotes = [];
    this.hitResults = [];
    this.shields = { up: false, down: false, left: false, right: false };
  }

  update(deltaTime) {
    this.currentTime += deltaTime;
    
    // Spawn new notes
    this.spawnNotes();
    
    // Update active notes
    this.updateActiveNotes();
    
    // Check for missed notes
    this.checkMissedNotes();
  }

  spawnNotes() {
    const notesToSpawn = this.beatmap.notes.filter(note => 
      note.time - APPROACH_TIME <= this.currentTime && 
      note.time - APPROACH_TIME > this.currentTime - 16 &&
      !this.activeNotes.find(n => n.time === note.time && n.direction === note.direction)
    );

    notesToSpawn.forEach(note => {
      this.activeNotes.push({ ...note, hit: false });
    });
  }

  updateActiveNotes() {
    this.activeNotes = this.activeNotes.filter(note => 
      note.time > this.currentTime - 1000
    );
  }

  checkMissedNotes() {
    this.activeNotes.forEach(note => {
      if (note.time < this.currentTime - TIMING_WINDOWS.MISS && !note.hit) {
        this.combo = 0;
        this.hitResults.push({ 
          type: 'MISS', 
          time: this.currentTime, 
          direction: note.direction 
        });
        note.hit = true;
      }
    });

    // Keep only last 5 hit results
    if (this.hitResults.length > 5) {
      this.hitResults = this.hitResults.slice(-5);
    }
  }

  activateShield(direction) {
    this.shields[direction] = true;
    
    // Check for hits
    const notesToCheck = this.activeNotes.filter(note => 
      note.direction === direction && !note.hit
    );

    notesToCheck.forEach(note => {
      const timeDiff = Math.abs(this.currentTime - note.time);
      
      if (timeDiff <= TIMING_WINDOWS.PERFECT) {
        this.score += 300 * (this.combo + 1);
        this.combo += 1;
        this.hitResults.push({ 
          type: 'PERFECT', 
          time: this.currentTime, 
          direction 
        });
        note.hit = true;
      } else if (timeDiff <= TIMING_WINDOWS.GOOD) {
        this.score += 100 * (this.combo + 1);
        this.combo += 1;
        this.hitResults.push({ 
          type: 'GOOD', 
          time: this.currentTime, 
          direction 
        });
        note.hit = true;
      } else if (timeDiff <= TIMING_WINDOWS.MISS) {
        this.combo = 0;
        this.hitResults.push({ 
          type: 'MISS', 
          time: this.currentTime, 
          direction 
        });
        note.hit = true;
      }
    });

    this.maxCombo = Math.max(this.maxCombo, this.combo);
  }

  deactivateShield(direction) {
    this.shields[direction] = false;
  }

  isGameOver() {
    const lastNoteTime = Math.max(...this.beatmap.notes.map(n => n.time));
    return this.currentTime > lastNoteTime + 2000;
  }

  getState() {
    return {
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      currentTime: this.currentTime,
      activeNotes: this.activeNotes,
      hitResults: this.hitResults,
      shields: this.shields
    };
  }
}