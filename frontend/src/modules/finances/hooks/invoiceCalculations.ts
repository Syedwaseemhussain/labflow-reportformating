/* ======================================================
   Invoice Calculations
   SINGLE SOURCE OF TRUTH
====================================================== */

export interface InvoiceTest {
    _id?: string;
    name: string;
    price?: number;
    status?: string;
    isFromPackage?: boolean;
}

export interface InvoicePackage {
    _id: string;
    name: string;
    finalPrice: number;
}

export interface InvoiceCalculationInput {
    tests: InvoiceTest[];
    discountType?: "percentage" | "fixed";
    discount?: number;        // percentage
    fixedDiscount?: number;   // fixed amount
    invoice?: any;                     // saved invoice (edit mode)
    appliedPackage?: InvoicePackage | null;
    selectionMode: "tests" | "packages";
}

export interface InvoiceCalculationResult {
    isPackage: boolean;
    subtotal: number;
    discountAmount: number;
    total: number;
}

/* ======================================================
   MAIN CALCULATOR
====================================================== */

export function calculateInvoiceAmounts(
    input: InvoiceCalculationInput
): InvoiceCalculationResult {
    const {
        tests,
        discountType = "percentage",
        discount = 0,
        fixedDiscount = 0,
        invoice,
        appliedPackage,
        selectionMode,
    } = input;

    /* ----------------------------------
       1️⃣ Active tests only
    ---------------------------------- */
    const activeTests = tests.filter(
        t => (t.status || "").toLowerCase() !== "cancelled"
    );

    /* ----------------------------------
       2️⃣ Detect package invoice
    ---------------------------------- */
    const isPackage =
        selectionMode === "packages" ||
        Boolean(invoice?.packageId) ||
        Boolean(invoice?.packageName);

    /* ----------------------------------
       3️⃣ Resolve subtotal
    ---------------------------------- */
    let subtotal = 0;

    if (isPackage) {
        // Priority: saved invoice → applied package → fallback
        subtotal =
            Number(invoice?.packagePrice) ||
            Number(invoice?.totalAmount) ||
            Number(appliedPackage?.finalPrice) ||
            0;
    } else {
        subtotal = activeTests.reduce(
            (sum, t) => sum + Number(t.price || 0),
            0
        );
    }

    /* ----------------------------------
       4️⃣ Discount (ONLY for tests)
    ---------------------------------- */
    let discountAmount = 0;

    if (!isPackage) {
        if (discountType === "percentage" && Number(discount) > 0) {
            discountAmount = Math.round(subtotal * (Number(discount) / 100));
        }

        if (discountType === "fixed" && Number(fixedDiscount) > 0) {
            discountAmount = Math.min(Number(fixedDiscount), subtotal);
        }
    }

    /* ----------------------------------
       5️⃣ Final total
    ---------------------------------- */
    const total = Math.max(subtotal - discountAmount, 0);

    return {
        isPackage,
        subtotal,
        discountAmount,
        total,
    };
}
