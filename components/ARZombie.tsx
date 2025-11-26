// 4. NIGHTMARE: Extremt skrämmande, lång, smal, svarta ögon, gapande mun, trasiga kläder, "ryckig" animation.
export const NightmareSvg: React.FC<ZombieSvgProps> = ({ className, style, animationState }) => {
    // Skräckeffekt: "ryckig" animation och mörka färger
    const legAnim = animationState === 'run' ? 'animate-leg-run' : animationState === 'walk' ? 'animate-leg-walk' : '';
    const armAnim = 'animate-arm-flail';
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 180" className={className} style={style} overflow="visible">
            <defs>
                <radialGradient id="nightmareSkin" cx="50%" cy="50%" r="60%">
                    <stop offset="0%" stopColor="#222" />
                    <stop offset="100%" stopColor="#000" />
                </radialGradient>
                <linearGradient id="nightmareCloth" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#222" />
                    <stop offset="100%" stopColor="#444" />
                </linearGradient>
                <filter id="nightmareGlow">
                    <feGaussianBlur stdDeviation="2.5" result="blur"/>
                    <feMerge>
                        <feMergeNode in="blur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            <g transform="translate(50, 120)">
                {/* Långa ben */}
                <g className={`svg-origin-top ${legAnim}-left`} transform="translate(-12, -30)">
                    <path d="M0,0 L-8,60 L-10,100" stroke="#222" strokeWidth="13" strokeLinecap="round" />
                </g>
                <g className={`svg-origin-top ${legAnim}-right`} transform="translate(12, -30)">
                    <path d="M0,0 L8,60 L10,100" stroke="#111" strokeWidth="13" strokeLinecap="round" />
                </g>
                {/* Trasig klänning */}
                <path d="M-25,-90 Q0,-120 25,-90 L20,-30 Q0,0 -20,-30 Z" fill="url(#nightmareCloth)" stroke="#000" strokeWidth="2" />
                {/* Armar */}
                <g className={`svg-origin-top ${armAnim}`} transform="translate(25, -100)">
                    <path d="M0,0 L25,40 L20,80" stroke="#333" strokeWidth="8" strokeLinecap="round" />
                </g>
                <g className={`svg-origin-top ${armAnim}`} style={{animationDelay: '-1.2s'}} transform="translate(-25, -100)">
                    <path d="M0,0 L-25,40 L-20,80" stroke="#444" strokeWidth="8" strokeLinecap="round" />
                </g>
                {/* Huvud */}
                <g className="animate-head-idle" transform="translate(0, -120)">
                    <ellipse rx="20" ry="28" fill="url(#nightmareSkin)" />
                    {/* Svarta ögon med glow */}
                    <ellipse cx="-7" cy="-5" rx="4" ry="7" fill="#000" filter="url(#nightmareGlow)" />
                    <ellipse cx="7" cy="-5" rx="4" ry="7" fill="#000" filter="url(#nightmareGlow)" />
                    {/* Gapande mun */}
                    <ellipse cx="0" cy="12" rx="7" ry="10" fill="#111" />
                    <ellipse cx="0" cy="16" rx="3" ry="4" fill="#b91c1c" />
                </g>
            </g>
        </svg>
    );
};
import React from 'react';
import type { Zombie } from '../types';
import { DANGER_DISTANCE_METERS } from '../App';

// Helper for passing animation state to SVGs
interface ZombieSvgProps {
  className?: string;
  style?: React.CSSProperties;
  animationState: 'idle' | 'walk' | 'run' | 'attack';
}

// --- COMPLEX ZOMBIE MODELS ---

// 1. STALKER: Dark, hooded/hunched, glowing red eyes, sharp claws.
export const StalkerSvg: React.FC<ZombieSvgProps> = ({ className, style, animationState }) => {
    const legAnim = animationState === 'run' ? 'animate-leg-run' : animationState === 'walk' ? 'animate-leg-walk' : '';
    const armAnim = animationState === 'run' ? 'animate-arm-flail' : 'animate-arm-reach';
    
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" className={className} style={style} overflow="visible">
            <defs>
                <radialGradient id="stalkerSkin" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                    <stop offset="0%" stopColor="#374151" />
                    <stop offset="100%" stopColor="#111827" />
                </radialGradient>
                <linearGradient id="stalkerCloth" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#1f2937" />
                    <stop offset="100%" stopColor="#000000" />
                </linearGradient>
                <filter id="glow">
                    <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
                    <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            
            {/* Group wrapper for scaling/positioning */}
            <g transform="translate(50, 100)">
                {/* Legs */}
                <g className={`svg-origin-top ${legAnim}-left`} transform="translate(-10, -30)">
                    <path d="M0,0 L-5,40 L-10,80" stroke="#1f2937" strokeWidth="12" strokeLinecap="round" />
                </g>
                <g className={`svg-origin-top ${legAnim}-right`} transform="translate(10, -30)">
                    <path d="M0,0 L5,40 L10,80" stroke="#111827" strokeWidth="12" strokeLinecap="round" />
                </g>

                {/* Torso */}
                <path d="M-20,-80 Q0,-90 20,-80 L15,-30 Q0,-20 -15,-30 Z" fill="url(#stalkerCloth)" stroke="#000" strokeWidth="1" />
                
                {/* Arms (behind) */}
                <g className={`svg-origin-top ${armAnim}`} transform="translate(20, -75)">
                    <path d="M0,0 L15,30 L25,50" stroke="#374151" strokeWidth="8" strokeLinecap="round" />
                    <path d="M25,50 L30,60" stroke="#9ca3af" strokeWidth="2" /> {/* Claw */}
                </g>

                {/* Head/Hood */}
                <g className="animate-head-idle" transform="translate(0, -90)">
                    <circle r="18" fill="url(#stalkerCloth)" />
                    {/* Glowing Eyes */}
                    <circle cx="-6" cy="2" r="2" fill="#ef4444" filter="url(#glow)" />
                    <circle cx="6" cy="2" r="2" fill="#ef4444" filter="url(#glow)" />
                </g>

                {/* Arm (Front) */}
                 <g className={`svg-origin-top ${armAnim}`} style={{animationDelay: '-1s'}} transform="translate(-20, -75)">
                    <path d="M0,0 L-15,30 L-25,50" stroke="#4b5563" strokeWidth="8" strokeLinecap="round" />
                    <path d="M-25,50 L-30,60" stroke="#d1d5db" strokeWidth="2" /> {/* Claw */}
                </g>
            </g>
        </svg>
    );
};

