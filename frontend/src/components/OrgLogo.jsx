export default function OrgLogo({ logo, fallback: FallbackIcon, className = 'w-11 h-11', iconClass = 'w-5 h-5 text-white' }) {
  const validLogo = typeof logo === 'string' && logo.trim() !== '' && logo !== 'undefined';

  return (
    <div className={`${className} rounded-xl flex items-center justify-center overflow-hidden shrink-0`}>
      {validLogo ? (
        <img
          src={logo}
          alt="Organization Logo"
          className="w-full h-full object-cover"
          onError={(e) => {
            const img = e.target;
            if (!img.dataset.retried && logo.includes('/uploads/')) {
              img.dataset.retried = 'true';
              const path = logo.substring(logo.indexOf('/uploads/'));
              img.src = `/api${path}`;
            } else {
              img.style.display = 'none';
            }
          }}
        />
      ) : (
        FallbackIcon && <FallbackIcon className={iconClass} />
      )}
    </div>
  );
}
