import { Search, X } from 'lucide-react';
export function SearchBar({ value, onChange, placeholder = 'Search songs, artists, albums' }: {
    value: string;
    onChange: (s: string) => void;
    placeholder?: string;
}) { return <div className="search"><Search size={18} aria-hidden="true"/><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)}/>{value && <button className="icon" aria-label="Clear search" onClick={() => onChange('')}><X size={16}/></button>}</div>; }
