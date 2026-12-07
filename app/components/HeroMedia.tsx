"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import ContentImage from "./ContentImage";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const reducedMotion = () => window.matchMedia(motionQuery).matches;
const serverMotion = () => true;

type Props = { src: string; videoSrc?: string; shaded?: boolean };

export default function HeroMedia(props: Props) {
  const reduceMotion = useSyncExternalStore(subscribeMotion, reducedMotion, serverMotion);
  const videoSrc = reduceMotion ? undefined : props.videoSrc;
  // A new location/video or motion preference starts with the fallback image.
  return <HeroMediaContent key={videoSrc || "image"} {...props} videoSrc={videoSrc} />;
}

function HeroMediaContent({ src, videoSrc, shaded = false }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const enabled = Boolean(videoSrc) && !failed;

  useEffect(() => {
    const element = video.current;
    if (!enabled || !element) return;
    let active = true;
    element.play().catch(() => { if (active) setFailed(true); });
    return () => { active = false; element.pause(); };
  }, [enabled, videoSrc]);

  function togglePlayback() {
    const element = video.current;
    if (!element) return;
    if (element.paused) element.play().catch(() => setFailed(true));
    else element.pause();
  }

  return <>
    <div className={shaded ? "page-background" : "hero-media"} aria-hidden="true">
      <ContentImage src={src} alt="" fill sizes="100vw" loading="eager" fetchPriority="high" />
      {enabled && <video ref={video} className="hero-video" src={videoSrc} muted loop autoPlay playsInline preload="none"
        style={{ opacity: ready ? 1 : 0 }}
        onPlaying={() => { setReady(true); setPlaying(true); }}
        onPause={() => setPlaying(false)} onError={() => setFailed(true)} />}
      {shaded && <div />}
    </div>
    {enabled && ready && <button type="button" className="hero-video-toggle" onClick={togglePlayback}
      aria-label={playing ? "Pause background video" : "Play background video"}>
      {playing ? "Pause video" : "Play video"}
    </button>}
  </>;
}
