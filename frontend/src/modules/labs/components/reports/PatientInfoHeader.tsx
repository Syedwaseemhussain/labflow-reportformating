import { QrCode } from "lucide-react";

interface PatientInfoHeaderProps {
    patient: {
        patientId?: string;
        fullName?: string;
        gender?: string;
        dateOfBirth?: string;
        mobile?: string;
    };
    test: {
        name?: string;
        type?: string;
        modality?: string;
    };
    visitDate?: string;
    reportingTime?: string;
    showQR?: boolean;
}

export default function PatientInfoHeader({
    patient,
    test,
    visitDate,
    reportingTime,
    showQR = true
}: PatientInfoHeaderProps) {
    return (
        <div className="patient-info-container">
            <div className="patient-info-grid">

                {/* LEFT COLUMN */}
                <div>
                    <p><strong>Patient ID:</strong> {patient.patientId || "-"}</p>
                    <p><strong>Name:</strong> {patient.fullName || "-"}</p>
                    <p><strong>Gender:</strong> {patient.gender || "-"}</p>
                    <p><strong>Mobile:</strong> {patient.mobile || "-"}</p>
                </div>

                {/* CENTER COLUMN */}
                <div>
                    <p><strong>Test Name:</strong> {test.name || "-"}</p>
                    <p><strong>Test Type:</strong> {test.type || "-"}</p>
                    <p><strong>Category:</strong> {test.modality || "-"}</p>
                    <p><strong>Visit Date:</strong> {visitDate || "-"}</p>
                    <p><strong>Reporting Time:</strong> {reportingTime || "-"}</p>
                </div>

                {/* RIGHT COLUMN (QR) */}
                {showQR && (
                    <div className="patient-info-qr">
                        <QRCode
                            size={72}
                            value={`${patient.patientId || ""}-${test.name || ""}`}
                        />
                        <p className="qr-label">Scan to verify</p>
                    </div>
                )}

            </div>
        </div>
    );
}
