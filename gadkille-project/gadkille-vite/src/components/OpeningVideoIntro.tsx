import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, FastForward, Play } from 'lucide-react';

const INTRO_SESSION_KEY = 'gsp_intro_watched_session';

interface OpeningVideoIntroProps {
  onComplete?: () => void;
  forceShow?: boolean;
}

export function OpeningVideoIntro({ onComplete, forceShow = false }: OpeningVideoIntroProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const safetyTimerRef = useRef<any>(null);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion && !forceShow) {
      onComplete?.();
      return;
    }

    // Check if already viewed in this browser session
    const hasViewed = sessionStorage.getItem(INTRO_SESSION_KEY);
    if (hasViewed === 'true' && !forceShow) {
      onComplete?.();
      return;
    }

    // Otherwise show intro
    setIsVisible(true);

    // Safety fallback: if video stalls or takes too long, dismiss after 28 seconds
    safetyTimerRef.current = setTimeout(() => {
      handleDismiss();
    }, 28000);

    return () => {
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    };
  }, [forceShow]);

  // Attempt autoplay once mounted
  useEffect(() => {
    if (isVisible && videoRef.current) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Intro video autoplay blocked:', err);
          setAutoplayBlocked(true);
        });
      }
    }
  }, [isVisible]);

  // Handle ESC key to skip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isVisible) {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible]);

  const handleDismiss = () => {
    if (isExiting) return;
    setIsExiting(true);
    sessionStorage.setItem(INTRO_SESSION_KEY, 'true');

    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);

    // Smooth exit transition
    setTimeout(() => {
      setIsVisible(false);
      onComplete?.();
    }, 700);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && videoRef.current.duration) {
      const pct = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(pct);
    }
  };

  const toggleSound = () => {
    if (videoRef.current) {
      const nextMuted = !isMuted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
      if (autoplayBlocked) {
        videoRef.current.play().catch(console.error);
        setAutoplayBlocked(false);
      }
    }
  };

  const handleManualPlay = () => {
    if (videoRef.current) {
      videoRef.current.play().then(() => {
        setAutoplayBlocked(false);
      }).catch(handleDismiss);
    }
  };

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="गडकिल्ले संवर्धन प्रतिष्ठान परिचय व्हिडिओ"
      className={`fixed inset-0 z-[99999] bg-[#0c0704] flex items-center justify-center overflow-hidden transition-all duration-700 ease-in-out ${
        isExiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[#0c0704] pointer-events-none" />

      {/* Video Container with original aspect ratio preservation */}
      <div className="relative w-full h-full max-w-[1920px] max-h-[1080px] flex items-center justify-center">
        <video
          ref={videoRef}
          src="/assets/intro-video.mp4"
          autoPlay
          muted={isMuted}
          playsInline
          preload="auto"
          onEnded={handleDismiss}
          onError={() => {
            console.warn('Video failed to load, gracefully skipping intro.');
            handleDismiss();
          }}
          onTimeUpdate={handleTimeUpdate}
          className="w-full h-full object-cover md:object-contain select-none"
        />

        {/* Subtle Cinematic Vignette & Gradient Overlays */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/85 via-black/20 to-black/75" />
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)]" />

        {/* Header / Branding Top Bar */}
        <header className="absolute top-0 left-0 right-0 p-5 sm:p-8 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-white.png"
              alt="गडकिल्ले संवर्धन प्रतिष्ठान"
              className="h-10 sm:h-12 w-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
              onError={(e) => {
                // Hide if missing
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div>
              <span className="font-cinzel text-[10px] sm:text-xs uppercase tracking-widest text-[#D4A955] font-bold block">
                महाराष्ट्र शासन नोंदणीकृत
              </span>
              <span className="font-serif text-xs sm:text-sm text-white/80 font-medium">
                छत्रपती शिवरायांचा वारसा
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Audio Toggle */}
            <button
              onClick={toggleSound}
              type="button"
              className="px-3 py-2 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-[#D4A955]/40 text-[#F3E8D0] text-xs font-medium flex items-center gap-1.5 transition-all shadow-lg hover:border-[#D4A955]"
              title={isMuted ? 'ध्वनी सुरू करा (Unmute)' : 'ध्वनी बंद करा (Mute)'}
              aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              <span className="hidden sm:inline">{isMuted ? 'ध्वनी सुरू करा' : 'ध्वनी सुरू'}</span>
            </button>

            {/* Skip Intro Button */}
            <button
              onClick={handleDismiss}
              type="button"
              className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-[#A84A20]/90 hover:bg-[#B58A45] backdrop-blur-md border border-[#F3E8D0]/30 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-[0_4px_16px_rgba(168,74,32,0.5)] hover:shadow-[0_4px_20px_rgba(212,169,85,0.7)] group"
              aria-label="Skip introduction and proceed to homepage"
            >
              <span>{autoplayBlocked ? 'वेबसाईटवर जा' : 'कथा वगळा (Skip)'}</span>
              <FastForward size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </header>

        {/* Center / Autoplay Fallback if Browser Blocked Audio/Video Autoplay */}
        {autoplayBlocked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-black/60 backdrop-blur-sm z-20 text-center">
            <div className="max-w-md p-6 rounded-3xl bg-[#1A1008]/90 border border-[#D4A955]/40 shadow-2xl space-y-4">
              <h3 className="font-serif text-2xl font-black text-[#F3E8D0]">
                गडकिल्ले संवर्धन प्रतिष्ठान
              </h3>
              <p className="text-xs sm:text-sm text-[#F3E8D0]/80">
                आपल्या ब्राउझरने व्हिडिओ ऑटोप्ले थांबवला आहे. व्हिडिओ पाहण्यासाठी खालील बटण दाबा किंवा थेट वेबसाईटवर जा.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleManualPlay}
                  type="button"
                  className="px-5 py-2.5 rounded-xl bg-[#D4A955] hover:bg-[#B58A45] text-[#1A1008] font-bold text-xs flex items-center gap-2 shadow-lg"
                >
                  <Play size={14} /> व्हिडिओ पहा
                </button>
                <button
                  onClick={handleDismiss}
                  type="button"
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/20"
                >
                  थेट पुढे जा ➔
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Title, Tagline & Heritage Conservation Statement */}
        <footer className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 z-10 text-center pointer-events-none">
          <div className="max-w-3xl mx-auto space-y-2 pointer-events-auto">
            <h1 className="font-serif text-2xl sm:text-4xl md:text-5xl font-black text-[#F3E8D0] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] tracking-wide">
              गडकिल्ले संवर्धन प्रतिष्ठान
            </h1>
            <p className="font-serif text-xs sm:text-base md:text-lg text-[#D4A955] font-semibold drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] tracking-wide">
              "गड जपूया • इतिहास जपूया • वारसा पुढील पिढीकडे नेऊया"
            </p>
            <div className="pt-2 flex items-center justify-center gap-2 text-[11px] sm:text-xs text-white/60">
              <span className="w-8 sm:w-16 h-px bg-[#D4A955]/40" />
              <span>दुर्ग संवर्धन • स्वच्छता मोहीम • इतिहास संरक्षण</span>
              <span className="w-8 sm:w-16 h-px bg-[#D4A955]/40" />
            </div>
          </div>

          {/* ESC Shortcut Indicator */}
          <div className="mt-4 text-[10px] text-white/40 tracking-wider">
            [ESC] दाबून वगळू शकता
          </div>
        </footer>

        {/* Dynamic Golden Progress Bar at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10 z-20">
          <div
            className="h-full bg-gradient-to-r from-[#B58A45] via-[#D4A955] to-[#F3E8D0] transition-all duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
