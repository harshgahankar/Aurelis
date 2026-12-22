/** A gallery render, at the size the screen needs. */
export default function Picture({ shot, sizes = '100vw', className = '', eager = false }) {
  const [w, h] = shot.size, src = `/images/gallery/${shot.id}`;
  return <img src={`${src}.webp`} srcSet={`${src}-small.webp ${w / 2}w, ${src}.webp ${w}w`} sizes={sizes} width={w} height={h} alt={shot.title} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} />;
}
