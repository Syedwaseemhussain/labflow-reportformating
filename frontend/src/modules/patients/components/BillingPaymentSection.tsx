import React, { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PaymentMethodsView from "@finances/components/PaymentMethodsView";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


export default function BillingPaymentSection({
    status, setStatus,
    paidAmount, setPaidAmount,
    paymentMethod, setPaymentMethod,
    bankName, setBankName,
    discount, setDiscount,
    referralDoctor, setReferralDoctor,
    doctors = [],
    methods = [],
    cards = [],
    isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen,
    fetchMethods,
    showPaymentMethod, setShowPaymentMethod,
    showBankNameField = true,
    searchDoctor, setSearchDoctor,
    showSuggestions, setShowSuggestions,
    filteredDoctors = [],
    ...rest
}) {
    return (
        <Card className="w-full shadow-none border-none bg-transparent p-0">
            <CardHeader className="px-0 pt-0 pb-2">
                <CardTitle className="text-xl font-bold">Billing & Payment</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                    {/* LEFT COLUMN */}
                    <div className="space-y-5">
                        {/* Payment Status */}
                        <div>
                            <Label className="font-medium mb-2 block">Payment Status</Label>
                            <RadioGroup
                                value={status}
                                onValueChange={val => {
                                    setStatus(val);
                                    setShowPaymentMethod(val === "Paid" || val === "Partially Paid");
                                }}
                                className="flex flex-wrap gap-6"
                            >
                                {["Paid", "Unpaid", "Partially Paid"].map(option => (
                                    <div className="flex items-center space-x-2" key={option}>
                                        <RadioGroupItem value={option} id={option.toLowerCase()} />
                                        <label htmlFor={option.toLowerCase()}>{option}</label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>

                        {/* Amount Received */}
                        {status === "Partially Paid" && (
                            <div>
                                <Label className="mb-1 font-medium block">Amount Received</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    placeholder="Enter amount"
                                    value={paidAmount === 0 ? "" : paidAmount}
                                    onChange={e => setPaidAmount(Number(e.target.value))}
                                />
                            </div>
                        )}

                        {/* Payment Method */}
                        {showPaymentMethod && (
                            <div>
                                <Label className="block mb-1 font-medium">Payment Method</Label>
                                {methods.filter(m => m.isActive).length === 0 ? (
                                    <div className="space-y-2">
                                        <p className="text-sm text-muted-foreground">No Payment Methods found.</p>
                                        <button
                                            className="text-blue-600 underline text-sm"
                                            onClick={() => setIsPaymentMethodDialogOpen(true)}
                                        >
                                            ➕ Add Payment Method
                                        </button>
                                    </div>
                                ) : (
                                    <select
                                        className="w-full border px-3 py-2 rounded-md"
                                        value={paymentMethod}
                                        onChange={e => {
                                            const val = e.target.value;
                                            setPaymentMethod(val);
                                            if (val !== "Card/Bank") setBankName("");
                                        }}
                                    >
                                        <option value="">Select method</option>
                                        {methods.filter(m => m.isActive).map(m => (
                                            <option key={m._id} value={m.name}>{m.name}</option>
                                        ))}
                                    </select>
                                )}

                                {/* Bank Name */}
                                {showBankNameField && paymentMethod === "Bank" && cards.some(c => c.isActive) && (
                                    <div className="mt-3">
                                        <Label className="block mb-1 font-medium">Bank Name</Label>
                                        {cards.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">Loading bank cards...</p>
                                        ) : (
                                            <select
                                                className="w-full border px-3 py-2 rounded-md"
                                                value={bankName}
                                                onChange={e => {
                                                    const selectedBank = e.target.value;
                                                    setBankName(selectedBank);
                                                    const matched = cards.find(
                                                        (c) => c.bankName === selectedBank && c.isActive
                                                    );
                                                    setDiscount(matched?.discountPercentage || 0);
                                                }}
                                            >
                                                <option value="">Select bank</option>
                                                {cards.filter(c => c.isActive).map(card => (
                                                    <option key={card._id} value={card.bankName}>
                                                        {card.bankName} ({card.discountPercentage}%)
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                )}

                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="flex flex-col gap-6 justify-between h-full">
                        {/* Discount */}
                        <div>
                            <Label className="block mb-1 font-medium">Discount %</Label>
                            <Input
                                type="number"
                                min="0"
                                placeholder="Discount"
                                value={discount === 0 ? "" : discount}
                                onChange={e => setDiscount(e.target.value === "" ? undefined : Number(e.target.value))}
                            />
                        </div>

                        {/* Referral Doctor */}
                        <div>
                            <Label className="text-sm font-medium block mb-1">Referral Doctor</Label>
                            <Input
                                placeholder="Search or type doctor name"
                                value={searchDoctor}
                                onChange={e => {
                                    setSearchDoctor(e.target.value);
                                    setShowSuggestions(true);
                                    setReferralDoctor("");
                                }}
                            />
                            {searchDoctor && filteredDoctors.length > 0 && showSuggestions && !referralDoctor && (
                                <div className="border p-2 rounded-md bg-white shadow-md max-h-48 overflow-y-auto mt-2">
                                    {filteredDoctors.map((doctor) => (
                                        <div
                                            key={doctor._id}
                                            className="p-2 hover:bg-blue-50 cursor-pointer rounded"
                                            onClick={() => {
                                                setReferralDoctor(doctor._id);
                                                setSearchDoctor(doctor.doctorName);
                                                setShowSuggestions(false);
                                            }}
                                        >
                                            <span className="font-semibold">{doctor.doctorName}</span>
                                            {doctor.specialization && (
                                                <span className="text-xs text-muted-foreground ml-1">
                                                    ({doctor.specialization})
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Payment Methods Dialog */}
                <Dialog open={isPaymentMethodDialogOpen} onOpenChange={setIsPaymentMethodDialogOpen}>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Add Payment Method</DialogTitle>
                        </DialogHeader>
                        <PaymentMethodsView mode="dialog-only" onSuccess={fetchMethods} />
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
}

