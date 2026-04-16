import { AUTHORITY_LOGOS, AuthorityLogoKey } from "@/constants/authorityLogos";

interface Props {
    value?: AuthorityLogoKey[];
    onChange: (logos: AuthorityLogoKey[]) => void;
}

export default function AuthorityLogoSelector({ value = [], onChange }: Props) {

    const toggleLogo = (key: AuthorityLogoKey) => {
        if (value.includes(key)) {
            onChange(value.filter(l => l !== key));
        } else {
            onChange([...value, key]);
        }
    };

    return (
        <div className="grid grid-cols-3 gap-4">
            {Object.entries(AUTHORITY_LOGOS).map(([key, logo]) => {
                const selected = value.includes(key as AuthorityLogoKey);

                return (
                    <button
                        key={key}
                        type="button"
                        onClick={() => toggleLogo(key as AuthorityLogoKey)}
                        className={`border rounded-lg p-3 flex flex-col items-center gap-2
              ${selected ? "border-blue-500 bg-blue-50" : "border-gray-200"}
            `}
                    >
                        <img
                            src={logo.url}
                            className="h-12 object-contain"
                        />

                        <span className="text-xs text-center">
                            {logo.label}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}