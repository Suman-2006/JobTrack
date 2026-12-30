import { Building2 } from 'lucide-react';

const CompanyLogo = ({ name = 'Company', logoUrl = '', size = 'md' }) => {
  const sizeClass = {
    sm: 'h-9 w-9 rounded-lg text-xs',
    md: 'h-11 w-11 rounded-xl text-sm',
    lg: 'h-14 w-14 rounded-xl text-base',
  }[size];

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        className={`${sizeClass} shrink-0 border border-[#243044] bg-[#0B0F19] object-contain p-1`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center border border-[#243044] bg-[#0B0F19] text-[#A78BFA]`}
      aria-hidden="true"
    >
      <Building2 className="h-5 w-5" />
    </div>
  );
};

export default CompanyLogo;