// 2. RUNNER: Emaciated, rotting green/orange, leaning forward, fast movement.
export const RunnerSvg: React.FC<ZombieSvgProps> = ({ className, style, animationState }) => {
    const legAnim = animationState === 'run' ? 'animate-leg-run' : animationState === 'walk' ? 'animate-leg-walk' : '';
    const armAnim = 'animate-arm-flail';

    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" className={className} style={style} overflow="visible">
            <defs>
                 <linearGradient id="runnerFlesh" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#554433" />
                    <stop offset="50%" stopColor="#65a30d" />
                    <stop offset="100%" stopColor="#332211" />
                </linearGradient>
            </defs>

            <g transform="translate(50, 90) rotate(15)"> {/* Leaning forward */}
                 {/* Legs */}
                <g className={`svg-origin-top ${legAnim}-left`} transform="translate(-8, -20)">
                    <path d="M0,0 L-5,35 L-20,75" stroke="#4a3e2f" strokeWidth="8" strokeLinecap="round" fill="none" />
                </g>
                <g className={`svg-origin-top ${legAnim}-right`} transform="translate(8, -20)">
                    <path d="M0,0 L15,30 L20,70" stroke="#3f3222" strokeWidth="8" strokeLinecap="round" fill="none" />
                </g>

                {/* Torso - Ribs visible */}
                <path d="M-12,-70 L12,-70 L8,-20 L-8,-20 Z" fill="url(#runnerFlesh)" />
                <path d="M-8,-60 L8,-60 M-7,-50 L7,-50 M-6,-40 L6,-40" stroke="#332211" strokeWidth="2" opacity="0.5" />

                {/* Arms */}
                <g className={`svg-origin-top ${armAnim}`} transform="translate(12, -65)">
                    <path d="M0,0 L10,25 L30,10" stroke="#65a30d" strokeWidth="5" strokeLinecap="round" fill="none"/>
                </g>
                 <g className={`svg-origin-top ${armAnim}`} style={{animationDelay: '-0.3s'}} transform="translate(-12, -65)">
                    <path d="M0,0 L-10,25 L-30,10" stroke="#4d7c0f" strokeWidth="5" strokeLinecap="round" fill="none"/>
                </g>

                {/* Head */}
                <g className="animate-head-idle" transform="translate(0, -75)">
                    <circle r="14" fill="#65a30d" />
                    {/* Mouth */}
                    <path d="M-5,5 Q0,10 5,5" stroke="#330000" strokeWidth="3" fill="none" />
                    {/* Orange glowing eyes for Runner */}
                    <circle cx="-4" cy="-2" r="2.5" fill="#f97316" /> 
                    <circle cx="4" cy="-2" r="2.5" fill="#f97316" />
                </g>
            </g>
        </svg>
    );
};

