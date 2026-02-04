import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableRow, TableCell, TableBody } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Pencil, Trash, Plus } from "lucide-react";
import AddDoctorDialog from "./AddDoctorDialog";
import { useToast } from "@/components/ui/use-toast";
// 🟢 Use new API
import { fetchLabStaffDoctors, addLabStaffDoctor, updateLabStaffDoctor, deleteLabStaffDoctor } from "../api/labstaffdoctors";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { usePermission } from "@/hooks/usePermission";


export default function DoctorsTab() {
    const { toast } = useToast();
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showDialog, setShowDialog] = useState(false);
    const [editDoctor, setEditDoctor] = useState(null);
    const { hasPermission } = usePermission();
    const canEditOrDelete = hasPermission(
        ["edit_staff_doctor", "delete_staff_doctor"]
    );


    useEffect(() => {
        fetchDoctors();
    }, []);

    // Fetch doctors
    const fetchDoctors = async () => {
        setLoading(true);
        try {
            const data = await fetchLabStaffDoctors();
            //console.log("Fetched Doctors List:", data);
            setDoctors(Array.isArray(data) ? data : []);

        } catch {
            toast({ title: "Failed to load doctors", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };


    // Add/Edit submit
    const handleDoctorSubmit = async (doctor) => {
        // Only pick allowed fields
        const {
            name,
            qualification,
            pmdcNumber,
            phone,
            email,
            showOnReport,
        } = doctor;

        const cleanDoctor = {
            name,
            qualification,
            pmdcNumber,
            phone,
            email,
            showOnReport,
        };

        try {
            if (editDoctor?._id) {
                await updateLabStaffDoctor(editDoctor._id, cleanDoctor);
                toast({ title: "Doctor updated" });
            } else {
                await addLabStaffDoctor(cleanDoctor);
                toast({ title: "Doctor added" });
            }
            setEditDoctor(null);
            setShowDialog(false);
            fetchDoctors();
        } catch (err) {
            let msg =
                err?.response?.data?.message ||
                err?.message ||
                "Failed to save doctor";
            if (Array.isArray(msg)) msg = msg.join(", ");
            toast({
                title: "Error",
                description: msg,
                variant: "destructive",
            });
        }

    };



    // Delete doctor
    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure to delete this doctor?")) return;
        try {
            await deleteLabStaffDoctor(id);
            toast({ title: "Doctor deleted" });
            fetchDoctors();
        } catch {
            toast({ title: "Failed to delete doctor", variant: "destructive" });
        }
    };

    return (
        <IfHasPermission permission="view_lab_staff_doctors">
            <div>
                <div className="flex justify-between items-center mb-2">
                    <h2 className="font-bold text-xl">Doctors List</h2>
                    <IfHasPermission permission="add_staff_doctor">
                        <Button
                            size="sm"
                            className="gap-1"
                            onClick={() => { setEditDoctor(null); setShowDialog(true); }}
                        >
                            <Plus className="h-4 w-4" /> Add Doctor
                        </Button>
                    </IfHasPermission>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell>Qualification</TableCell>
                            <TableCell>PMDC #</TableCell>
                            <TableCell>Phone</TableCell>
                            <IfHasPermission permission="toggle_staff_doctor">
                                <TableCell>Show on Report</TableCell>
                            </IfHasPermission>
                            {canEditOrDelete && <TableCell>Actions</TableCell>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {doctors.map((doc) => (
                            <TableRow key={doc._id}>
                                <TableCell>{doc.name}</TableCell>
                                <TableCell>{Array.isArray(doc.qualification) ? doc.qualification.join(", ") : doc.qualification}</TableCell>
                                <TableCell>{doc.pmdcNumber}</TableCell>
                                <TableCell>{doc.phone}</TableCell>
                                <IfHasPermission permission="toggle_staff_doctor">
                                    <TableCell>
                                        <Checkbox
                                            checked={!!doc.showOnReport}
                                            onCheckedChange={async (checked) => {
                                                if (!hasPermission("toggle_staff_doctor")) return;

                                                await updateLabStaffDoctor(doc._id, {
                                                    name: doc.name,
                                                    qualification: doc.qualification,
                                                    pmdcNumber: doc.pmdcNumber,
                                                    phone: doc.phone,
                                                    email: doc.email,
                                                    showOnReport: checked,
                                                });

                                                fetchDoctors();
                                            }}
                                        />

                                    </TableCell>
                                </IfHasPermission>
                                {canEditOrDelete && (
                                    <TableCell>
                                        <IfHasPermission permission="edit_staff_doctor">
                                            <Button size="icon" variant="ghost" onClick={() => { setEditDoctor(doc); setShowDialog(true); }}>
                                                <Pencil />
                                            </Button>
                                        </IfHasPermission>

                                        <IfHasPermission permission="delete_staff_doctor">
                                            <Button size="icon" variant="ghost" onClick={() => handleDelete(doc._id)}>
                                                <Trash />
                                            </Button>
                                        </IfHasPermission>
                                    </TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <AddDoctorDialog
                    open={showDialog}
                    onClose={() => { setShowDialog(false); setEditDoctor(null); }}
                    onSubmit={handleDoctorSubmit}
                    initialDoctor={editDoctor}
                />
            </div>
        </IfHasPermission>
    );
}
