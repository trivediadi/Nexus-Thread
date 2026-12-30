import logoIcon from '../assets/logo-icon.png';

function BrandLogo({ size = 'md', showText = false }) {
  const iconSize = size === 'lg' ? 'h-11 w-11' : 'h-8 w-8';

  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        src={logoIcon}
        alt="Nexus Thread"
        className={`${iconSize} shrink-0 rounded-lg object-contain`}
      />
      {showText && (
        <span className="hidden text-base font-semibold tracking-tight sm:inline">
          <span className="text-ink">Nexus</span>{' '}
          <span className="text-highlight">Thread</span>
        </span>
      )}
    </span>
  );
}

export default BrandLogo;