// 3. SHRIEKER: Pale/Purple, bloated head, huge mouth, vibrating.
export const ShriekerSvg: React.FC<ZombieSvgProps> = ({ className, style, animationState }) => {
    const legAnim = 'animate-leg-walk';
    
    return (
         <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" className={className} style={style} overflow="visible">
            <defs>
                 <radialGradient id="shriekerSkin" cx="50%" cy="30%" r="60%">
                    <stop offset="0%" stopColor="#e9d5ff" /> {/* Pale Purple */}
                    <stop offset="100%" stopColor="#6b21a8" /> {/* Dark Purple */}
                </radialGradient>
            </defs>

            <g transform="translate(50, 100)">
                {/* Legs - dragging */}
                <g className={`svg-origin-top ${legAnim}-left`} transform="translate(-12, -40)">
                     <path d="M0,0 L-5,40 L-5,70" stroke="#581c87" strokeWidth="14" strokeLinecap="round" />
                </g>
                <g className={`svg-origin-top ${legAnim}-right`} transform="translate(12, -40)">
                     <path d="M0,0 L5,40 L5,70" stroke="#4c1d95" strokeWidth="14" strokeLinecap="round" />
                </g>

                {/* Torso - Bloated */}
                <ellipse cx="0" cy="-55" rx="25" ry="35" fill="url(#shriekerSkin)" />

                {/* Arms - Long and spindly */}
                 <g className="animate-arm-reach" transform="translate(20, -70)">
                    <path d="M0,0 L20,40 L15,70" stroke="#e9d5ff" strokeWidth="6" strokeLinecap="round" fill="none" />
                </g>
                <g className="animate-arm-reach" style={{animationDelay: '-1.5s'}} transform="translate(-20, -70)">
                    <path d="M0,0 L-20,40 L-15,70" stroke="#d8b4fe" strokeWidth="6" strokeLinecap="round" fill="none" />
                </g>

                {/* Head - Huge Mouth */}
                <g className="animate-head-idle" transform="translate(0, -90)">
                    <path d="M-20,-15 Q0,-30 20,-15 Q25,10 0,20 Q-25,10 -20,-15 Z" fill="#e9d5ff" />
                    {/* No eyes, just empty sockets */}
                    <ellipse cx="-8" cy="-5" rx="3" ry="2" fill="#4c1d95" opacity="0.5" />
                    <ellipse cx="8" cy="-5" rx="3" ry="2" fill="#4c1d95" opacity="0.5" />
                    {/* Gaping Mouth */}
                    <path d="M-10,5 Q0,25 10,5 Q5,15 0,15 Q-5,15 -10,5 Z" fill="#2e1065" />
                </g>
            </g>
        </svg>
    );
};


// --- MAIN COMPONENT ---

interface ARZombieProps {
  zombie: Zombie;
  distance: number;
  style: React.CSSProperties;
}

const ARZombie: React.FC<ARZombieProps> = ({ zombie, distance, style }) => {
  let containerAnim = '';
  let animationState: 'idle' | 'walk' | 'run' | 'attack' = 'idle';
  
  // Calculate visual state
  let effectiveOpacity = style.opacity !== undefined ? Number(style.opacity) : 1;

  if (zombie.behavior === 'lurking') {
    // Lurking zombies are semi-transparent and static
    effectiveOpacity = (effectiveOpacity / 2); 
    animationState = 'idle';
  } else if (distance < DANGER_DISTANCE_METERS + 2) {
    containerAnim = 'animate-attack';
    animationState = 'attack';
  } else if (zombie.behavior === 'hunting' || zombie.behavior === 'flanking') {
    if (zombie.type === 'runner' || zombie.type === 'shrieker') {
        containerAnim = zombie.type === 'shrieker' ? 'animate-run' : 'animate-run'; // Shriekers run erratically too
        animationState = 'run';
    } else {
        containerAnim = 'animate-walk';
        animationState = 'walk';
    }
  }

  // Shrieker special vibration if active
  if (zombie.type === 'shrieker' && zombie.behavior === 'hunting') {
      containerAnim += ' animate-shriek';
  }

  const MAX_RENDER_DISTANCE = 80;
  const distanceRatio = Math.max(0, 1 - (distance / MAX_RENDER_DISTANCE));
  
  // Dynamic Shadow
  const shadowOpacity = 0.6 * distanceRatio;
  const shadowScaleX = 100 * distanceRatio;
  const shadowScaleY = 30 * distanceRatio;
  const shadowBlur = (1 - distanceRatio) * 5;

  // Environment Lighting simulation
  // Darker when far away, brighter when close. 
  // Maybe slight color tint based on environment? (Hard to know environment color without complex logic, sticking to distance fade)
  const brightness = 0.4 + (distanceRatio * 0.6); // 40% brightness at max range, 100% at close range

    const ZombieComponent = zombie.type === 'runner' ? RunnerSvg : zombie.type === 'stalker' ? StalkerSvg : zombie.type === 'nightmare' ? NightmareSvg : ShriekerSvg;

  return (
    <div style={{...style, opacity: effectiveOpacity, zIndex: Math.floor(100 - distance)}}>
      <div className={`relative w-full h-full ${containerAnim} origin-bottom`}>
        <ZombieComponent 
            className="w-full h-full drop-shadow-2xl" 
            style={{ filter: `brightness(${brightness})` }} 
            animationState={animationState}
        />
        
        {/* Realistic Ground Shadow */}
        <div 
            className="absolute bottom-0 left-1/2 bg-black/80 rounded-[50%]"
            style={{
                width: '100px', // Base unit, scaled by transform
                height: '30px',
                opacity: shadowOpacity,
                filter: `blur(${shadowBlur}px)`,
                transform: `translate(-50%, 50%) scale(${distanceRatio})`,
                zIndex: -1
            }}
        />
      </div>
    </div>
  );
};

export default ARZombie;
