import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { AntibioticItem } from './culture.types';
import { ANTIBIOTIC_PANELS, ANTIBIOTIC_CATEGORIES } from './culture.constants';
import { Plus } from "lucide-react";
import { Label } from "@radix-ui/react-label";

interface Props {
    panel: AntibioticItem[];
    onChange: (panel: AntibioticItem[]) => void;
}

export function AntibioticPanelEditor({ panel, onChange }: Props) {
    const [newName, setNewName] = useState("");
    const [newCategory, setNewCategory] = useState("");
    const [newBrand, setNewBrand] = useState("");
    const [newRoute, setNewRoute] = useState("");
    const [showAddForm, setShowAddForm] = useState(false);

    function addAntibiotic() {
        if (!newName.trim() || !newCategory.trim()) return;
        const already = panel.some(
            p => p.name.toLowerCase() === newName.trim().toLowerCase()
        );
        if (already) return;
        onChange([...panel, {
            id: crypto.randomUUID(),
            name: newName.trim(),
            category: newCategory.trim(),
            brandName: newBrand.trim() || undefined,
            route: newRoute.trim() || undefined,
        }]);
        setNewName(""); setNewCategory("");
        setNewBrand(""); setNewRoute("");
        setShowAddForm(false);
    }

    // Group by category for display
    const grouped = panel.reduce<Record<string, AntibioticItem[]>>((acc, ab) => {
        const cat = ab.category || "General";
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(ab);
        return acc;
    }, {});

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
                                    ...incoming.filter(d =>
                                        !panel.some(p => p.name.toLowerCase() === d.name.toLowerCase())
                                    )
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
                                <th className="text-left px-3 py-2 font-medium">Brand</th>
                                <th className="text-left px-3 py-2 font-medium">Route</th>
                                <th className="w-10 px-2 py-2"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {panel.map((ab, i) => (
                                <tr key={ab.id}
                                    className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                                    <td className="px-3 py-1.5 font-medium">{ab.name}</td>
                                    <td className="px-3 py-1.5 text-muted-foreground text-xs">
                                        {ab.category}
                                    </td>
                                    <td className="px-3 py-1.5 text-muted-foreground text-xs">
                                        {ab.brandName || "—"}
                                    </td>
                                    <td className="px-3 py-1.5 text-muted-foreground text-xs">
                                        {ab.route || "—"}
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
                        <div className="space-y-1">
                            <Label className="text-xs">Name *</Label>
                            <Input value={newName} onChange={e => setNewName(e.target.value)}
                                placeholder="e.g. Ciprofloxacin" autoFocus />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Category *</Label>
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
                        <div className="space-y-1">
                            <Label className="text-xs">Brand Name</Label>
                            <Input value={newBrand} onChange={e => setNewBrand(e.target.value)}
                                placeholder="e.g. Ciproxin" />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Route</Label>
                            <Input value={newRoute} onChange={e => setNewRoute(e.target.value)}
                                list="ab-routes"
                                placeholder="e.g. Oral, IV" />
                            <datalist id="ab-routes">
                                <option value="Oral" />
                                <option value="IV" />
                                <option value="IM,IV" />
                                <option value="Oral, IV" />
                                <option value="Oral,IM,IV,Topical" />
                            </datalist>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={addAntibiotic}
                            disabled={!newName.trim() || !newCategory.trim()}>
                            Add
                        </Button>
                        <Button type="button" size="sm" variant="ghost"
                            onClick={() => setShowAddForm(false)}>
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