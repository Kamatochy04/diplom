type Props = {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'date' | 'password';
};

export function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: Props) {
  return (
    <label className="block">
      {label ? (
        <div className="mb-1.5 text-xs font-medium text-slate-600">{label}</div>
      ) : null}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-2 focus:ring-sky-100"
      />
    </label>
  );
}

