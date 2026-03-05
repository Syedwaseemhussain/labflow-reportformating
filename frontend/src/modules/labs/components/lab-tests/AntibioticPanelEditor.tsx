import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { AntibioticItem } from './culture.types';
import { ANTIBIOTIC_PANELS, ANTIBIOTIC_CATEGORIES, ALL_ANTIBIOTICS } from './culture.constants';
import { Plus } from "lucide-react";
import { Label } from "@radix-ui/react-label";

interface Props {
    panel: AntibioticItem[];
    onChange: (panel: AntibioticItem[]) => void;
}

export function AntibioticPanelEditor({ panel, onChange }: Props) {
    const [newName, setNewName] = useState("");
    const [newCategory, setNewCategory] = useState("");
    const [showAddForm, setShowAddForm] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [error, setError] = useState("");

    const norm = (s: string) =>
        s.trim().toLowerCase().replace(/\s+/g, " ");

    const getSuggestions = (q: string) => {
        const query = norm(q);
        if (!query) return [];
        return ALL_ANTIBIOTICS
            .filter(a => norm(a.name).includes(query))
            .slice(0, 10);
    };

    const suggestions = showSuggestions ? getSuggestions(newName) : [];

    function addAntibiotic() {
        if (!newName.trim()) return;
        const already = panel.some(p => norm(p.name) === norm(newName));
        if (already) {
            setError(`${newName} already exists in the panel`);
            return;
        }
        const master = ALL_ANTIBIOTICS.find(a => norm(a.name) === norm(newName));
        const finalCategory = (newCategory.trim() || master?.category || undefined);
        onChange([...panel, {
            id: crypto.randomUUID(),
            name: newName.trim(),
            category: finalCategory,
        }]);
        setNewName(""); setNewCategory("");
        setShowAddForm(false); setShowSuggestions(false);
        setError("");
    }

    return (
        <div className="space-y-4">
            {/* Load Default Panel Buttons */}
            <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground">
                    Quick load default panels:
                </Label>
                <div className="flex gap-2 flex-wrap">
                    {Object.keys(ANTIBIOTIC_PANELS).map(key => (
                        <Button key={key} type="button" variant="outline" size="sm"
                            onClick={() => {
                                const incoming = ANTIBIOTIC_PANELS[key];
                                const merged = [
                                    ...panel,
                                    ...incoming.filter(d => !panel.some(p => norm(p.name) === norm(d.name)))
                                ];
                                onChange(merged);
                            }}
                        >
                            + {key}
                        </Button>
                    ))}
                    {panel.length > 0 && (
                        <Button type="button" variant="ghost" size="sm"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => onChange([])}
                        >
                            Clear all
                        </Button>
                    )}
                </div>
            </div>

            {/* Grouped Display */}
            {panel.length === 0 ? (
                <div className="border-2 border-dashed rounded-md p-6 text-center
          text-sm text-muted-foreground">
                    Koi antibiotic nahi. Upar se panel load karo ya manually add karo.
                </div>
            ) : (
                <div className="border rounded-md overflow-hidden">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-slate-100 text-slate-600">
                                <th className="text-left px-3 py-2 font-medium">Antibiotic</th>
                                <th className="text-left px-3 py-2 font-medium">Category</th>
                                <th className="w-10 px-2 py-2"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {panel.map((ab, i) => (
                                <tr key={ab.id}
                                    className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                                    <td className="px-3 py-1.5 font-medium">{ab.name}</td>
                                    <td className="px-3 py-1.5 text-muted-foreground text-xs">
                                        {ab.category || "—"}
                                    </td>
                                    <td className="px-2 py-1.5">
                                        <button type="button"
                                            onClick={() => onChange(panel.filter(p => p.id !== ab.id))}
                                            className="text-red-400 hover:text-red-600 font-bold"
                                        >×</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Add Form */}
            {showAddForm ? (
                <div className="border rounded-md p-3 space-y-3 bg-slate-50">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1 relative">
                            <Label className="text-xs">Name *</Label>
                            <Input
                                value={newName}
                                onChange={(e) => {
                                    setNewName(e.target.value);
                                    setError("");
                                    setShowSuggestions(true);
                                }}
                                onFocus={() => setShowSuggestions(true)}
                                onBlur={() => {
                                    // click select allow karne ke liye delay
                                    setTimeout(() => setShowSuggestions(false), 120);
                                }}
                                placeholder="Search antibiotic (e.g. Cipro...)"
                                autoFocus
                            />
                            {error && (
                                <p className="text-xs text-red-500 mt-1">{error}</p>
                            )}

                            {/* Suggestions */}
                            {showSuggestions && newName.trim() && suggestions.length > 0 && (
                                <div className="absolute z-50 mt-1 w-full rounded-md border bg-white shadow">
                                    {suggestions.map((ab) => (
                                        <button
                                            key={ab.id}
                                            type="button"
                                            onMouseDown={(e) => e.preventDefault()}
                                            className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm"
                                            onClick={() => {
                                                setNewName(ab.name);
                                                setNewCategory(ab.category || "");
                                                setShowSuggestions(false);
                                            }}
                                        >
                                            <div className="font-medium">{ab.name}</div>
                                            <div className="text-xs text-muted-foreground">{ab.category || "—"}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Category</Label>
                            <Input value={newCategory}
                                onChange={e => setNewCategory(e.target.value)}
                                list="ab-categories"
                                placeholder="e.g. Quinolones" />
                            <datalist id="ab-categories">
                                {ANTIBIOTIC_CATEGORIES.map(c => (
                                    <option key={c} value={c} />
                                ))}
                            </datalist>
                        </div>

                    </div>
                    <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={addAntibiotic}
                            disabled={!newName.trim()}>
                            Add
                        </Button>
                        <Button type="button" size="sm" variant="ghost"
                            onClick={() => {
                                setShowAddForm(false);
                                setShowSuggestions(false);
                                setNewName("");
                                setNewCategory("");
                                setError("");
                            }}
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            ) : (
                <Button type="button" variant="outline" size="sm"
                    onClick={() => setShowAddForm(true)}>
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Custom Antibiotic
                </Button>
            )}
        </div>
    );
}