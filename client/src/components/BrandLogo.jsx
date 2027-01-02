import { Link } from 'react-router-dom';

export default function BrandLogo({ compact = false, footer = false }) {
  return (
    <Link to="/" className={`brand-logo inline-flex shrink-0 ${footer ? 'items-start' : 'items-center'}`} aria-label="StayScape home">
      <img
        src="/stayscape-logo.svg"
        alt="StayScape — Stay comfortable. Explore more."
        className={compact ? 'h-auto w-[11.5rem] object-contain' : 'h-auto w-[8.2rem] sm:w-[10.1rem] object-contain'}
      />
    </Link>
  );
}
