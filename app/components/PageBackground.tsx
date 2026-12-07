import HeroMedia from './HeroMedia';
export default function PageBackground({ src, videoSrc }: { src: string; videoSrc?: string }) {
  return <HeroMedia src={src} videoSrc={videoSrc} shaded />;
}
