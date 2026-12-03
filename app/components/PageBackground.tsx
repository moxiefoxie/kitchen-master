import ContentImage from './ContentImage';
export default function PageBackground({ src }: { src: string }) {
  return <div className="page-background" aria-hidden="true"><ContentImage src={src} alt="" fill sizes="100vw" loading="eager" /><div /></div>;
}
