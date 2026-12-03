import Image, { type ImageProps } from 'next/image';

// Only our media origin is fetched by the server optimizer. Other CMS-entered
// sources keep their existing browser delivery instead of becoming an SSR proxy.
export default function ContentImage(props: Omit<ImageProps, 'src'> & { src?: ImageProps['src'] }) {
  if (!props.src) return null;
  const src = typeof props.src === 'string' ? props.src : '';
  const managed = src.startsWith('/') && !src.startsWith('//') || src.startsWith('https://devoted-angel-d525a2a640.media.strapiapp.com/');
  return <Image {...props} alt={props.alt} src={props.src} unoptimized={props.unoptimized ?? !managed} />;
}
