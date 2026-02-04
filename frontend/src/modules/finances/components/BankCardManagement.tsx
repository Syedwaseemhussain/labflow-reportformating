import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Wallet, Plus, Pencil } from "lucide-react";
import { useBankCards } from "@finances/hooks/useBankCards";
import type { BankCard } from "@finances/hooks/useBankCards";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
export function BankCardManagement() {
  const { toast } = useToast();
  const { cards, loading, addCard, toggleCard, updateCard } = useBankCards();
  const [open, setOpen] = useState(false);
  const [editCard, setEditCard] = useState<BankCard | null>(null);

  const handleSubmit = async (formData: FormData) => {
    const payload = {
      bankName: formData.get("bankName") as string,
      discountPercentage: Number(formData.get("discount")),
      startDate: formData.get("startDate") as string,
      endDate: formData.get("endDate") as string,
    };

    if (editCard) {
      await updateCard(editCard._id, payload);
      toast({ title: "Bank Card Updated" });
    } else {
      await addCard(payload);
      toast({ title: "Bank Card Added" });
    }

    setOpen(false);
    setEditCard(null);
  };

  const openEditDialog = (card: BankCard) => {
    setEditCard(card);
    setOpen(true);
  };

  return (
    <IfHasPermission permission="view_cards">
      <Card>
        <CardHeader className="flex justify-between items-center pb-2">
          <CardTitle className="text-xl font-bold">Bank Card Management</CardTitle>
          <p> Add the bank if you are offering a discount on its cards.</p>
          <Dialog open={open} onOpenChange={(v) => {
            setOpen(v);
            if (!v) setEditCard(null);
          }}>
            <DialogTrigger asChild>
              <IfHasPermission permission="add_cards">
                <Button variant="outline" size="sm" className="ml-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Card
                </Button>
              </IfHasPermission>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editCard ? "Edit Bank Card" : "Add Bank Card"}</DialogTitle>
                <DialogDescription>
                  {editCard ? "Update existing bank discount info" : "Create new discount offer"}
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await handleSubmit(new FormData(e.currentTarget));
                  (e.target as HTMLFormElement).reset();
                }}
              >
                <div className="space-y-4 py-4">
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input name="bankName" placeholder="HBL / NBP / UBL" required defaultValue={editCard?.bankName || ""} />

                  <Label htmlFor="discount">Discount (%)</Label>
                  <Input
                    type="number"
                    name="discount"
                    placeholder="Enter the value of discount for Bank Card"
                    required
                    defaultValue={editCard?.discountPercentage || ""}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="startDate">Start Date</Label>
                      <Input
                        type="date"
                        name="startDate"
                        required
                        defaultValue={editCard?.startDate?.split("T")[0]}
                      />
                    </div>
                    <div>
                      <Label htmlFor="endDate">End Date</Label>
                      <Input
                        type="date"
                        name="endDate"
                        required
                        defaultValue={editCard?.endDate?.split("T")[0]}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit">{editCard ? "Update" : "Add"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p>Loading cards...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bank</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cards.map((card) => (
                  <TableRow key={card._id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <Wallet className="h-4 w-4" />
                      {card.bankName}
                    </TableCell>
                    <TableCell>{card.discountPercentage}%</TableCell>
                    <TableCell>
                      {new Date(card.startDate).toLocaleDateString()} →{" "}
                      {new Date(card.endDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-xs px-2 py-1 rounded-full font-medium ${card.isActive
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                          : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                          }`}
                      >
                        {card.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>

                    <TableCell className="text-right flex gap-2 justify-end">
                      <IfHasPermission permission="toggle_card">
                        <Button variant="ghost" size="sm" onClick={() => toggleCard(card._id)}>
                          {card.isActive ? "Disable" : "Enable"}
                        </Button>
                      </IfHasPermission>
                      <IfHasPermission permission="edit_card">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(card)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </IfHasPermission>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </IfHasPermission>
  );
}
