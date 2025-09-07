import { useState } from "react";
import { Eye, Filter, Download, Package, Calendar, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BatchTraceabilityModal } from "./BatchTraceabilityModal";

interface InventoryBatch {
  id: string;
  itemName: string;
  batchNumber: string;
  lotNumber: string;
  packSize: string;
  issuedQuantity: number;
  totalQuantity: number;
  expiryDate: string;
  supplier: string;
  status: 'active' | 'expired' | 'low-stock' | 'critical';
}

const mockBatchData: InventoryBatch[] = [
  {
    id: "1",
    itemName: "Blood Collection Tubes (EDTA)",
    batchNumber: "BCT-2024-001",
    lotNumber: "LOT001",
    packSize: "100 tubes/box",
    issuedQuantity: 75,
    totalQuantity: 100,
    expiryDate: "2024-12-31",
    supplier: "MedSupply Co.",
    status: 'active'
  },
  {
    id: "2", 
    itemName: "Reagent Kit - CBC",
    batchNumber: "CBC-RGT-045",
    lotNumber: "LOT045",
    packSize: "500 tests/kit",
    issuedQuantity: 480,
    totalQuantity: 500,
    expiryDate: "2024-10-15",
    supplier: "BioReagents Ltd.",
    status: 'critical'
  },
  {
    id: "3",
    itemName: "Microscope Slides",
    batchNumber: "MS-2024-032",
    lotNumber: "LOT032",
    packSize: "50 slides/box",
    issuedQuantity: 12,
    totalQuantity: 50,
    expiryDate: "2025-06-30",
    supplier: "LabGlass Inc.",
    status: 'active'
  },
  {
    id: "4",
    itemName: "Urine Collection Containers",
    batchNumber: "UCC-2024-018",
    lotNumber: "LOT018", 
    packSize: "100 containers/case",
    issuedQuantity: 95,
    totalQuantity: 100,
    expiryDate: "2024-08-20",
    supplier: "MedContainer Corp.",
    status: 'expired'
  },
  {
    id: "5",
    itemName: "Lancets - Safety",
    batchNumber: "SL-2024-067",
    lotNumber: "LOT067",
    packSize: "200 lancets/box",
    issuedQuantity: 150,
    totalQuantity: 200,
    expiryDate: "2025-03-15",
    supplier: "SafePoint Medical",
    status: 'low-stock'
  }
];

export function InventoryBatchDashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBatch, setSelectedBatch] = useState<InventoryBatch | null>(null);
  const [isTraceabilityOpen, setIsTraceabilityOpen] = useState(false);

  const filteredBatches = mockBatchData.filter(batch =>
    batch.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    batch.batchNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    batch.lotNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-200">Active</Badge>;
      case 'expired':
        return <Badge variant="destructive">Expired</Badge>;
      case 'low-stock':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">Low Stock</Badge>;
      case 'critical':
        return <Badge variant="destructive" className="bg-red-100 text-red-800 hover:bg-red-200">Critical</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getExpiryStatus = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysToExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysToExpiry < 0) {
      return { color: 'text-red-600', icon: <AlertTriangle className="h-4 w-4 text-red-600" /> };
    } else if (daysToExpiry <= 30) {
      return { color: 'text-yellow-600', icon: <AlertTriangle className="h-4 w-4 text-yellow-600" /> };
    }
    return { color: 'text-muted-foreground', icon: null };
  };

  const handleViewTraceability = (batch: InventoryBatch) => {
    setSelectedBatch(batch);
    setIsTraceabilityOpen(true);
  };

  const getRemainingStock = (total: number, issued: number) => {
    const remaining = total - issued;
    const percentage = (remaining / total) * 100;
    
    return {
      remaining,
      percentage,
      color: percentage > 50 ? 'text-green-600' : percentage > 20 ? 'text-yellow-600' : 'text-red-600'
    };
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Inventory Batch Management</h1>
          <p className="text-muted-foreground">Track and monitor inventory batch traceability</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Search and Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Package className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Batches</p>
                <p className="text-2xl font-bold text-foreground">{mockBatchData.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Expired</p>
                <p className="text-2xl font-bold text-red-600">
                  {mockBatchData.filter(b => b.status === 'expired').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Low Stock</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {mockBatchData.filter(b => b.status === 'low-stock' || b.status === 'critical').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-1">
          <Input
            placeholder="Search batches..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-full"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Inventory Batches
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">Item Name</TableHead>
                <TableHead className="font-semibold">Batch/Lot Number</TableHead>
                <TableHead className="font-semibold">Pack Size</TableHead>
                <TableHead className="font-semibold">Stock Status</TableHead>
                <TableHead className="font-semibold">Expiry Date</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBatches.map((batch) => {
                const stockInfo = getRemainingStock(batch.totalQuantity, batch.issuedQuantity);
                const expiryInfo = getExpiryStatus(batch.expiryDate);
                
                return (
                  <TableRow key={batch.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium">{batch.itemName}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-mono text-sm">{batch.batchNumber}</div>
                        <div className="text-xs text-muted-foreground">LOT: {batch.lotNumber}</div>
                      </div>
                    </TableCell>
                    <TableCell>{batch.packSize}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className={`text-sm font-medium ${stockInfo.color}`}>
                          {stockInfo.remaining} / {batch.totalQuantity} remaining
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div 
                            className={`h-1.5 rounded-full transition-all ${
                              stockInfo.percentage > 50 ? 'bg-green-500' : 
                              stockInfo.percentage > 20 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${stockInfo.percentage}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={`flex items-center gap-1 ${expiryInfo.color}`}>
                        {expiryInfo.icon}
                        <span className="text-sm">{batch.expiryDate}</span>
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(batch.status)}</TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewTraceability(batch)}
                        className="h-8 w-8 p-0 hover:bg-blue-50"
                      >
                        <Eye className="h-4 w-4 text-blue-600" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Traceability Modal */}
      <BatchTraceabilityModal
        batch={selectedBatch}
        open={isTraceabilityOpen}
        onOpenChange={setIsTraceabilityOpen}
      />
    </div>
  );
}