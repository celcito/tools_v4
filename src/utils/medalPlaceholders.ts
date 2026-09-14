/**
 * Pre-defined crisp, multi-element vector SVGs for medal artwork placeholders.
 */

export interface PlaceholderArt {
  id: 'olympic_1st' | 'champion_trophy' | 'sports_star' | 'shield_crest';
  name: string;
  icon: string;
  svg: string;
}

export const MEDAL_PLACEHOLDERS: PlaceholderArt[] = [
  {
    id: 'olympic_1st',
    name: '1º Lugar Olímpico',
    icon: '🥇',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">
  <!-- Outer dotted star ring -->
  <circle cx="0" cy="-65" r="4" fill="#E2A829" />
  <circle cx="20" cy="-62" r="3.5" fill="#E2A829" />
  <circle cx="-20" cy="-62" r="3.5" fill="#E2A829" />
  <circle cx="38" cy="-52" r="3" fill="#E2A829" />
  <circle cx="-38" cy="-52" r="3" fill="#E2A829" />
  
  <!-- Laurel Wreath Left Leaves -->
  <path d="M-22,48 C-42,38 -56,16 -54,-12 C-52,-32 -38,-50 -20,-60 C-22,-48 -32,-32 -34,-12 C-36,6 -28,26 -14,40 Z" fill="#E2A829" />
  <path d="M-34,36 C-48,28 -56,12 -52,-4 C-50,-2 -46,2 -40,10 C-34,18 -32,26 -34,36 Z" fill="#E2A829" />
  <path d="M-44,18 C-58,10 -64,-6 -58,-22 C-54,-18 -50,-12 -46,-4 C-42,4 -42,12 -44,18 Z" fill="#E2A829" />
  <path d="M-48,-4 C-60,-14 -64,-30 -56,-44 C-52,-40 -48,-32 -46,-22 C-44,-14 -44,-8 -48,-4 Z" fill="#E2A829" />
  <path d="M-40,-26 C-48,-38 -50,-52 -40,-64 C-38,-58 -36,-50 -36,-40 C-36,-34 -38,-30 -40,-26 Z" fill="#E2A829" />

  <!-- Laurel Wreath Right Leaves -->
  <path d="M22,48 C42,38 56,16 54,-12 C52,-32 38,-50 20,-60 C22,-48 32,-32 34,-12 C36,6 28,26 14,40 Z" fill="#E2A829" />
  <path d="M34,36 C48,28 56,12 52,-4 C50,-2 46,2 40,10 C34,18 32,26 34,36 Z" fill="#E2A829" />
  <path d="M44,18 C58,10 64,-6 58,-22 C54,-18 50,-12 46,-4 C42,4 42,12 44,18 Z" fill="#E2A829" />
  <path d="M48,-4 C60,-14 64,-30 56,-44 C52,-40 48,-32 46,-22 C44,-14 44,-8 48,-4 Z" fill="#E2A829" />
  <path d="M40,-26 C48,-38 50,-52 40,-64 C38,-58 36,-50 36,-40 C36,-34 38,-30 40,-26 Z" fill="#E2A829" />

  <!-- Central "1" Number -->
  <path d="M-14,-16 L2,-38 L14,-38 L14,32 L26,32 L26,44 L-26,44 L-26,32 L-2,32 L-2,-24 L-14,-16 Z" fill="#E2A829" />

  <!-- Bottom Ribbon Knot -->
  <path d="M-10,48 Q0,54 10,48 Q14,56 6,62 Q0,58 -6,62 Q-14,56 -10,48 Z" fill="#E2A829" />
</svg>`
  },
  {
    id: 'champion_trophy',
    name: 'Troféu dos Campeões',
    icon: '🏆',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">
  <!-- Top 3 Stars -->
  <polygon points="0,-68 4,-58 14,-58 6,-52 9,-42 0,-47 -9,-42 -6,-52 -14,-58 -4,-58" fill="#E2A829" />
  <polygon points="-32,-60 -29,-52 -21,-52 -27,-47 -25,-39 -32,-43 -39,-39 -37,-47 -43,-52 -35,-52" fill="#E2A829" />
  <polygon points="32,-60 35,-52 43,-52 37,-47 39,-39 32,-43 25,-39 27,-47 21,-52 29,-52" fill="#E2A829" />

  <!-- Trophy Cup Body -->
  <path d="M-28,-36 L28,-36 L24,6 C22,22 10,32 0,34 C-10,32 -22,22 -24,6 Z" fill="#E2A829" />

  <!-- Trophy Left Handle -->
  <path d="M-28,-30 C-46,-30 -48,-4 -36,8 C-30,14 -24,14 -22,10 C-24,8 -28,6 -30,2 C-36,-4 -34,-20 -26,-22 Z" fill="#E2A829" />

  <!-- Trophy Right Handle -->
  <path d="M28,-30 C46,-30 48,-4 36,8 C30,14 24,14 22,10 C24,8 28,6 30,2 C36,-4 34,-20 26,-22 Z" fill="#E2A829" />

  <!-- Stem and Base -->
  <rect x="-6" y="34" width="12" height="14" rx="2" fill="#E2A829" />
  <path d="M-20,48 L20,48 L26,62 L-26,62 Z" fill="#E2A829" />
</svg>`
  },
  {
    id: 'sports_star',
    name: 'Estrela de Vitória',
    icon: '⭐',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">
  <!-- Dynamic Ring -->
  <path d="M0,-62 A62,62 0 1,0 62,0 A8,8 0 0,0 48,0 A48,48 0 1,1 0,-48 A8,8 0 0,0 0,-62 Z" fill="#E2A829" />
  
  <!-- Central Hero Star -->
  <polygon points="0,-50 14,-16 50,-16 22,7 32,42 0,22 -32,42 -22,7 -50,-16 -14,-16" fill="#E2A829" />
  
  <!-- Little Accent Stars -->
  <circle cx="-52" cy="-30" r="3" fill="#E2A829" />
  <circle cx="52" cy="-30" r="3" fill="#E2A829" />
  <circle cx="-42" cy="40" r="3.5" fill="#E2A829" />
  <circle cx="42" cy="40" r="3.5" fill="#E2A829" />
</svg>`
  },
  {
    id: 'shield_crest',
    name: 'Brasão de Honra',
    icon: '🛡️',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">
  <!-- Shield Outer Border -->
  <path d="M-46,-50 L46,-50 C46,-50 50,0 40,24 C30,46 0,62 0,62 C0,62 -30,46 -40,24 C-50,0 -46,-50 -46,-50 Z" fill="#E2A829" />
  
  <!-- Laurel Accents around shield -->
  <circle cx="-60" cy="-20" r="4" fill="#E2A829" />
  <circle cx="-64" cy="0" r="4.5" fill="#E2A829" />
  <circle cx="-58" cy="20" r="4" fill="#E2A829" />
  <circle cx="60" cy="-20" r="4" fill="#E2A829" />
  <circle cx="64" cy="0" r="4.5" fill="#E2A829" />
  <circle cx="58" cy="20" r="4" fill="#E2A829" />
</svg>`
  }
];

