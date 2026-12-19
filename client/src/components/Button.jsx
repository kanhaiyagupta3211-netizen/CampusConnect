import { Link } from 'react-router-dom';

const variantStyles = {
  primary:
    'bg-electric-500 hover:bg-electric-600 text-white shadow-sm shadow-electric-500/20 focus:ring-electric-400',
  navy: 'bg-navy-900 hover:bg-navy-800 text-white shadow-sm focus:ring-navy-600',
  outline:
    'bg-white hover:bg-slate-50 text-navy-900 border border-slate-200 hover:border-slate-300 focus:ring-electric-400',
  outlineLight:
    'bg-white/10 hover:bg-white/15 text-white border border-white/20 backdrop-blur-sm focus:ring-white/40',
  ghost: 'text-slate-600 hover:text-navy-900 hover:bg-slate-100 focus:ring-slate-300',
};

const sizeStyles = {
  sm: 'px-3.5 py-2 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3.5 text-sm sm:text-base rounded-xl',
};

export default function Button({
  children,
  to,
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const classes = `inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed ${variantStyles[variant]} ${sizeStyles[size]} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
