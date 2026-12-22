import { FRAME_MAX_CHARS, FRAME_MAX_SIDE, fitWithin } from '../frames';

// Native modules are not needed for the size math (jest hoists these above the import).
jest.mock('expo-file-system', () => ({ File: class {} }));
jest.mock('expo-video-thumbnails', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));

describe('fitWithin: AI coach frames are shrunk before upload', () => {
  it('shrinks a 4K frame to the max side and keeps the shape', () => {
    expect(fitWithin(3840, 2160)).toEqual({ width: FRAME_MAX_SIDE, height: 720 });
    expect(fitWithin(2160, 3840)).toEqual({ width: 720, height: FRAME_MAX_SIDE });
  });

  it('leaves small frames alone and never enlarges', () => {
    expect(fitWithin(1280, 720)).toBeNull();
    expect(fitWithin(640, 480)).toBeNull();
    expect(fitWithin(0, 0)).toBeNull();
  });

  it('stays under the server limit', () => {
    expect(FRAME_MAX_CHARS).toBeLessThan(700_000); // MAX_FRAME_CHARS in supabase/functions/ai-coach
  });
});