export const MEDAL_PALETTES = [
  {
    id: 'gold_olympic',
    name: 'Ouro Olímpico',
    icon: '🥇',
    bgColor: '#1A1A1A',
    rimColor: '#E2A829',
    loopColor: '#E2A829',
    artColor: '#E2A829',
  },
  {
    id: 'silver_sports',
    name: 'Prata Esportiva',
    icon: '🥈',
    bgColor: '#0F172A',
    rimColor: '#E2E8F0',
    loopColor: '#E2E8F0',
    artColor: '#E2E8F0',
  },
  {
    id: 'bronze_premium',
    name: 'Bronze Premium',
    icon: '🥉',
    bgColor: '#261611',
    rimColor: '#CD7F32',
    loopColor: '#CD7F32',
    artColor: '#CD7F32',
  },
  {
    id: 'black_gold',
    name: 'Black & Gold Luxo',
    icon: '🏆',
    bgColor: '#121212',
    rimColor: '#F59E0B',
    loopColor: '#F59E0B',
    artColor: '#FBBF24',
  },
  {
    id: 'brasil_oficial',
    name: 'Brasil Oficial',
    icon: '🇧🇷',
    bgColor: '#009C3B',
    rimColor: '#FFDF00',
    loopColor: '#FFDF00',
    artColor: '#002776',
  },
  {
    id: 'white_red',
    name: 'Branco & Vermelho',
    icon: '🔴',
    bgColor: '#F8FAFC',
    rimColor: '#DC2626',
    loopColor: '#DC2626',
    artColor: '#DC2626',
  },
  {
    id: 'pink_black',
    name: 'Pink & Black 3K',
    icon: '💖',
    bgColor: '#18181B',
    rimColor: '#EC4899',
    loopColor: '#EC4899',
    artColor: '#F472B6',
  },
];
