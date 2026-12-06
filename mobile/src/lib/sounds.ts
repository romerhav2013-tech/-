import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/**
 * Short beeps: countdown, phase changes and the random footwork rhythm.
 * Audio mixes with the athlete's music instead of stopping it.
 */
let player: AudioPlayer | null = null;

export async function initSounds() {
  try {
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
    player = createAudioPlayer(require('../../assets/sounds/beep.wav'));
  } catch {
    player = null;
  }
}

export function beep(enabled = true) {
  if (!enabled || !player) return;
  try {
    player.seekTo(0);
    player.play();
  } catch {
    /* ignore */
  }
}
