import React from 'react';

interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'size'> {
  value: string;
  onChange: (value: string) => void;
  /** Menampilkan tombol hapus saat ada isian. */
  clearable?: boolean;
  /** Ganti ikon cari dengan spinner. */
  loading?: boolean;
  size?: 'sm' | 'md';
  /** Kelas tambahan untuk pembungkus (lebar, dsb.). */
  wrapperClassName?: string;
}

/**
 * Field pencarian standar: ikon di kiri, tombol hapus di kanan.
 * Sengaja tidak memakai `.form-control` karena padding-nya `!important`
 * dan membuat placeholder menimpa ikon.
 */
export default function SearchInput({
  value,
  onChange,
  clearable = true,
  loading = false,
  size = 'md',
  wrapperClassName = '',
  className = '',
  placeholder = 'Cari...',
  ...rest
}: SearchInputProps) {
  const height = size === 'sm' ? 'h-8' : 'h-[38px]';
  const showClear = clearable && value !== '' && !rest.disabled;

  return (
    <div className={`relative ${wrapperClassName}`}>
      <span className="pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center text-gray-400">
        <i className={loading ? 'ri-loader-4-line animate-spin text-emerald-600' : 'ri-search-line text-sm'}></i>
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`block w-full ${height} pl-9 ${showClear ? 'pr-8' : 'pr-3'} rounded-md border border-defaultborder bg-white text-xs text-defaulttextcolor shadow-sm transition placeholder:text-gray-400 hover:border-emerald-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 truncate ${className}`}
        {...rest}
      />
      {showClear && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-gray-400 hover:text-rose-500"
          aria-label="Hapus pencarian"
          tabIndex={-1}
        >
          <i className="ri-close-circle-fill text-sm"></i>
        </button>
      )}
    </div>
  );
}
