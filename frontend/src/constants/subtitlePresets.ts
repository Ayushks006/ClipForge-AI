import { SubtitleStyle } from '@/types';

export const subtitleStylePresets: SubtitleStyle[] = [
  {
    id: 'sub_hormozi',
    name: 'Bold Viral (Hormozi)',
    fontFamily: 'Montserrat',
    fontSize: 28,
    textColor: '#FFFFFF',
    highlightColor: '#FACC15', // Vibrant Yellow
    strokeColor: '#000000',
    strokeWidth: 4,
    position: 'middle',
    animation: 'pop',
    uppercase: true,
    maxWordsPerLine: 3,
  },
  {
    id: 'sub_karaoke',
    name: 'Dynamic Karaoke',
    fontFamily: 'Inter',
    fontSize: 26,
    textColor: '#E2E8F0',
    highlightColor: '#38BDF8', // Electric Cyan
    position: 'bottom',
    animation: 'karaoke',
    uppercase: false,
    maxWordsPerLine: 4,
  },
  {
    id: 'sub_minimal',
    name: 'Clean Modern',
    fontFamily: 'Inter',
    fontSize: 22,
    textColor: '#F8FAFC',
    highlightColor: '#818CF8', // Soft Indigo
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    position: 'bottom',
    animation: 'none',
    uppercase: false,
    maxWordsPerLine: 5,
  },
  {
    id: 'sub_cyber',
    name: 'Neon Cyberpunk',
    fontFamily: 'Courier New',
    fontSize: 26,
    textColor: '#A7F3D0',
    highlightColor: '#F43F5E', // Neon Pink
    strokeColor: '#022C22',
    strokeWidth: 3,
    position: 'bottom',
    animation: 'typewriter',
    uppercase: true,
    maxWordsPerLine: 3,
  },
];
