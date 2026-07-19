// Renders the app logo from /public/logo.svg. To use your real logo later,
// just replace client/public/logo.svg (or point `src` at a .png/.jpg —
// any static asset in /public works here, no code changes needed).

const SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-20 w-20',
};

export default function Logo({ size = 'md', rounded = true, className = '' }) {
  return (
    <img
      src="/logo.svg"
      alt="Elite logo"
      className={`${SIZES[size]} ${rounded ? 'rounded-xl' : ''} object-contain ${className}`}
    />
  );
}
