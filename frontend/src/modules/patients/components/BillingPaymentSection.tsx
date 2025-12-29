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
    discountType, setDiscountType,
    fixedDiscount, setFixedDiscount,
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
    subtotal = 0,
    ...rest
}) {

    const maxFixedDiscount = subtotal || 0;

    // Handle bank discount selection
    const handleBankChange = (selectedBank) => {
        setBankName(selectedBank);
        const matched = cards.find(
            (c) => c.bankName === selectedBank && c.isActive
        );
        if (matched?.discountPercentage) {
            setDiscount(matched.discountPercentage);
            setDiscountType("percentage"); // Bank discounts are always percentage
        }
    };
    return (
        <Card className="w-full shadow-none border-none bg-transparent p-0 dark:bg-transparent">
            <CardHeader className="px-0 pt-0 pb-2">
                <CardTitle className="text-xl font-bold dark:text-white">Billing & Payment</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                    {/* LEFT COLUMN */}
                    <div className="space-y-5">
                        {/* Payment Status */}
                        <div>
                            <Label className="font-medium mb-2 block dark:text-white">Payment Status</Label>
                            <RadioGroup
                                value={status}
                                onValueChange={val => {
                                    setStatus(val);
                                    const showPayment = val === "Paid" || val === "Partially Paid";
                                    setShowPaymentMethod(showPayment);

                                    // Set default payment method to "Cash" when Paid or Partially Paid
                                    if (showPayment && !paymentMethod) {
                                        setPaymentMethod("Cash");
                                    }
                                }}
                                className="flex flex-wrap gap-6"
                            >
                                {["Paid", "Unpaid", "Partially Paid"].map(option => (
                                    <div className="flex items-center space-x-2" key={option}>
                                        <RadioGroupItem
                                            value={option}
                                            id={option.toLowerCase()}
                                            className="dark:border-gray-400 dark:data-[state=checked]:bg-blue-600"
                                        />
                                        <label
                                            htmlFor={option.toLowerCase()}
                                            className="dark:text-white"
                                        >
                                            {option}
                                        </label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>

                        {/* Amount Received */}
                        {status === "Partially Paid" && (
                            <div>
                                <Label className="mb-1 font-medium block dark:text-white">Amount Received</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    placeholder="Enter amount"
                                    //value={paidAmount === 0 ? "" : paidAmount}
                                    onChange={e => setPaidAmount(Number(e.target.value))}
                                    className="dark:bg-gray-800 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                />
                            </div>
                        )}

                        {/* Payment Method */}
                        {showPaymentMethod && (
                            <div>
                                <Label className="block mb-1 font-medium dark:text-white">Payment Method</Label>
                                {methods.filter(m => m.isActive).length === 0 ? (
                                    <div className="space-y-2">
                                        <p className="text-sm text-muted-foreground dark:text-gray-400">
                                            No Payment Methods found.
                                        </p>
                                        <button
                                            className="text-blue-600 underline text-sm dark:text-blue-400"
                                            onClick={() => setIsPaymentMethodDialogOpen(true)}
                                        >
                                            ➕ Add Payment Method
                                        </button>
                                    </div>
                                ) : (
                                    <select
                                        className="w-full border px-3 py-2 rounded-md dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                                        value={paymentMethod ?? ""}
                                        onChange={e => {
                                            const val = e.target.value;
                                            setPaymentMethod(val);
                                            if (val !== "Card/Bank") setBankName("");
                                        }}
                                    >
                                        <option value="" className="dark:bg-gray-800">Select method</option>
                                        {methods.filter(m => m.isActive).map(m => (
                                            <option
                                                key={m._id}
                                                value={m.name}
                                                className="dark:bg-gray-800"
                                            >
                                                {m.name}
                                            </option>
                                        ))}
                                    </select>
                                )}

                                {/* Bank Name */}
                                {showBankNameField && paymentMethod === "Bank" && cards.some(c => c.isActive) && (
                                    <div className="mt-3">
                                        <Label className="block mb-1 font-medium dark:text-white">Bank Name</Label>
                                        {cards.length === 0 ? (
                                            <p className="text-sm text-muted-foreground dark:text-gray-400">
                                                Loading bank cards...
                                            </p>
                                        ) : (
                                            <select
                                                className="w-full border px-3 py-2 rounded-md dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                                                value={bankName ?? ""}
                                                onChange={e => {
                                                    const selectedBank = e.target.value;
                                                    setBankName(selectedBank);
                                                    const matched = cards.find(
                                                        (c) => c.bankName === selectedBank && c.isActive
                                                    );
                                                    setDiscount(matched?.discountPercentage || 0);
                                                }}
                                            >
                                                <option value="" className="dark:bg-gray-800">Select bank</option>
                                                {cards.filter(c => c.isActive).map(card => (
                                                    <option
                                                        key={card._id}
                                                        value={card.bankName}
                                                        className="dark:bg-gray-800"
                                                    >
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
                            <Label className="block mb-2 font-medium dark:text-white">Discount</Label>

                            {/* Radio buttons for discount type */}
                            <div className="flex items-center space-x-4 mb-3">
                                <div className="flex items-center space-x-2">
                                    <input
                                        type="radio"
                                        id="discount-percentage"
                                        name="discountType"
                                        value="percentage"
                                        checked={discountType === "percentage"}
                                        onChange={(e) => setDiscountType(e.target.value)}
                                        className="h-4 w-4"
                                    />
                                    <Label htmlFor="discount-percentage" className="text-sm dark:text-white">
                                        Discount %
                                    </Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                    <input
                                        type="radio"
                                        id="discount-fixed"
                                        name="discountType"
                                        value="fixed"
                                        checked={discountType === "fixed"}
                                        onChange={(e) => setDiscountType(e.target.value)}
                                        className="h-4 w-4"
                                    />
                                    <Label htmlFor="discount-fixed" className="text-sm dark:text-white">
                                        Fixed Discount
                                    </Label>
                                </div>
                            </div>

                            {/* Percentage Discount Input */}
                            {discountType === "percentage" && (
                                <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="Discount %"
                                    value={discount === 0 ? "" : discount}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        if (val > 100) setDiscount(100);
                                        else if (val < 0) setDiscount(0);
                                        else setDiscount(val);
                                    }}
                                    onWheel={(e) => e.currentTarget.blur()}
                                    className="dark:bg-gray-800 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                />
                            )}

                            {/* Fixed Discount Input */}
                            {discountType === "fixed" && (
                                <div className="space-y-1">
                                    <Input
                                        type="number"
                                        min="0"
                                        max={maxFixedDiscount}
                                        placeholder={`Fixed discount Amount`}
                                        value={fixedDiscount || ""}
                                        onChange={(e) => {
                                            const raw = e.target.value;

                                            if (raw === "") {
                                                setFixedDiscount(0);
                                                return;
                                            }

                                            if (!/^\d*$/.test(raw)) return;
                                            
                                            let val = Number(raw);
                                            if (val > maxFixedDiscount) val = maxFixedDiscount;
                                            if (val < 0) val = 0;
                                            setFixedDiscount(val);
                                        }}
                                        onWheel={(e) => e.currentTarget.blur()}
                                        className="dark:bg-gray-800 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                    />
                                    {maxFixedDiscount > 0 && (
                                        <p className="text-xs text-muted-foreground dark:text-gray-400">
                                            Maximum allowed: Rs. {maxFixedDiscount.toLocaleString()}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Referral Doctor */}
                        <div className="relative">
                            <Label className="text-sm font-medium block mb-1 dark:text-white">Referral Doctor</Label>
                            <Input
                                placeholder="Search or type doctor name"
                                value={searchDoctor ?? ""}
                                onChange={e => {
                                    setSearchDoctor(e.target.value);
                                    setShowSuggestions(true);
                                    setReferralDoctor("");
                                }}
                                className="dark:bg-gray-800 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                            />
                            {searchDoctor && filteredDoctors.length > 0 && showSuggestions && !referralDoctor && (
                                <div className="absolute w-full border p-2 rounded-md bg-white dark:bg-gray-800 dark:border-gray-600 shadow-md max-h-48 overflow-y-auto mt-1 z-10">
                                    {filteredDoctors.map((doctor) => (
                                        <div
                                            key={doctor._id}
                                            className="p-2 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer rounded"
                                            onClick={() => {
                                                setReferralDoctor(doctor._id);
                                                setSearchDoctor(doctor.doctorName);
                                                setShowSuggestions(false);
                                            }}
                                        >
                                            <span className="font-semibold dark:text-white">{doctor.doctorName}</span>
                                            {doctor.specialization && (
                                                <span className="text-xs text-muted-foreground dark:text-gray-400 ml-1">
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
                    <DialogContent className="max-w-2xl dark:bg-gray-900 dark:text-white">
                        <DialogHeader>
                            <DialogTitle className="dark:text-white">Add Payment Method</DialogTitle>
                        </DialogHeader>
                        <PaymentMethodsView mode="dialog-only" onSuccess={fetchMethods} />
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
}