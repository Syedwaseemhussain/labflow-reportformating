export interface InvoiceItem {
    id: number;
    description: string;
    usage: string;
    price: number;
}

export interface CompanyDetails {
    company: string;
    address: string;
    city: string;
}

export interface BillToDetails {
    name: string;
    address: string;
    city: string;
    contact: string;
    phone: string;
    email: string;
}

export interface PaymentDetails {
    bank: string;
    accountTitle: string;
    accountIBAN: string;
}

export interface InvoiceData {
    invoiceNumber: string;
    invoiceDate: string;
    dueDate: string;
    from: CompanyDetails;
    billTo: BillToDetails;
    items: InvoiceItem[];
    taxRate: number;
    paymentDetails: PaymentDetails;
}